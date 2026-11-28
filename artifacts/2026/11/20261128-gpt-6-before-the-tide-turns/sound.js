const tideSound = (() => {
  let context;
  let master;
  let waves;
  let activeCue;
  let enabled = false;

  function startSoundscape() {
    const Context = window.AudioContext || window.webkitAudioContext;
    context = new Context();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);

    const length = context.sampleRate * 5;
    waves = context.createBuffer(1, length, context.sampleRate);
    const samples = waves.getChannelData(0);
    let swell = 0;
    for (let i = 0; i < samples.length; i++) {
      swell = .94 * swell + .06 * (Math.random() * 2 - 1);
      samples[i] = swell * Math.min(1, i / 300, (length - i) / 300);
    }

    const sea = context.createBufferSource();
    sea.buffer = waves;
    sea.loop = true;
    const filter = context.createBiquadFilter();
    filter.frequency.value = 520;
    const wash = context.createGain();
    wash.gain.value = .235;
    const breath = context.createOscillator();
    breath.frequency.value = .17;
    const movement = context.createGain();
    movement.gain.value = .075;
    breath.connect(movement).connect(wash.gain);
    sea.connect(filter).connect(wash).connect(master);
    sea.start();
    breath.start();
  }

  async function setEnabled(next) {
    if (next) {
      if (!context) startSoundscape();
      await context.resume();
    }
    enabled = next;
    master?.gain.setTargetAtTime(next ? .82 : 0, context.currentTime, .075);
    if (!next) stopCue();
  }

  function stopCue() {
    if (!activeCue) return;
    const cue = activeCue;
    cue.gain.setTargetAtTime(0, context.currentTime, .045);
    activeCue = null;
  }

  function tone(output, start, { pitch, end = pitch, length, volume, attack = .01, type = 'sine' }) {
    const voice = context.createOscillator();
    const envelope = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(pitch, start);
    voice.frequency.exponentialRampToValueAtTime(end, start + length);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
    voice.connect(envelope).connect(output);
    voice.start(start);
    voice.stop(start + length + .02);
  }

  function timber(output, start, strength) {
    tone(output, start, { type: 'triangle', pitch: 174, end: 68, length: .21, volume: strength });
    const knock = context.createBufferSource();
    const band = context.createBiquadFilter();
    const gain = context.createGain();
    knock.buffer = waves;
    band.type = 'bandpass';
    band.frequency.value = 920;
    gain.gain.setValueAtTime(strength, start);
    gain.gain.exponentialRampToValueAtTime(.001, start + .15);
    knock.connect(band).connect(gain).connect(output);
    knock.start(start, .31, .18);
  }

  const cues = {
    lamp(output, start) {
      for (const delay of [0, .72]) {
        for (const [pitch, volume, length] of [[291, .08, 1.8], [534, .047, 1.4], [881, .022, .85], [1305, .01, .65]]) {
          tone(output, start + delay, { pitch, length, volume: volume * (delay ? .71 : 1) });
        }
      }
    },
    dock(output, start) {
      timber(output, start, .13);
      timber(output, start + .41, .084);
      timber(output, start + .55, .047);
    },
    bridge(output, start) {
      for (const [delay, pitch] of [[0, 332], [.49, 443], [.77, 326]]) {
        tone(output, start + delay, { type: 'triangle', pitch, end: pitch * .985, attack: .055, length: 1.2, volume: .055 });
        tone(output, start + delay, { pitch: pitch * 2.02, attack: .04, length: .6, volume: .024 });
      }
    },
    ferry(output, start) {
      for (const [pitch, volume] of [[98, .13], [196, .041], [293.7, .028]]) {
        tone(output, start, { type: 'triangle', pitch, end: pitch * .93, length: 2.5, attack: .32, volume });
        tone(output, start + .3, { pitch, end: pitch * .94, length: 2.4, attack: .36, volume: volume * .29 });
      }
    },
  };

  function play(name) {
    if (!enabled) return;
    stopCue();
    const cue = context.createGain();
    cue.connect(master);
    activeCue = cue;
    cues[name](cue, context.currentTime + .035);
    window.setTimeout(() => {
      cue.disconnect();
      if (activeCue === cue) activeCue = null;
    }, 3300);
  }

  return { setEnabled, play, stopCue, get enabled() { return enabled; } };
})();
