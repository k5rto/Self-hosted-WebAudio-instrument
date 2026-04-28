(() => {
  'use strict';

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const COMPUTER_KEY_MAP = {
    a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6,
    g: 7, y: 8, h: 9, u: 10, j: 11, k: 12
  };

  const KEYBOARD_NOTES = [
    { semitone: 0,  whiteIndex: 0, kind: 'white', key: 'A' },
    { semitone: 1,  whiteIndex: 0.72, kind: 'black', key: 'W' },
    { semitone: 2,  whiteIndex: 1, kind: 'white', key: 'S' },
    { semitone: 3,  whiteIndex: 1.72, kind: 'black', key: 'E' },
    { semitone: 4,  whiteIndex: 2, kind: 'white', key: 'D' },
    { semitone: 5,  whiteIndex: 3, kind: 'white', key: 'F' },
    { semitone: 6,  whiteIndex: 3.72, kind: 'black', key: 'T' },
    { semitone: 7,  whiteIndex: 4, kind: 'white', key: 'G' },
    { semitone: 8,  whiteIndex: 4.72, kind: 'black', key: 'Y' },
    { semitone: 9,  whiteIndex: 5, kind: 'white', key: 'H' },
    { semitone: 10, whiteIndex: 5.72, kind: 'black', key: 'U' },
    { semitone: 11, whiteIndex: 6, kind: 'white', key: 'J' },
    { semitone: 12, whiteIndex: 7, kind: 'white', key: 'K' }
  ];

  const state = {
    ctx: null,
    master: null,
    delay: null,
    delayFeedback: null,
    delayWet: null,
    compressor: null,
    shaper: null,
    analyser: null,
    waveform: 'sawtooth',
    detune: 0,
    sublevel: 0.2,
    attack: 0.01,
    decay: 0.3,
    sustain: 0.7,
    release: 0.8,
    cutoff: 1200,
    resonance: 8,
    filterenv: 0.3,
    volume: 0.7,
    delaymix: 0.12,
    octave: 4,
    activeVoices: new Map(),
    pressedKeys: new Set(),
    pointerNotes: new Map(),
    animationId: null
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const elements = {
    audioToggle: $('#audio-toggle'),
    status: $('#status'),
    canvas: $('#scope'),
    keyboard: $('#keyboard'),
    octaveDisplay: $('#octave-display'),
    panic: $('#panic')
  };

  const controls = {
    detune: { input: $('#detune'), out: $('#detune-val'), places: 0, suffix: '' },
    sublevel: { input: $('#sublevel'), out: $('#sub-val'), places: 2, suffix: '' },
    attack: { input: $('#attack'), out: $('#att-val'), places: 2, suffix: '' },
    decay: { input: $('#decay'), out: $('#dec-val'), places: 2, suffix: '' },
    sustain: { input: $('#sustain'), out: $('#sus-val'), places: 2, suffix: '' },
    release: { input: $('#release'), out: $('#rel-val'), places: 2, suffix: '' },
    cutoff: { input: $('#cutoff'), out: $('#cut-val'), places: 0, suffix: '' },
    resonance: { input: $('#resonance'), out: $('#res-val'), places: 1, suffix: '' },
    filterenv: { input: $('#filterenv'), out: $('#filterenv-val'), places: 2, suffix: '' },
    volume: { input: $('#volume'), out: $('#vol-val'), places: 2, suffix: '' },
    delaymix: { input: $('#delaymix'), out: $('#delaymix-val'), places: 2, suffix: '' }
  };

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function noteNameForMidi(midi) {
    const name = NOTE_NAMES[midi % 12];
    const octave = Math.floor(midi / 12) - 1;
    return `${name}${octave}`;
  }

  function midiForSemitone(semitone) {
    return 12 * (state.octave + 1) + semitone;
  }

  function setStatus(message) {
    elements.status.textContent = message;
  }

  function buildSoftClipCurve(amount = 2.4) {
    const samples = 2048;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i += 1) {
      const x = (i / (samples / 2)) - 1;
      curve[i] = Math.tanh(x * amount);
    }
    return curve;
  }

  function initAudio() {
    if (state.ctx) return state.ctx;

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      setStatus('This browser does not support WebAudio.');
      throw new Error('WebAudio not supported');
    }

    const ctx = new AudioContext();
    const master = ctx.createGain();
    const delay = ctx.createDelay(1.0);
    const delayFeedback = ctx.createGain();
    const delayWet = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    const shaper = ctx.createWaveShaper();
    const analyser = ctx.createAnalyser();

    master.gain.value = state.volume;
    delay.delayTime.value = 0.24;
    delayFeedback.gain.value = 0.28;
    delayWet.gain.value = state.delaymix;

    compressor.threshold.value = -18;
    compressor.knee.value = 20;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;

    shaper.curve = buildSoftClipCurve(2.2);
    shaper.oversample = '4x';

    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.82;

    master.connect(compressor);
    compressor.connect(shaper);
    shaper.connect(analyser);
    analyser.connect(ctx.destination);

    master.connect(delay);
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(delayWet);
    delayWet.connect(compressor);

    state.ctx = ctx;
    state.master = master;
    state.delay = delay;
    state.delayFeedback = delayFeedback;
    state.delayWet = delayWet;
    state.compressor = compressor;
    state.shaper = shaper;
    state.analyser = analyser;

    startScope();
    return ctx;
  }

  async function ensureAudioRunning() {
    const ctx = initAudio();
    if (ctx.state !== 'running') await ctx.resume();
    elements.audioToggle.classList.add('active');
    elements.audioToggle.textContent = 'Audio On';
    elements.audioToggle.setAttribute('aria-pressed', 'true');
    setStatus('Audio engine armed. Play the screen keys or computer keyboard.');
  }

  function createVoice(midi, sourceId) {
    const ctx = initAudio();
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);
    const voiceKey = `${sourceId}:${midi}`;

    if (state.activeVoices.has(voiceKey)) return;

    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    const subGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();

    osc.type = state.waveform;
    subOsc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    subOsc.frequency.setValueAtTime(freq / 2, now);
    osc.detune.setValueAtTime(state.detune, now);

    oscGain.gain.setValueAtTime(0.78, now);
    subGain.gain.setValueAtTime(state.sublevel, now);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(state.resonance, now);
    filter.frequency.setValueAtTime(state.cutoff, now);

    const filterPeak = clamp(state.cutoff + state.filterenv * 5200, 80, 12000);
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(state.cutoff, now);
    filter.frequency.linearRampToValueAtTime(filterPeak, now + Math.max(state.attack, 0.002));
    filter.frequency.linearRampToValueAtTime(state.cutoff, now + state.attack + state.decay);

    amp.gain.cancelScheduledValues(now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(1.0, now + Math.max(state.attack, 0.002));
    amp.gain.linearRampToValueAtTime(clamp(state.sustain, 0.0001, 1), now + state.attack + state.decay);

    osc.connect(oscGain);
    subOsc.connect(subGain);
    oscGain.connect(filter);
    subGain.connect(filter);
    filter.connect(amp);
    amp.connect(state.master);

    osc.start(now);
    subOsc.start(now);

    state.activeVoices.set(voiceKey, { midi, sourceId, osc, subOsc, filter, amp, startedAt: now });
    markKeyActive(midi, true);
    setStatus(`Playing ${noteNameForMidi(midi)} • ${state.waveform}`);
  }

  function releaseVoice(midi, sourceId) {
    if (!state.ctx) return;
    const voiceKey = `${sourceId}:${midi}`;
    const voice = state.activeVoices.get(voiceKey);
    if (!voice) return;

    const ctx = state.ctx;
    const now = ctx.currentTime;
    const stopAt = now + state.release + 0.08;

    voice.amp.gain.cancelScheduledValues(now);
    voice.amp.gain.setValueAtTime(Math.max(voice.amp.gain.value, 0.0001), now);
    voice.amp.gain.setTargetAtTime(0.0001, now, Math.max(state.release / 5, 0.008));

    voice.filter.frequency.cancelScheduledValues(now);
    voice.filter.frequency.setTargetAtTime(Math.max(90, state.cutoff * 0.45), now, Math.max(state.release / 4, 0.01));

    voice.osc.stop(stopAt);
    voice.subOsc.stop(stopAt);
    state.activeVoices.delete(voiceKey);

    const stillActive = Array.from(state.activeVoices.values()).some((v) => v.midi === midi);
    if (!stillActive) markKeyActive(midi, false);

    setStatus(state.activeVoices.size ? `${state.activeVoices.size} voice(s) active.` : 'Released.');
  }

  function stopAllVoices() {
    if (!state.ctx) return;
    const entries = Array.from(state.activeVoices.values());
    for (const voice of entries) {
      try {
        voice.amp.gain.cancelScheduledValues(state.ctx.currentTime);
        voice.amp.gain.setValueAtTime(0.0001, state.ctx.currentTime);
        voice.osc.stop();
        voice.subOsc.stop();
      } catch (err) {
        // Oscillators may already be scheduled to stop. Ignore safely.
      }
    }
    state.activeVoices.clear();
    state.pressedKeys.clear();
    state.pointerNotes.clear();
    $$('.key.active').forEach((key) => key.classList.remove('active'));
    setStatus('All voices stopped.');
  }

  function updateActiveVoices() {
    if (!state.ctx) return;
    const now = state.ctx.currentTime;
    for (const voice of state.activeVoices.values()) {
      voice.osc.type = state.waveform;
      voice.osc.detune.setTargetAtTime(state.detune, now, 0.015);
      voice.filter.frequency.setTargetAtTime(state.cutoff, now, 0.02);
      voice.filter.Q.setTargetAtTime(state.resonance, now, 0.02);
    }
    if (state.master) state.master.gain.setTargetAtTime(state.volume, now, 0.02);
    if (state.delayWet) state.delayWet.gain.setTargetAtTime(state.delaymix, now, 0.02);
  }

  function buildKeyboard() {
    elements.keyboard.innerHTML = '';
    const whiteWidth = 100 / 8;
    const blackWidth = 100 / 13;

    KEYBOARD_NOTES.forEach((note) => {
      const midi = midiForSemitone(note.semitone);
      const key = document.createElement('button');
      key.type = 'button';
      key.className = `key ${note.kind}`;
      key.dataset.semitone = String(note.semitone);
      key.dataset.midi = String(midi);
      key.setAttribute('aria-label', `${noteNameForMidi(midi)} keyboard key`);

      if (note.kind === 'white') {
        key.style.left = `${note.whiteIndex * whiteWidth}%`;
      } else {
        key.style.left = `calc(${note.whiteIndex * whiteWidth}% - ${blackWidth / 2}%)`;
      }

      key.innerHTML = `<span class="key-label"><span>${noteNameForMidi(midi)}</span><small>${note.key}</small></span>`;
      elements.keyboard.appendChild(key);
    });
  }

  function refreshKeyboardLabels() {
    elements.octaveDisplay.textContent = `Octave: ${state.octave}`;
    $$('.key').forEach((key) => {
      const semitone = Number(key.dataset.semitone);
      const midi = midiForSemitone(semitone);
      const def = KEYBOARD_NOTES.find((n) => n.semitone === semitone);
      key.dataset.midi = String(midi);
      key.innerHTML = `<span class="key-label"><span>${noteNameForMidi(midi)}</span><small>${def.key}</small></span>`;
      key.setAttribute('aria-label', `${noteNameForMidi(midi)} keyboard key`);
    });
  }

  function markKeyActive(midi, active) {
    const key = document.querySelector(`.key[data-midi="${midi}"]`);
    if (key) key.classList.toggle('active', active);
  }

  function bindControls() {
    Object.entries(controls).forEach(([name, control]) => {
      control.input.addEventListener('input', (event) => {
        const value = Number(event.target.value);
        state[name] = value;
        control.out.textContent = value.toFixed(control.places);
        updateActiveVoices();
      });
    });

    $$('.wave-btn').forEach((button) => {
      button.addEventListener('click', () => {
        $$('.wave-btn').forEach((btn) => btn.classList.remove('active'));
        button.classList.add('active');
        state.waveform = button.dataset.wave;
        updateActiveVoices();
        setStatus(`Waveform set to ${button.textContent}.`);
      });
    });

    elements.audioToggle.addEventListener('click', async () => {
      await ensureAudioRunning();
    });

    elements.panic.addEventListener('click', stopAllVoices);
  }

  function bindKeyboardInput() {
    window.addEventListener('keydown', async (event) => {
      const key = event.key.toLowerCase();

      if (key === 'z' && !event.repeat) {
        state.octave = clamp(state.octave - 1, 1, 7);
        refreshKeyboardLabels();
        setStatus(`Octave set to ${state.octave}.`);
        return;
      }

      if (key === 'x' && !event.repeat) {
        state.octave = clamp(state.octave + 1, 1, 7);
        refreshKeyboardLabels();
        setStatus(`Octave set to ${state.octave}.`);
        return;
      }

      if (!(key in COMPUTER_KEY_MAP) || event.repeat || state.pressedKeys.has(key)) return;
      event.preventDefault();
      await ensureAudioRunning();
      state.pressedKeys.add(key);
      const midi = midiForSemitone(COMPUTER_KEY_MAP[key]);
      createVoice(midi, `keyboard-${key}`);
    });

    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      if (!(key in COMPUTER_KEY_MAP)) return;
      event.preventDefault();
      state.pressedKeys.delete(key);
      const midi = midiForSemitone(COMPUTER_KEY_MAP[key]);
      releaseVoice(midi, `keyboard-${key}`);
    });

    elements.keyboard.addEventListener('pointerdown', async (event) => {
      const key = event.target.closest('.key');
      if (!key) return;
      event.preventDefault();
      await ensureAudioRunning();
      key.setPointerCapture?.(event.pointerId);
      const midi = Number(key.dataset.midi);
      state.pointerNotes.set(event.pointerId, midi);
      createVoice(midi, `pointer-${event.pointerId}`);
    });

    const releasePointer = (event) => {
      const midi = state.pointerNotes.get(event.pointerId);
      if (typeof midi !== 'number') return;
      releaseVoice(midi, `pointer-${event.pointerId}`);
      state.pointerNotes.delete(event.pointerId);
    };

    elements.keyboard.addEventListener('pointerup', releasePointer);
    elements.keyboard.addEventListener('pointercancel', releasePointer);
    elements.keyboard.addEventListener('lostpointercapture', releasePointer);
  }

  function startScope() {
    if (state.animationId) return;
    const ctx2d = elements.canvas.getContext('2d');
    const buffer = new Uint8Array(state.analyser.frequencyBinCount);

    const draw = () => {
      const { width, height } = elements.canvas;
      ctx2d.clearRect(0, 0, width, height);
      ctx2d.fillStyle = '#020707';
      ctx2d.fillRect(0, 0, width, height);

      ctx2d.strokeStyle = 'rgba(0, 245, 255, 0.16)';
      ctx2d.lineWidth = 1;
      for (let y = 20; y < height; y += 20) {
        ctx2d.beginPath();
        ctx2d.moveTo(0, y);
        ctx2d.lineTo(width, y);
        ctx2d.stroke();
      }

      state.analyser.getByteTimeDomainData(buffer);
      ctx2d.strokeStyle = '#00f5ff';
      ctx2d.lineWidth = 2;
      ctx2d.shadowColor = 'rgba(0, 245, 255, 0.45)';
      ctx2d.shadowBlur = 12;
      ctx2d.beginPath();

      const sliceWidth = width / buffer.length;
      for (let i = 0; i < buffer.length; i += 1) {
        const v = buffer[i] / 128.0;
        const x = i * sliceWidth;
        const y = (v * height) / 2;
        if (i === 0) ctx2d.moveTo(x, y);
        else ctx2d.lineTo(x, y);
      }
      ctx2d.lineTo(width, height / 2);
      ctx2d.stroke();
      ctx2d.shadowBlur = 0;

      state.animationId = requestAnimationFrame(draw);
    };

    draw();
  }

  function initialize() {
    buildKeyboard();
    bindControls();
    bindKeyboardInput();
    setStatus('Ready. Press Start Audio or any playable key.');
    console.log('%cRadio K5 Synth ready. Local, dependency-free, WebAudio-powered.', 'color:#00f5ff;font-size:16px;');
  }

  initialize();
})();
