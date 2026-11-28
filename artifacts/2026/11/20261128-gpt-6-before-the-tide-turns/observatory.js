(() => {
  const signals = [
    {
      number: '01', name: '岬角灯', x: .843, y: .113, threshold: 1.05, sound: 'lamp',
      caption: '守灯人的灯钟',
      words: '灯照旧开。要是有人回来，得让他认得岸。',
    },
    {
      number: '02', name: '船坞', x: .524, y: .692, threshold: .30, sound: 'dock',
      caption: '修船匠敲了三下木桩',
      words: '钥匙搁在窗沿。船要是先回来，就让它自己进屋。',
    },
    {
      number: '03', name: '回潮桥', x: .324, y: .656, threshold: -.45, sound: 'bridge',
      caption: '风擦过旧桥的钢索',
      words: '站牌拆了好多年。她每次报站，还是叫它回潮桥。',
    },
    {
      number: '04', name: '旧渡口', x: .181, y: .807, threshold: -1.20, sound: 'ferry',
      caption: '最后一班船的汽笛',
      words: '到渡口就别送了。你听，这地方还有回声。',
    },
  ];

  const byId = id => document.getElementById(id);
  const range = byId('tide-time');
  const tideHeight = byId('tide-height');
  const tideTime = byId('tide-clock');
  const phaseLabel = byId('tide-phase');
  const play = byId('tide-play');
  const log = byId('signals');
  const pins = byId('pins');
  const counter = byId('log-counter');
  const archiveButton = byId('archive-button');
  const reading = byId('reading');
  const archive = byId('archive');
  const soundSwitch = byId('sound-switch');
  const soundLabel = byId('sound-label');
  const cueButton = byId('cue-button');
  const save = byId('save');
  const keepsake = byId('keepsake');

  const firstMinute = Number(range.value);
  const readings = new Map();
  let minute = firstMinute;
  let playFrame = 0;
  let currentSignal;

  const stations = signals.map(signal => {
    const item = document.createElement('li');
    item.innerHTML = `
      <button class="signal" type="button" disabled>
        <span class="signal-number" aria-hidden="true">${signal.number}</span>
        <span><span class="signal-title">${signal.name}</span><span class="signal-status"></span></span>
        <span class="signal-arrow" aria-hidden="true">›</span>
      </button>`;
    const button = item.firstElementChild;
    const status = button.querySelector('.signal-status');
    log.append(item);

    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'pin';
    pin.style.left = `${100 * signal.x}%`;
    pin.style.top = `${100 * signal.y}%`;
    pin.innerHTML = `<span class="pin-dot" aria-hidden="true">${signal.number}</span><span class="pin-label" aria-hidden="true">${signal.name}</span>`;
    pins.append(pin);

    for (const target of [button, pin]) target.addEventListener('click', () => openSignal(signal));
    return { signal, button, pin, status };
  });

  function refreshStations(level) {
    for (const { signal, pin, button, status } of stations) {
      const state = readings.has(signal.number) ? 'recorded' : level <= signal.threshold ? 'ready' : 'underwater';
      if (pin.dataset.state === state) continue;
      pin.dataset.state = state;
      button.dataset.state = state;
      button.disabled = pin.disabled = state === 'underwater';
      const label = state === 'recorded' ? '已采录' : state === 'ready' ? '已露出，可采录' : `潮位 ≤ ${tideLabel(signal.threshold)} m 时露出`;
      status.textContent = label;
      pin.setAttribute('aria-label', `${signal.name}，${label}`);
    }
  }

  function setMinute(next) {
    minute = next;
    const level = tideAt(minute);
    const time = tideClock(minute);
    const phase = minute === 360 ? '低潮' : minute === 0 || minute === tideSpan ? '高潮' : minute < 360 ? '退潮中' : '涨潮中';
    range.value = minute;
    range.setAttribute('aria-valuetext', `${time}，${phase}，潮位 ${tideLabel(level)} 米`);
    tideHeight.textContent = tideLabel(level);
    tideTime.textContent = tideTime.dateTime = time;
    phaseLabel.textContent = phase;
    tideAtlas.drawCoast(level);
    tideAtlas.drawChart(minute);
    refreshStations(level);
  }

  function setPlaybackState(playing) {
    const label = playing ? '暂停潮汐' : '播放潮汐';
    play.setAttribute('aria-pressed', String(playing));
    play.setAttribute('aria-label', label);
    play.title = label;
  }

  function pause() {
    cancelAnimationFrame(playFrame);
    playFrame = 0;
    setPlaybackState(false);
  }

  function playback() {
    if (playFrame) {
      pause();
      return;
    }
    if (minute === tideSpan) setMinute(0);
    const origin = minute;
    const start = performance.now();
    setPlaybackState(true);
    const tick = now => {
      const next = Math.min(tideSpan, origin + Math.floor((now - start) / 37));
      if (next !== minute) setMinute(next);
      if (next < tideSpan) playFrame = requestAnimationFrame(tick);
      else pause();
    };
    playFrame = requestAnimationFrame(tick);
  }

  function refreshLog() {
    const count = readings.size;
    counter.querySelector('b').textContent = count;
    counter.setAttribute('aria-label', `已采录 ${count} 段，共 ${signals.length} 段`);
    archiveButton.disabled = count < signals.length;
    byId('archive-hint').textContent = count === signals.length ? '手记会留下采录路线、时刻与潮位' : '采满四段声音即可生成';
    refreshStations(tideAt(minute));
  }

  function openSignal(signal) {
    pause();
    if (!readings.has(signal.number)) {
      readings.set(signal.number, { signal, minute, level: tideAt(minute) });
      refreshLog();
    }
    const observed = readings.get(signal.number);
    currentSignal = signal;
    byId('reading-index').textContent = `采录点 ${signal.number}`;
    byId('reading-title').textContent = signal.name;
    byId('reading-caption').textContent = signal.caption;
    byId('reading-text').textContent = signal.words;
    byId('reading-stamp').textContent = `${tideClock(observed.minute)} / ${tideLabel(observed.level)} m`;
    reading.showModal();
    if (tideSound.enabled) tideSound.play(signal.sound);
  }

  async function setSound(enabled) {
    try {
      await tideSound.setEnabled(enabled);
      soundSwitch.setAttribute('aria-pressed', String(enabled));
      soundLabel.textContent = enabled ? '关闭音景' : '开启音景';
      return true;
    } catch {
      soundLabel.textContent = '音景不可用';
      cueButton.textContent = '声音无法播放';
      return false;
    }
  }

  async function showArchive() {
    pause();
    await document.fonts.ready;
    const ordered = [...readings.values()];
    const preview = tideAtlas.print(ordered);
    keepsake.src = preview;
    save.href = preview;
    const standalone = window.self === window.top;
    save.hidden = !standalone;
    byId('copy-hint').hidden = standalone;

    const summary = ordered.map(({ signal, minute: captured, level }) => {
      const item = document.createElement('li');
      item.textContent = `${signal.name}，${tideClock(captured)}，潮位 ${tideLabel(level)} 米`;
      return item;
    });
    byId('archive-summary').replaceChildren(...summary);
    if (!archive.open) archive.showModal();
  }

  range.addEventListener('input', () => {
    pause();
    setMinute(Number(range.value));
  });
  range.addEventListener('pointerdown', pause);
  play.addEventListener('click', playback);
  soundSwitch.addEventListener('click', () => setSound(!tideSound.enabled));
  cueButton.addEventListener('click', async () => {
    if (!tideSound.enabled && !(await setSound(true))) return;
    if (reading.open) tideSound.play(currentSignal.sound);
  });
  for (const dialog of [reading, archive]) {
    dialog.querySelector('.close-button').addEventListener('click', () => dialog.close());
  }
  reading.addEventListener('close', tideSound.stopCue);
  archiveButton.addEventListener('click', showArchive);
  byId('reset').addEventListener('click', () => {
    readings.clear();
    archive.close();
    setMinute(firstMinute);
    refreshLog();
    range.focus();
  });
  new ResizeObserver(() => tideAtlas.drawChart(minute)).observe(byId('tide-chart'));
  setMinute(firstMinute);
})();
