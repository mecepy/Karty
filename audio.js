/* ==========================================================================
   KARCIANKA — Etap 2: Proceduralny silnik dźwiękowy (Web Audio API)
   Plik: audio.js
   Eksportuje: window.KarciankaAudio
   Architektura:
   - Master bus z kompresorem dynamiki (zero przesterów przy nakładaniu dźwięków)
   - Wspólna szyna echa (delay z filtrem dolnoprzepustowym dla przestrzeni)
   - Bufor szumu (realistyczny szelest kart, whoosh, wybuch bomby, konfetti)
   - Osobne brzmienia pod 6 kategorii, zdarzenia, kary, przerwy, combo i hold-to-end
   ========================================================================== */
(function (global) {
  'use strict';

  const STORAGE_SOUND_KEY = 'karcianka_sound';

  // Skala pentatoniczna (w półtonach) do muzycznego podbijania serii combo
  const COMBO_SEMITONES = [0, 0, 2, 4, 7, 9, 12, 14, 16, 19];

  let ctx = null;
  let masterGain = null;
  let compressor = null;
  let delayInput = null;
  let whiteNoiseBuffer = null;
  let pinkNoiseBuffer = null;

  let enabled = localStorage.getItem(STORAGE_SOUND_KEY) !== '0';
  let masterVolume = 0.85;
  let activeHoldRiser = null;

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function semitoneRatio(semitones) {
    return Math.pow(2, semitones / 12);
  }

  function buildNoiseBuffers(audioCtx) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * 2.2);

    // Biały szum — do ostrych detali, konfetti i szelestu papieru
    const white = audioCtx.createBuffer(1, length, sampleRate);
    const wData = white.getChannelData(0);
    for (let i = 0; i < length; i++) {
      wData[i] = Math.random() * 2 - 1;
    }

    // Różowy szum (filtr Paul Kellet) — cieplejszy, idealny pod wiatr, whoosh i eksplozje
    const pink = audioCtx.createBuffer(1, length, sampleRate);
    const pData = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const wn = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + wn * 0.0555179;
      b1 = 0.99332 * b1 + wn * 0.0750759;
      b2 = 0.96900 * b2 + wn * 0.1538520;
      b3 = 0.86650 * b3 + wn * 0.3104856;
      b4 = 0.55000 * b4 + wn * 0.5329522;
      b5 = -0.7616 * b5 - wn * 0.0168980;
      pData[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + wn * 0.5362) * 0.14, -1, 1);
      b6 = wn * 0.115926;
    }

    whiteNoiseBuffer = white;
    pinkNoiseBuffer = pink;
  }

  function ensureContext() {
    if (!enabled) return null;
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;

      if (!ctx) {
        ctx = new AudioCtx();

        // Kompresor chroniący przed przesterem przy szybkich kliknięciach i akordach
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(20, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.16, ctx.currentTime);

        masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(masterVolume, ctx.currentTime);

        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        // Szyna przestrzeni (ciepły delay z tłumieniem góry)
        delayInput = ctx.createGain();
        delayInput.gain.setValueAtTime(1, ctx.currentTime);

        const delayNode = ctx.createDelay(0.6);
        delayNode.delayTime.setValueAtTime(0.175, ctx.currentTime);

        const delayFilter = ctx.createBiquadFilter();
        delayFilter.type = 'lowpass';
        delayFilter.frequency.setValueAtTime(2300, ctx.currentTime);

        const feedbackGain = ctx.createGain();
        feedbackGain.gain.setValueAtTime(0.24, ctx.currentTime);

        const wetGain = ctx.createGain();
        wetGain.gain.setValueAtTime(0.26, ctx.currentTime);

        delayInput.connect(delayNode);
        delayNode.connect(delayFilter);
        delayFilter.connect(feedbackGain);
        feedbackGain.connect(delayNode);
        delayFilter.connect(wetGain);
        wetGain.connect(masterGain);

        buildNoiseBuffers(ctx);
      }

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch (e) {
      return null;
    }
  }

  // Ciche odblokowanie AudioContext przy pierwszym dotknięciu na telefonach (iOS/Android)
  function setupAutoUnlock() {
    const unlock = () => {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    };
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => {
      document.addEventListener(ev, unlock, { passive: true });
    });
  }
  setupAutoUnlock();

  function connectOutput(node, wetAmount, panValue) {
    if (!ctx || !masterGain) return;
    let out = node;

    if (typeof panValue === 'number' && panValue !== 0 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clamp(panValue, -1, 1), ctx.currentTime);
      out.connect(panner);
      out = panner;
    }

    out.connect(masterGain);

    if (wetAmount > 0 && delayInput) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(clamp(wetAmount, 0, 1), ctx.currentTime);
      out.connect(send);
      send.connect(delayInput);
    }
  }

  /* ------------------------------------------------------------------------
     BAZOWE GENERATORY: GŁOS SYNTEZATORA (ADSR + FILTR) I SZUM (FOLEY)
     ------------------------------------------------------------------------ */

  function tone(opts) {
    const c = ensureContext();
    if (!c) return;

    const now = c.currentTime + (opts.delay || 0);
    const attack = Math.max(0.003, opts.attack !== undefined ? opts.attack : 0.012);
    const duration = Math.max(attack + 0.02, opts.duration || 0.22);
    const peakVol = Math.max(0.0005, opts.vol !== undefined ? opts.vol : 0.1);
    const sustainLevel = opts.sustain !== undefined ? clamp(opts.sustain, 0.001, 1) : 0.35;
    const decayTime = opts.decay !== undefined ? Math.min(opts.decay, duration - attack) : (duration - attack) * 0.45;

    const osc = c.createOscillator();
    osc.type = opts.type || 'sine';
    const startFreq = Math.max(24, opts.freq || 440);
    osc.frequency.setValueAtTime(startFreq, now);

    if (opts.detune) {
      osc.detune.setValueAtTime(opts.detune, now);
    }

    if (opts.endFreq && opts.endFreq > 0) {
      const rampMode = opts.linearPitch ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime';
      osc.frequency[rampMode](Math.max(20, opts.endFreq), now + duration);
    }

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakVol, now + attack);

    if (decayTime > 0.01 && now + attack + decayTime < now + duration - 0.01) {
      env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peakVol * sustainLevel), now + attack + decayTime);
    }
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    let chain = osc;
    if (opts.filterFreq) {
      const filter = c.createBiquadFilter();
      filter.type = opts.filterType || 'lowpass';
      filter.Q.setValueAtTime(opts.filterQ || 1.1, now);
      filter.frequency.setValueAtTime(Math.max(40, opts.filterFreq), now);
      if (opts.filterEndFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEndFreq), now + duration);
      }
      chain.connect(filter);
      chain = filter;
    }

    chain.connect(env);
    connectOutput(env, opts.wet || 0, opts.pan || 0);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function noise(opts) {
    const c = ensureContext();
    if (!c) return;

    const buf = opts.color === 'white' ? whiteNoiseBuffer : pinkNoiseBuffer;
    if (!buf) return;

    const now = c.currentTime + (opts.delay || 0);
    const duration = Math.max(0.02, opts.duration || 0.14);
    const attack = Math.max(0.002, Math.min(opts.attack !== undefined ? opts.attack : 0.01, duration * 0.5));
    const vol = Math.max(0.0005, opts.vol !== undefined ? opts.vol : 0.08);

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = opts.filterType || 'bandpass';
    filter.Q.setValueAtTime(opts.filterQ || 1.2, now);
    filter.frequency.setValueAtTime(Math.max(40, opts.filterFreq || 1400), now);
    if (opts.filterEndFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEndFreq), now + duration);
    }

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(env);
    connectOutput(env, opts.wet || 0, opts.pan || 0);

    const offset = Math.random() * Math.max(0.01, buf.duration - duration - 0.05);
    src.start(now, offset, duration + 0.03);
  }

  // Podwójny lekko rozstrojony głos (ciepły efekt analogowego synthu)
  function lushVoice(opts) {
    const spread = opts.spread !== undefined ? opts.spread : 6;
    const baseVol = (opts.vol !== undefined ? opts.vol : 0.09) * 0.58;
    tone({ ...opts, vol: baseVol, detune: (opts.detune || 0) - spread, pan: (opts.pan || 0) - 0.18 });
    tone({ ...opts, vol: baseVol, detune: (opts.detune || 0) + spread, pan: (opts.pan || 0) + 0.18 });
  }

  /* ------------------------------------------------------------------------
     DŹWIĘKI INTERFEJSU I KART (FOLEY)
     ------------------------------------------------------------------------ */

  function click() {
    // Krótki, przyjemny "tactile" klik (bez piszczącego sine)
    noise({ color: 'white', duration: 0.022, attack: 0.002, vol: 0.045, filterType: 'bandpass', filterFreq: 3200, filterQ: 2.2 });
    tone({ freq: 520, endFreq: 340, duration: 0.042, attack: 0.003, vol: 0.048, type: 'triangle' });
  }

  function toggle(isOn) {
    if (isOn) {
      tone({ freq: 440, endFreq: 660, duration: 0.075, attack: 0.005, vol: 0.055, type: 'triangle', wet: 0.15 });
    } else {
      tone({ freq: 520, endFreq: 340, duration: 0.075, attack: 0.005, vol: 0.05, type: 'triangle' });
    }
  }

  function expand() {
    noise({ color: 'pink', duration: 0.085, attack: 0.015, vol: 0.045, filterType: 'bandpass', filterFreq: 700, filterEndFreq: 1800, filterQ: 1.4 });
    tone({ freq: 380, endFreq: 520, duration: 0.07, attack: 0.008, vol: 0.032, type: 'sine' });
  }

  function error() {
    tone({ freq: 185, endFreq: 145, duration: 0.11, attack: 0.006, vol: 0.085, type: 'triangle', filterFreq: 620 });
    tone({ freq: 155, endFreq: 118, delay: 0.095, duration: 0.14, attack: 0.006, vol: 0.085, type: 'triangle', filterFreq: 540 });
  }

  function cardDraw() {
    // Realistyczny szelest wysuwanej karty z talii
    noise({
      color: 'white',
      duration: 0.12,
      attack: 0.014,
      vol: 0.075,
      filterType: 'bandpass',
      filterFreq: 1200,
      filterEndFreq: 3600,
      filterQ: 1.6,
      wet: 0.1
    });
    tone({ freq: 180, endFreq: 290, duration: 0.085, attack: 0.006, vol: 0.04, type: 'sine' });
  }

  function cardFlip() {
    // Przestrzenny obrót karty w powietrzu
    noise({
      color: 'pink',
      duration: 0.16,
      attack: 0.025,
      vol: 0.095,
      filterType: 'bandpass',
      filterFreq: 520,
      filterEndFreq: 2400,
      filterQ: 1.1,
      wet: 0.18
    });
    tone({ freq: 140, endFreq: 260, duration: 0.12, attack: 0.012, vol: 0.055, type: 'sine' });
  }

  function cardSwipe(accepted) {
    if (accepted) {
      noise({ color: 'pink', duration: 0.15, attack: 0.01, vol: 0.065, filterType: 'highpass', filterFreq: 900, filterEndFreq: 3400, pan: 0.25 });
    } else {
      noise({ color: 'pink', duration: 0.16, attack: 0.01, vol: 0.06, filterType: 'bandpass', filterFreq: 1600, filterEndFreq: 480, pan: -0.25 });
    }
  }

  function secretUnlock() {
    // Szklane „odkodowanie” tajnej karty
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, i) => {
      tone({
        freq: f,
        delay: i * 0.042,
        duration: 0.24,
        attack: 0.006,
        vol: 0.062,
        type: 'sine',
        wet: 0.42,
        pan: -0.3 + i * 0.2
      });
    });
    noise({ color: 'white', duration: 0.09, attack: 0.01, vol: 0.035, filterType: 'highpass', filterFreq: 4200, wet: 0.25 });
  }

  function secretHide() {
    tone({ freq: 620, endFreq: 310, duration: 0.09, attack: 0.005, vol: 0.05, type: 'triangle', wet: 0.18 });
  }

  function rerollTarget() {
    const freqs = [460, 560, 720];
    freqs.forEach((f, i) => {
      noise({ color: 'white', delay: i * 0.045, duration: 0.02, vol: 0.035, filterType: 'bandpass', filterFreq: 2600 + i * 500 });
      tone({ freq: f, delay: i * 0.045, duration: 0.065, attack: 0.004, vol: 0.052, type: 'triangle' });
    });
  }

  function gameStart() {
    // Ciepły start partii: narastający akord + subtelny szum wejścia
    noise({ color: 'pink', duration: 0.28, attack: 0.08, vol: 0.055, filterType: 'bandpass', filterFreq: 420, filterEndFreq: 1900, wet: 0.3 });
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      lushVoice({
        freq: f,
        delay: i * 0.055,
        duration: 0.48 - i * 0.03,
        attack: 0.018,
        vol: 0.068,
        type: 'triangle',
        filterFreq: 2600,
        wet: 0.38
      });
    });
  }

  /* ------------------------------------------------------------------------
     DŻINGLE ODKRYCIA POD 6 POZIOMÓW TRUDNOŚCI
     ------------------------------------------------------------------------ */

  function revealDeck(deckId) {
    cardFlip();
    switch (deckId) {
      case 'chill': {
        // Krystaliczny, ciepły akord Fmaj9 (kalimba / Rhodes)
        const notes = [349.23, 440, 523.25, 659.25, 783.99];
        notes.forEach((f, i) => {
          tone({
            freq: f,
            delay: 0.03 + i * 0.052,
            duration: 0.48,
            attack: 0.012,
            vol: 0.058,
            type: 'sine',
            wet: 0.48,
            pan: -0.35 + i * 0.17
          });
          tone({
            freq: f * 2,
            delay: 0.03 + i * 0.052,
            duration: 0.18,
            attack: 0.005,
            vol: 0.016,
            type: 'triangle',
            wet: 0.3
          });
        });
        break;
      }

      case 'impreza': {
        // Żywy, imprezowy synth pluck z lekkim bitem
        tone({ freq: 120, endFreq: 48, delay: 0.02, duration: 0.16, attack: 0.004, vol: 0.11, type: 'sine' });
        const riff = [440, 554.37, 659.25, 880];
        riff.forEach((f, i) => {
          lushVoice({
            freq: f,
            delay: 0.03 + i * 0.055,
            duration: i === 3 ? 0.34 : 0.15,
            attack: 0.006,
            vol: 0.075,
            type: 'sawtooth',
            filterFreq: 3200,
            filterEndFreq: 950,
            wet: 0.32
          });
        });
        break;
      }

      case 'szczere': {
        // Kinowy, głęboki pad (Dm9) z długim echem
        const pad = [293.66, 349.23, 440, 523.25, 659.25];
        pad.forEach((f, i) => {
          lushVoice({
            freq: f,
            delay: 0.02 + i * 0.07,
            duration: 0.72,
            attack: 0.09,
            vol: 0.052,
            type: 'sine',
            wet: 0.58,
            spread: 8
          });
        });
        break;
      }

      case 'pary': {
        // Dialog dwóch barw (lewo-prawo) spotykających się w czystej harmonii
        lushVoice({ freq: 392, delay: 0.02, duration: 0.32, attack: 0.012, vol: 0.07, type: 'triangle', pan: -0.45, wet: 0.36 });
        lushVoice({ freq: 493.88, delay: 0.09, duration: 0.32, attack: 0.012, vol: 0.07, type: 'triangle', pan: 0.45, wet: 0.36 });
        lushVoice({ freq: 587.33, delay: 0.16, duration: 0.42, attack: 0.015, vol: 0.072, type: 'sine', pan: -0.15, wet: 0.44 });
        lushVoice({ freq: 783.99, delay: 0.18, duration: 0.44, attack: 0.015, vol: 0.062, type: 'sine', pan: 0.15, wet: 0.44 });
        break;
      }

      case 'hardcore': {
        // 16+: Mocny sub drop + ostrzegawczy metaliczny akcent
        tone({ freq: 145, endFreq: 52, delay: 0.01, duration: 0.38, attack: 0.008, vol: 0.14, type: 'sine' });
        lushVoice({
          freq: 130.81,
          endFreq: 98,
          delay: 0.02,
          duration: 0.42,
          attack: 0.01,
          vol: 0.095,
          type: 'sawtooth',
          filterFreq: 1100,
          filterEndFreq: 280,
          filterQ: 2.8,
          wet: 0.25
        });
        // Napięty metaliczny akcent (mała sekunda / kwinta)
        tone({ freq: 311.13, delay: 0.09, duration: 0.3, attack: 0.005, vol: 0.062, type: 'square', filterFreq: 1600, filterEndFreq: 520, wet: 0.35 });
        tone({ freq: 622.25, delay: 0.13, duration: 0.24, attack: 0.004, vol: 0.036, type: 'triangle', wet: 0.4 });
        noise({ color: 'pink', delay: 0.02, duration: 0.22, attack: 0.005, vol: 0.075, filterType: 'lowpass', filterFreq: 900, filterEndFreq: 220 });
        break;
      }

      case 'dorosli': {
        // 18+: Kinowy "braam" (głęboki sub + warstwowe rozstrojone piły + mroczny dzwon)
        tone({ freq: 98, endFreq: 46, delay: 0.01, duration: 0.65, attack: 0.015, vol: 0.16, type: 'sine' });
        lushVoice({
          freq: 98,
          endFreq: 92.5,
          delay: 0.02,
          duration: 0.62,
          attack: 0.025,
          vol: 0.115,
          type: 'sawtooth',
          filterFreq: 240,
          filterEndFreq: 980,
          filterQ: 3.2,
          spread: 11,
          wet: 0.32
        });
        lushVoice({
          freq: 146.83,
          delay: 0.08,
          duration: 0.56,
          attack: 0.03,
          vol: 0.075,
          type: 'sawtooth',
          filterFreq: 760,
          filterEndFreq: 320,
          spread: 9,
          wet: 0.42
        });
        tone({ freq: 466.16, delay: 0.2, duration: 0.48, attack: 0.01, vol: 0.048, type: 'sine', wet: 0.55 });
        noise({ color: 'pink', delay: 0.02, duration: 0.36, attack: 0.03, vol: 0.085, filterType: 'bandpass', filterFreq: 420, filterEndFreq: 150 });
        break;
      }

      default:
        tone({ freq: 440, delay: 0.03, duration: 0.22, vol: 0.07, type: 'triangle', wet: 0.25 });
    }
  }

  /* ------------------------------------------------------------------------
     WYNIKI TURY + ROSNĄCE COMBO SERII
     ------------------------------------------------------------------------ */

  function outcome(cardType, success, streak) {
    const s = Math.max(0, Number(streak) || 0);
    const semi = COMBO_SEMITONES[Math.min(s, COMBO_SEMITONES.length - 1)];
    const mult = semitoneRatio(semi);

    cardSwipe(success);

    if (cardType === 'W' || cardType === 'E') {
      if (success) {
        // Pełniejsza fanfara za wyzwanie/zdarzenie (skalowana z serią)
        const base = [523.25, 659.25, 783.99, 1046.5];
        base.forEach((f, i) => {
          lushVoice({
            freq: f * mult,
            delay: i * 0.055,
            duration: i === 3 ? 0.38 : 0.16,
            attack: 0.008,
            vol: 0.078,
            type: i === 3 ? 'sine' : 'triangle',
            wet: 0.38
          });
        });
      } else {
        // Odrzucone wyzwanie — cięższa opadająca kadencja
        const failNotes = [293.66, 261.63, 220];
        failNotes.forEach((f, i) => {
          lushVoice({
            freq: f,
            endFreq: f * 0.88,
            delay: i * 0.11,
            duration: i === 2 ? 0.36 : 0.16,
            attack: 0.008,
            vol: 0.072,
            type: 'sawtooth',
            filterFreq: 850 - i * 180,
            wet: 0.22
          });
        });
      }
    } else {
      if (success) {
        // Zaliczone pytanie — czysta, lekka marimba (nie męczy po wielu rundach)
        tone({ freq: 523.25 * mult, delay: 0, duration: 0.16, attack: 0.005, vol: 0.078, type: 'sine', wet: 0.3 });
        tone({ freq: 783.99 * mult, delay: 0.075, duration: 0.24, attack: 0.005, vol: 0.074, type: 'sine', wet: 0.36 });
        tone({ freq: 1567.98 * mult, delay: 0.075, duration: 0.11, attack: 0.004, vol: 0.022, type: 'triangle', wet: 0.25 });
      } else {
        // Odrzucone pytanie — krótkie, stonowane opadnięcie
        tone({ freq: 330, endFreq: 260, duration: 0.12, attack: 0.006, vol: 0.062, type: 'triangle', filterFreq: 900 });
        tone({ freq: 245, endFreq: 195, delay: 0.095, duration: 0.18, attack: 0.006, vol: 0.06, type: 'triangle', filterFreq: 700 });
      }
    }
  }

  function streakMilestone(streak) {
    const level = streak >= 10 ? 3 : (streak >= 5 ? 2 : 1);
    const notes = level === 3
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : (level === 2 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5]);

    notes.forEach((f, i) => {
      tone({
        freq: f,
        delay: 0.04 + i * 0.045,
        duration: 0.34,
        attack: 0.006,
        vol: 0.065,
        type: 'triangle',
        wet: 0.5,
        pan: -0.4 + (i / Math.max(1, notes.length - 1)) * 0.8
      });
    });
    noise({ color: 'white', delay: 0.08, duration: 0.18, attack: 0.01, vol: 0.04, filterType: 'highpass', filterFreq: 4800, wet: 0.3 });
  }

  /* ------------------------------------------------------------------------
     KARTY ZDARZEŃ SPECJALNYCH (WSPÓŁPRACA Z zdarzenia.js)
     ------------------------------------------------------------------------ */

  function lockSnap() {
    // Ciężki metaliczny szczęk zamknięcia
    noise({ color: 'white', duration: 0.05, attack: 0.002, vol: 0.12, filterType: 'bandpass', filterFreq: 2400, filterQ: 2.5 });
    tone({ freq: 145, endFreq: 68, duration: 0.16, attack: 0.003, vol: 0.14, type: 'triangle' });
    tone({ freq: 840, endFreq: 620, delay: 0.025, duration: 0.12, attack: 0.002, vol: 0.055, type: 'square', filterFreq: 1800, wet: 0.25 });
  }

  function stealGrab() {
    // Szybki efekt zgarnięcia punktu
    tone({ freq: 380, endFreq: 760, duration: 0.09, attack: 0.004, vol: 0.08, type: 'sawtooth', filterFreq: 2200 });
    tone({ freq: 987.77, delay: 0.08, duration: 0.18, attack: 0.005, vol: 0.085, type: 'sine', wet: 0.38 });
    tone({ freq: 1318.5, delay: 0.14, duration: 0.24, attack: 0.005, vol: 0.075, type: 'sine', wet: 0.42 });
  }

  function votePick() {
    tone({ freq: 540, endFreq: 680, duration: 0.065, attack: 0.004, vol: 0.06, type: 'sine', wet: 0.18 });
  }

  function bombTick(intensity) {
    const t = clamp(Number(intensity) || 0, 0, 1);
    const freq = 760 + t * 540;
    noise({ color: 'white', duration: 0.018, attack: 0.001, vol: 0.05 + t * 0.04, filterType: 'bandpass', filterFreq: 3200 + t * 1800, filterQ: 3 });
    tone({ freq, endFreq: freq * 0.82, duration: 0.045, attack: 0.002, vol: 0.065 + t * 0.045, type: 'triangle' });
  }

  function bombExplode() {
    // Realistyczny wybuch: sub-bass uderzenie + ryk różowego szumu + trzask odłamków
    tone({ freq: 135, endFreq: 24, duration: 0.68, attack: 0.004, vol: 0.22, type: 'sine' });
    tone({ freq: 92, endFreq: 28, duration: 0.5, attack: 0.004, vol: 0.14, type: 'sawtooth', filterFreq: 340, filterEndFreq: 75 });
    noise({
      color: 'pink',
      duration: 0.85,
      attack: 0.005,
      vol: 0.22,
      filterType: 'lowpass',
      filterFreq: 1800,
      filterEndFreq: 140,
      wet: 0.36
    });
    noise({
      color: 'white',
      duration: 0.24,
      attack: 0.003,
      vol: 0.12,
      filterType: 'bandpass',
      filterFreq: 2800,
      filterEndFreq: 650
    });
  }

  function eventReveal(eventType) {
    cardFlip();
    switch (eventType) {
      case 'BOMB':
        tone({ freq: 110, endFreq: 65, delay: 0.02, duration: 0.28, vol: 0.12, type: 'sine' });
        bombTick(0.2);
        setTimeout(() => bombTick(0.45), 140);
        setTimeout(() => bombTick(0.7), 270);
        break;

      case 'LOCK':
        setTimeout(() => lockSnap(), 90);
        tone({ freq: 165, endFreq: 110, delay: 0.02, duration: 0.32, vol: 0.11, type: 'sawtooth', filterFreq: 620 });
        break;

      case 'DOUBLE': {
        // Krystaliczny złoty mnożnik
        const gold = [587.33, 739.99, 880, 1174.66, 1479.98];
        gold.forEach((f, i) => {
          lushVoice({ freq: f, delay: 0.03 + i * 0.048, duration: 0.38, attack: 0.006, vol: 0.072, type: 'triangle', wet: 0.48 });
        });
        break;
      }

      case 'STEAL':
        tone({ freq: 620, endFreq: 310, delay: 0.02, duration: 0.14, vol: 0.08, type: 'sawtooth', filterFreq: 1600 });
        tone({ freq: 440, endFreq: 880, delay: 0.14, duration: 0.2, vol: 0.085, type: 'triangle', wet: 0.35 });
        break;

      case 'RULE':
        // Dostojny dzwon zasady globalnej
        lushVoice({ freq: 293.66, delay: 0.02, duration: 0.65, attack: 0.015, vol: 0.085, type: 'triangle', wet: 0.55 });
        tone({ freq: 440, delay: 0.12, duration: 0.55, attack: 0.015, vol: 0.07, type: 'sine', wet: 0.55 });
        tone({ freq: 880, delay: 0.12, duration: 0.35, attack: 0.01, vol: 0.03, type: 'sine', wet: 0.5 });
        break;

      case 'PAUSE':
        // Efekt zatrzymania taśmy (tape stop)
        lushVoice({ freq: 460, endFreq: 135, delay: 0.03, duration: 0.42, attack: 0.008, vol: 0.09, type: 'triangle', filterFreq: 1400, filterEndFreq: 260 });
        break;

      default: {
        // ALL, VOTE, ABCD — energetyczna złota karta specjalna
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((f, i) => {
          lushVoice({ freq: f, delay: 0.02 + i * 0.055, duration: 0.32, attack: 0.008, vol: 0.072, type: 'triangle', wet: 0.42 });
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     STOPER, KARY, PRZERWA ETAPOWA, HOLD-TO-END I PODSUMOWANIE
     ------------------------------------------------------------------------ */

  function timerTick(urgent) {
    if (urgent) {
      tone({ freq: 920, endFreq: 860, duration: 0.055, attack: 0.003, vol: 0.078, type: 'triangle', wet: 0.18 });
      noise({ color: 'white', duration: 0.016, vol: 0.035, filterType: 'bandpass', filterFreq: 3400 });
    } else {
      tone({ freq: 580, duration: 0.035, attack: 0.002, vol: 0.04, type: 'sine' });
    }
  }

  function timerAlarm() {
    [0, 0.18, 0.36].forEach((d, idx) => {
      tone({ freq: idx === 1 ? 740 : 980, delay: d, duration: 0.13, attack: 0.005, vol: 0.095, type: 'triangle', filterFreq: 2400, wet: 0.25 });
      tone({ freq: idx === 1 ? 370 : 490, delay: d, duration: 0.13, attack: 0.005, vol: 0.05, type: 'sine' });
    });
  }

  function penaltySpinTick(stepRatio) {
    const t = clamp(Number(stepRatio) || 0, 0, 1);
    const freq = 340 + t * 320;
    noise({ color: 'white', duration: 0.015, vol: 0.035, filterType: 'bandpass', filterFreq: 2400 });
    tone({ freq, duration: 0.045, attack: 0.002, vol: 0.055, type: 'triangle' });
  }

  function penaltyReveal(tier) {
    const heavy = tier === 'heavy';
    const medium = tier === 'medium';
    const baseFreq = heavy ? 110 : (medium ? 146.83 : 196);

    tone({ freq: baseFreq * 1.2, endFreq: baseFreq * 0.72, duration: 0.42, attack: 0.008, vol: heavy ? 0.14 : 0.1, type: 'sine' });
    lushVoice({
      freq: baseFreq * 2,
      endFreq: baseFreq * 1.5,
      delay: 0.04,
      duration: 0.44,
      attack: 0.01,
      vol: heavy ? 0.095 : 0.075,
      type: 'sawtooth',
      filterFreq: heavy ? 1200 : 1600,
      filterEndFreq: 320,
      wet: 0.3
    });
    tone({ freq: heavy ? 311.13 : 392, delay: 0.14, duration: 0.35, attack: 0.01, vol: 0.06, type: 'triangle', wet: 0.36 });
  }

  function breakChime() {
    // Spokojny, odprężający akord przerwy między etapami
    const notes = [329.63, 392, 493.88, 659.25, 783.99];
    notes.forEach((f, i) => {
      tone({
        freq: f,
        delay: i * 0.085,
        duration: 0.75,
        attack: 0.035,
        vol: 0.058,
        type: 'sine',
        wet: 0.56,
        pan: -0.35 + i * 0.18
      });
    });
  }

  function startHoldEnd(durationSec) {
    stopHoldEnd();
    const c = ensureContext();
    if (!c) return;

    const dur = Math.max(0.4, durationSec || 1.2);
    const now = c.currentTime;

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + dur);

    const sub = c.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(80, now);
    sub.frequency.exponentialRampToValueAtTime(190, now + dur);

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(2.4, now);
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + dur);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + dur * 0.92);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.08);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    connectOutput(gain, 0.25, 0);

    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.12);
    sub.stop(now + dur + 0.12);

    activeHoldRiser = { osc, sub, gain };
  }

  function stopHoldEnd() {
    if (!activeHoldRiser || !ctx) {
      activeHoldRiser = null;
      return;
    }
    const { osc, sub, gain } = activeHoldRiser;
    activeHoldRiser = null;
    try {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.stop(now + 0.06);
      sub.stop(now + 0.06);
    } catch (e) {
      // Węzeł mógł się już zatrzymać naturalnie
    }
  }

  function summaryFanfare() {
    // Bogata fanfara końcowa + wystrzał konfetti
    noise({ color: 'white', delay: 0.04, duration: 0.14, attack: 0.004, vol: 0.11, filterType: 'bandpass', filterFreq: 1900, filterEndFreq: 4200, wet: 0.25 });
    const fanfare = [
      { f: 392.0, d: 0.0, dur: 0.22 },
      { f: 523.25, d: 0.1, dur: 0.24 },
      { f: 659.25, d: 0.2, dur: 0.28 },
      { f: 783.99, d: 0.3, dur: 0.55 },
      { f: 1046.5, d: 0.34, dur: 0.72 }
    ];
    fanfare.forEach((n, idx) => {
      lushVoice({
        freq: n.f,
        delay: n.d,
        duration: n.dur,
        attack: 0.012,
        vol: 0.08,
        type: idx >= 3 ? 'triangle' : 'sine',
        wet: 0.48
      });
    });
    // Drobne iskry konfetti po akordzie
    [0.24, 0.33, 0.44, 0.56].forEach((d, idx) => {
      noise({
        color: 'white',
        delay: d,
        duration: 0.055,
        attack: 0.003,
        vol: 0.042,
        filterType: 'highpass',
        filterFreq: 3800 + idx * 450,
        pan: idx % 2 === 0 ? -0.45 : 0.45
      });
    });
  }

  // Zgodność wsteczna z sygnaturą playNote(freq, delay, duration, type, vol, endFreq, cutoff)
  function playNote(freq, delay, duration, type, vol, endFreq, cutoff) {
    tone({
      freq: freq || 440,
      delay: delay || 0,
      duration: duration || 0.18,
      type: type || 'sine',
      vol: vol !== undefined ? vol : 0.08,
      endFreq: endFreq || null,
      filterFreq: cutoff || null,
      wet: 0.18
    });
  }

  function isEnabled() {
    return enabled;
  }

  function setEnabled(val) {
    enabled = Boolean(val);
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, enabled ? '1' : '0');
    } catch (e) {}
    if (!enabled) stopHoldEnd();
    return enabled;
  }

  function toggleEnabled() {
    const next = setEnabled(!enabled);
    if (next) toggle(true);
    return next;
  }

  global.KarciankaAudio = {
    isEnabled,
    setEnabled,
    toggleEnabled,
    unlock: ensureContext,
    playNote,
    click,
    toggle,
    expand,
    error,
    cardDraw,
    cardFlip,
    cardSwipe,
    secretUnlock,
    secretHide,
    rerollTarget,
    gameStart,
    revealDeck,
    outcome,
    streakMilestone,
    eventReveal,
    lockSnap,
    stealGrab,
    votePick,
    bombTick,
    bombExplode,
    timerTick,
    timerAlarm,
    penaltySpinTick,
    penaltyReveal,
    breakChime,
    startHoldEnd,
    stopHoldEnd,
    summaryFanfare
  };
})(window);
