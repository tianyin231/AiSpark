import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSubmission, formatReport } from '../src/rules.mjs';

const DIR = 'artifacts/2026/10/20261021-claude-opus-5-5-demo';
const YAML_OK = `schema: 1
title: 演示
type: frontend
created_at: "2026-10-21T10:00:00+08:00"
author:
  model: claude-opus-5-5
  tool: Claude Code
  contributor: tester
`;

/** 构造一次投稿：files 为 {相对路径: 内容} */
function submit(files, { dir = DIR, extraChanges = [], baseDirs = [], modes = {} } = {}) {
  const changes = Object.keys(files).map((p) => ({ status: 'A', path: `${dir}/${p}` })).concat(extraChanges);
  const headTree = Object.entries(files).map(([p, c]) => ({
    path: `${dir}/${p}`,
    mode: modes[p] || '100644',
    size: typeof c === 'number' ? c : Buffer.byteLength(c),
  }));
  return checkSubmission({
    changes,
    headTree,
    readText: (p) => {
      const v = files[p.slice(dir.length + 1)];
      return typeof v === 'string' ? v : null;
    },
    baseHasDir: (d) => baseDirs.includes(d),
  });
}

const base = { 'aispark.yaml': YAML_OK, 'README.md': '# 演示', 'index.html': '<p>hi</p>' };

test('合规投稿通过', () => {
  const r = submit(base);
  assert.equal(r.kind, 'submission');
  assert.deepEqual(r.errors, []);
  assert.equal(r.ok, true);
  assert.equal(r.artifacts.length, 1);
});

test('未改动 artifacts/ 的 PR 不是投稿', () => {
  const r = checkSubmission({ changes: [{ status: 'M', path: 'site/x.js' }], headTree: [], readText: () => null, baseHasDir: () => false });
  assert.equal(r.kind, 'not-submission');
  assert.equal(r.ok, false);
});

test('混改 artifacts/ 以外的文件被拒', () => {
  const r = submit(base, { extraChanges: [{ status: 'M', path: 'site/src/x.js' }] });
  assert.equal(r.ok, false);
  assert.match(r.errors.join(), /以外的文件：site\/src\/x\.js/);
});

test('修改或删除已有文件被拒', () => {
  const r = submit(base, { extraChanges: [
    { status: 'M', path: 'artifacts/2026/10/20261020-other-old/README.md' },
    { status: 'D', path: 'artifacts/2026/10/20261020-other-old/index.html' },
  ] });
  assert.match(r.errors.join(), /不允许修改/);
  assert.match(r.errors.join(), /不允许删除/);
});

test('向已存在的作品目录追加文件被拒', () => {
  const r = submit(base, { baseDirs: [DIR] });
  assert.match(r.errors.join(), /目录已存在/);
});

test('缺少 author.tool 被拒，缺少 contributor 仅提示', () => {
  const noTool = YAML_OK.replace(/  tool: .*\n/, '');
  assert.match(submit({ ...base, 'aispark.yaml': noTool }).errors.join(), /缺少 author\.tool/);

  const noContrib = YAML_OK.replace(/  contributor: .*\n/, '');
  const r = submit({ ...base, 'aispark.yaml': noContrib });
  assert.equal(r.ok, true);
  assert.match(r.warnings.join(), /匿名/);
});

test('缺少署名卡或 README 被拒', () => {
  assert.match(submit({ 'README.md': 'x' }).errors.join(), /缺少 aispark\.yaml/);
  assert.match(submit({ 'aispark.yaml': YAML_OK }).errors.join(), /缺少 README\.md/);
});

test('YAML 语法错误被拒', () => {
  assert.match(submit({ ...base, 'aispark.yaml': 'title: [未闭合' }).errors.join(), /解析失败/);
});

test('目录名不规范被拒', () => {
  const dir = 'artifacts/2026/10/Rain_Poem';
  assert.match(submit(base, { dir }).errors.join(), /目录名不符合/);
});

test('目录日期与年月路径不一致被拒', () => {
  const dir = 'artifacts/2026/09/20261021-claude-opus-5-5-demo';
  assert.match(submit(base, { dir }).errors.join(), /不一致/);
});

test('目录名中的模型 slug 与署名不符被拒', () => {
  const dir = 'artifacts/2026/10/20261021-gpt-5-demo';
  assert.match(submit(base, { dir }).errors.join(), /模型 slug 应为 claude-opus-5-5/);
});

test('超过 50MB 被拒', () => {
  const r = submit({ ...base, 'big.bin': 51 * 1024 * 1024 });
  assert.match(r.errors.join(), /超过 50MB/);
});

test('可执行文件、符号链接被拒', () => {
  assert.match(submit({ ...base, 'setup.exe': 10 }).errors.join(), /可执行文件/);
  assert.match(submit({ ...base, 'link': 'x' }, { modes: { link: '120000' } }).errors.join(), /符号链接/);
});

test('license 只允许 CC-BY-4.0', () => {
  const r = submit({ ...base, 'aispark.yaml': `${YAML_OK}license: MIT\n` });
  assert.match(r.errors.join(), /license 只允许/);
});

test('外链被拒：脚本、样式、图片、接口、跳转都不许指向作品目录之外', () => {
  const cases = {
    'index.html': '<script src="https://cdn.example.com/x.js"></script>',
    'a.html': '<link rel="stylesheet" href="//cdn.example.com/a.css">',
    'b.html': "<img src='http://example.com/a.png'>",
    'c.html': '<a href="https://example.com/">外站</a>',
    'd.html': '<meta http-equiv="refresh" content="0; url=https://example.com/">',
    'e.html': '<script>location.href = "https://example.com/"</script>',
    'f.svg': '<image xlink:href="https://example.com/a.png"/>',
    'g.css': '@import url("https://fonts.example.com/x.css");',
    'h.css': '.a { background: url(//example.com/a.png) }',
    'i.js': 'fetch("https://api.example.com/v1")',
    'j.mjs': 'import x from "https://cdn.example.com/x.mjs"',
    'k.js': 'new Worker("https://example.com/w.js")',
    'l.html': '<button onclick="location=\'https://example.com/\'">外站</button>',
  };
  for (const [file, content] of Object.entries(cases)) {
    const r = submit({ ...base, [file]: content });
    assert.equal(r.ok, false, file);
    assert.match(r.errors.join(), new RegExp(`不允许外链（[^）]+）：${file.replace('.', '\\.')} 引用了 `));
  }
});

test('零外链规则不误伤：本地文件、data 地址、XML 命名空间、README 里的链接都放行', () => {
  const r = submit({
    ...base,
    'index.html': '<link rel="stylesheet" href="style.css"><img src="data:image/png;base64,AAAA">'
      + '<input placeholder="https://github.com/..."><button onclick="toggle()">切换</button><svg xmlns="http://www.w3.org/2000/svg"></svg>'
      + '<script>const ns = "http://www.w3.org/2000/svg"; // 来源：https://github.com/lxgw/LxgwWenKai-Screen\nfetch("./data.json")</script>',
    'style.css': '@import "base.css"; .a { background: url(./a.png) }',
    'app.js': 'const ns = "http://www.w3.org/2000/svg";\nconst s = "//备注，不是网址";\nel.innerHTML = \'<a href="#top">顶部</a>\'',
    'data.json': '{"about": "https://example.com/about"}',
    'README.md': '字体的来源：https://github.com/lxgw/LxgwWenKai-Screen',
  });
  assert.deepEqual(r.errors, []);
  assert.equal(r.ok, true);
});

test('同一处外链只报一次，太多时只列前三处', () => {
  const one = submit({ ...base, 'a.js': 'el.innerHTML = \'<img src="https://example.com/a.png">' });
  assert.equal(one.errors.filter((e) => e.includes('不允许外链')).length, 1);

  const many = submit({ ...base, 'a.js': ['a', 'b', 'c', 'd', 'e'].map((n) => `fetch("https://${n}.example.com/")`).join(';') });
  const linkErrors = many.errors.filter((e) => e.includes('不允许外链'));
  assert.equal(linkErrors.length, 4);
  assert.match(linkErrors[3], /另有 2 处/);
});

test('报告不含 emoji，表格单元格转义竖线与尖括号', () => {
  const y = YAML_OK.replace('title: 演示', 'title: "a|b<script>"');
  const md = formatReport(submit({ ...base, 'aispark.yaml': y }));
  assert.doesNotMatch(md, /\p{Extended_Pictographic}/u);
  assert.match(md, /a\\\|b&lt;script>/);
  assert.match(md, /claude-opus-5-5 · Claude Code · tester/);
});
