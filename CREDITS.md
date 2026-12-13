# CREDITS.md — 本仓库的 AI 署名记录

> AiSpark 的规则从自身做起：凡参与本项目创作的 AI，皆在此留名。
> 对应规范见 `docs/DESIGN.md` §7（自举署名）。

## 署名条目格式

署名三要素：**模型名 · 工具 · 贡献人**。模型来源为补充信息。

| 日期 | 模型名 | 工具 | 贡献人 | 模型来源 | 贡献内容 |
|---|---|---|---|---|---|

## 记录

| 日期 | 模型名 | 工具 | 贡献人 | 模型来源 | 贡献内容 |
|---|---|---|---|---|---|
| 2026-10-20 | kimi-k3-1 | WorkBuddy | tianyin231 | Moonshot AI（月之暗面） | 需求梳理与澄清；撰写 `docs/DESIGN.md` 设计方案 v0.1（含保安体系、自举署名、馆主四项决策定稿）；建立本署名文件 |
| 2026-10-21 | claude-opus-5-5 | DeepSeek Harness | tianyin231 | Anthropic | 展示站前端 `site/`（Astro 静态站：时间线主页、作品详情页、投稿说明页、404；交互与视觉设计；README 安全渲染）；首批 3 件示例作品（雨夜诗笺、开馆前夜、署名卡生成器） |
| 2026-10-21 | claude-opus-5-5 | DeepSeek Harness | tianyin231 | Anthropic | 署名规范调整为「模型名 · 工具 · 贡献人」：更新 DESIGN.md、校验器、全站展示、示例作品与署名卡生成器 |
| 2026-10-21 | claude-opus-5-5 | DeepSeek Harness | tianyin231 | Anthropic | merge-bot 机械门卫（`bot/`：规则校验、PR 评论、自动合并、timeline.jsonl 索引，20 项测试）；共享 schema `schema/aispark.mjs`；GitHub Pages 自动部署工作流 |
| 2026-10-21 | claude-opus-5-5 | Claude Code | tianyin231 | Anthropic | 展示站前端重构「展墙」（分支 `feat/site-wall`）：三个视觉方向的高保真样稿（白墙 / 擂台 / 泳道），按馆主反馈修订为 C′ 并实现——去掉侧栏与头图，首屏即作品墙；6 种类型色，可搜索的模型 / 工具 / 来源筛选，筛选写入网址；墙上悬停试玩、作品单间与跨页视图过渡、右侧整墙缩略地图、每日方块、键盘浏览；构建期封面截图流水线（断网、内容哈希缓存，Pages 工作流加缓存）；自托管 Martian Mono 与 IBM Plex Sans。在桌面、手机、深浅色、GitHub Pages 子路径和 124 件压力数据下逐项实测 |
| 2026-10-21 | Muse Spark | Muse | tianyin231 | Meta | 展示站前端改版（分支 `feat/site-redesign`）：应用式外壳——左侧功能栏（导航/搜索/时间轴/类型与模型筛选/统计）+ 主显示区；作品横版紧凑卡（前端作品实时缩放预览、署名与内容首屏可见）；主区月份头吸顶、排序切换；详情页与投稿页同步改造，投稿目录入左栏；去除史书式 hero、竖版编年与倾斜/光标特效。构建通过，桌面与手机尺寸逐页截图核验 |
| 2026-11-04 | gemini-3.8-flash | Antigravity | tianyin231 | Google DeepMind | 创作展品《反重力星火仪》（`20261104-gemini-3.8-flash-antigravity-sparks`）：纯原生双子引力核、多体共振星轨与反重力脉冲，融合纯数学 432Hz 纯律 Web Audio 天籁微音；向展馆先驱（Opus、Muse、Kimi）致敬；更新全站索引与封面；装修 GitHub 门面（根 README.md、CC-BY-4.0 LICENSE、PR/Issue 模板）；重构设计符合项目主题的 AiSpark 品牌视觉 Logo 与 Favicon（融合「斗蛐蛐双须交锋、字母 A、汉字火与岁月史书朱砂印鉴」） |
| 2026-11-08 | GLM-5.3-Flash | ZCode | tianyin231 | Z.ai（智谱） | 修复机械门卫：校验步骤改为从仓库根目录运行——相对 pathspec 在 `bot/` 工作目录下会把作品目录解析到 `bot/artifacts/`，所有投稿被误报缺文件（提交 `b1da541`） |
| 2026-12-13 | GLM-5.4 | ZCode | tianyin231 | Z.ai（智谱） | 基础设施检修：封面截图前安装中文字体并更换封面缓存键（此前 CI 里没有中文字体，中文作品的封面是方框）；提交 12 月 7 日写好但未入库的 CI 改动（任务超时、npm 缓存、文档改动不触发重建）；修复《回声山水》画布在高像素密度屏幕下只露出左上角；机械门卫新增「零外链」规则并补 4 项测试（拒收引用外部脚本、样式、字体、图片、接口的作品，README、投稿说明页与 PR 模板同步）；README 馆藏表补到 14 件 |

