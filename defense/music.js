"use strict";

const TDMusic = (() => {
  let ctx = null;
  let master = null;
  let delayNode = null;
  let delaySend = null;
  let noiseBuf = null;
  let timer = null;
  let running = false;
  let enabled = false;
  let step = 0;
  let nextNoteTime = 0;

  // "calm" | "battle" | "intense" | "boss"
  let intensity = "calm";
  let stageKey = 0; // semitone offset per stage: 0=Am, 5=Dm, 7=Em
  let skillBoost = false;

  // 4-bar epic minor chord progressions (scale semitones relative to A minor)
  // Am(0,3,7) -> F(-4,0,3) -> C(3,7,10) -> G(-2,2,5)  /  Boss: Am -> F -> Dm -> E7
  const PROG_HERO = [
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: -4, chord: [-4, 0, 3, 8] },
    { root: 3,  chord: [3, 7, 10, 15] },
    { root: -2, chord: [-2, 2, 5, 10] },
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: -4, chord: [-4, 0, 3, 8] },
    { root: 5,  chord: [5, 8, 12, 17] },
    { root: 7,  chord: [7, 11, 14, 19] }, // E7 dramatic turnaround!
  ];

  const PROG_BOSS = [
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: 1,  chord: [1, 4, 8, 13] },  // Phrygian tension!
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: -2, chord: [-2, 2, 5, 10] },
    { root: -4, chord: [-4, 0, 3, 8] },
    { root: 5,  chord: [5, 8, 12, 17] },
    { root: 7,  chord: [7, 11, 14, 19] },
    { root: 7,  chord: [7, 10, 14, 19] },
  ];

  // Expressive heroic melodies over 64 steps (4 bars * 16 steps, semitones relative to root A4, null = rest)
  const MELODY_BATTLE = [
    // Bar 1 (Am)
    12, null, 14, 15,  14, null, 12, 7,   10, null, 12, null,  7, null, null, null,
    // Bar 2 (F)
    8, null, 10, 12,   15, null, 14, 12,  10, null, 8, 7,      8, null, 10, null,
    // Bar 3 (C)
    15, null, 15, 17,  19, null, 17, 15,  14, null, 15, 14,    12, null, 10, null,
    // Bar 4 (G -> E7)
    14, null, 12, 10,  12, null, 14, 15,  19, null, 17, 15,    16, null, 19, null,
  ];

  const MELODY_BOSS = [
    // Bar 1 (Am intense riff)
    12, 12, 13, 12,   15, null, 12, 10,   12, 13, 12, 7,       8, null, 7, null,
    // Bar 2 (Phrygian Bb/F)
    13, 13, 15, 13,   17, null, 15, 13,   12, null, 10, 8,     10, null, 12, null,
    // Bar 3 (Climax climb)
    15, null, 17, 19, 20, null, 19, 17,   15, 17, 19, 15,      14, null, 15, null,
    // Bar 4 (Dramatic E7 cadence)
    19, 17, 16, 14,   16, null, 19, 20,   23, null, 20, 19,    24, null, null, null,
  ];

  const MELODY_CALM = [
    12, null, null, 15,  14, null, 12, null,  7, null, null, 10,  12, null, null, null,
    8, null, null, 12,   10, null, 8, null,   7, null, 8, null,   10, null, null, null,
    15, null, null, 14,  12, null, 10, null,  12, null, 14, null, 15, null, null, null,
    14, null, 12, null,  10, null, 7, null,   11, null, 14, null, 12, null, null, null,
  ];

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function ensureContext() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Master compressor for punchy, polished game audio
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.16;

      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(comp).connect(ctx.destination);

      // Subtle atmospheric echo delay bus
      delayNode = ctx.createDelay(0.6);
      delayNode.delayTime.value = 0.22;
      const fb = ctx.createGain();
      fb.gain.value = 0.24;
      const dlFilter = ctx.createBiquadFilter();
      dlFilter.type = "lowpass";
      dlFilter.frequency.value = 2200;
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.24;
      delaySend.connect(delayNode).connect(dlFilter).connect(master);
      dlFilter.connect(fb).connect(delayNode);

      // Pre-built white noise buffer for crisp drums & crash
      const len = ctx.sampleRate * 0.6;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }

  function playSupersawLead(freq, time, dur, vol, bright = 2800) {
    if (!ctx || !master) return;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 2.2;
    const cut = skillBoost ? bright * 1.45 : bright;
    filter.frequency.setValueAtTime(cut * 1.35, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(500, cut * 0.6), time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(master);
    if (delaySend) gain.connect(delaySend);

    // Two slightly detuned oscillators = thick heroic brass/guitar lead!
    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = intensity === "calm" ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(detune, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  function playStringsPad(chordMidis, time, dur, vol) {
    if (!ctx || !master) return;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = intensity === "boss" ? 1900 : 1450;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.08);
    gain.gain.setValueAtTime(vol * 0.85, time + dur * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    filter.connect(gain).connect(master);

    for (const m of chordMidis) {
      const osc = ctx.createOscillator();
      osc.type = intensity === "boss" ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  function playBass(freq, time, dur, vol) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    sub.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    sub.frequency.setValueAtTime(freq * 0.5, time);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(intensity === "calm" ? 550 : 1150, time);
    filter.frequency.exponentialRampToValueAtTime(260, time + dur);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain).connect(master);
    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  function playPluck(freq, time, dur, vol) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain).connect(master);
    if (delaySend) gain.connect(delaySend);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function playKick(time, punch = 0.34) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(165, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);
    gain.gain.setValueAtTime(punch, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
    osc.connect(gain).connect(master);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  function playTom(time, startFreq, vol = 0.2) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.48, time + 0.13);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain).connect(master);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  function playNoiseHit(time, dur, hpFreq, vol) {
    if (!ctx || !master || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = hpFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);
    src.connect(hp).connect(gain).connect(master);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  function playSnare(time, vol = 0.16) {
    playNoiseHit(time, 0.12, 2400, vol);
    playTom(time, 230, vol * 0.65);
  }

  function getBpm() {
    const base = intensity === "boss" ? 156 : intensity === "intense" ? 144 : intensity === "battle" ? 132 : 114;
    return base + (skillBoost ? 8 : 0);
  }

  function scheduleStep(idx, time) {
    const step64 = idx % 64;
    const bar = Math.floor(step64 / 16); // 0..3 (or 0..7 over 128 steps)
    const bar8 = Math.floor((idx % 128) / 16);
    const s = idx % 16;
    const stepDur = 60 / getBpm() / 4;
    const prog = intensity === "boss" ? PROG_BOSS : PROG_HERO;
    const chordInfo = prog[bar8 % prog.length];
    const baseMidi = 45 + stageKey; // A2

    // 1. Orchestral Strings / Organ Pad + Brass Stabs on bar start
    if (s === 0) {
      const chordMidis = chordInfo.chord.map((semi) => baseMidi + 12 + semi);
      playStringsPad(chordMidis, time, stepDur * 15.5, intensity === "calm" ? 0.07 : 0.092);
      // Heroic brass stab on downbeat of bar 1 & bar 3 during battle/intense/boss
      if (intensity !== "calm" && (bar === 0 || bar === 2)) {
        playSupersawLead(midiToFreq(baseMidi + 12 + chordInfo.root), time, stepDur * 2.4, 0.085, 2200);
        playSupersawLead(midiToFreq(baseMidi + 19 + chordInfo.root), time, stepDur * 2.4, 0.07, 2400);
      }
      if (bar === 0 && intensity !== "calm") {
        playNoiseHit(time, 0.45, 4000, 0.12);
      }
    }
    // Syncopated brass/chime lift on beat 4-and in intense/boss
    if ((intensity === "intense" || intensity === "boss" || skillBoost) && s === 14 && bar !== 3) {
      playSupersawLead(midiToFreq(baseMidi + 24 + chordInfo.root), time, stepDur * 1.4, 0.065, 3200);
    }

    // 2. Driving Bassline (octave galloping rhythm in battle/boss)
    const bassMidi = baseMidi + chordInfo.root;
    if (intensity === "calm") {
      if (s === 0 || s === 6 || s === 10) {
        playBass(midiToFreq(bassMidi), time, stepDur * 2.5, 0.14);
      }
    } else if (intensity === "boss") {
      // Relentless 16th-feel metal bass gallop
      if (s % 2 === 0 || s === 15) {
        const oct = s % 4 === 2 ? 12 : 0;
        playBass(midiToFreq(bassMidi + oct), time, stepDur * 1.15, 0.19);
      }
    } else {
      // Driving 8th-note heroic rock bass
      if (s % 2 === 0) {
        const oct = s % 4 === 2 ? 12 : 0;
        playBass(midiToFreq(bassMidi + oct), time, stepDur * 1.5, 0.17);
      }
    }

    // 3. Heroic Supersaw Lead Melody
    const melArr = intensity === "boss" ? MELODY_BOSS : intensity === "calm" ? MELODY_CALM : MELODY_BATTLE;
    const noteSemi = melArr[step64];
    if (noteSemi !== null && noteSemi !== undefined) {
      const freq = midiToFreq(baseMidi + 12 + noteSemi);
      const durMul = intensity === "calm" ? 2.6 : 1.85;
      playSupersawLead(freq, time, stepDur * durMul, intensity === "calm" ? 0.07 : 0.11, intensity === "boss" ? 3400 : 2800);
      // High heroic harmony octave during intense/boss/skill!
      if (intensity === "intense" || intensity === "boss" || skillBoost) {
        playPluck(freq * 2, time, stepDur * 1.4, 0.048);
      }
    }

    // 4. Shimmering Arpeggio (harp in calm, rapid synth in intense/boss/skill)
    if (intensity === "calm") {
      if (s % 2 === 0) {
        const deg = chordInfo.chord[(s / 2) % chordInfo.chord.length];
        playPluck(midiToFreq(baseMidi + 24 + deg), time, stepDur * 1.8, 0.04);
      }
    } else if (intensity === "intense" || intensity === "boss" || skillBoost) {
      const deg = chordInfo.chord[s % chordInfo.chord.length];
      playPluck(midiToFreq(baseMidi + 24 + deg), time, stepDur * 0.85, 0.045);
    }

    // 5. Dynamic Drums + Bar-4 Fill-In!
    if (intensity !== "calm") {
      const isFill = bar === 3 && s >= 12;
      if (isFill) {
        // Exciting tom-tom roll leading into the next phrase!
        const tomPitches = [310, 250, 195, 145];
        playTom(time, tomPitches[s - 12], 0.22);
        if (s === 15) playSnare(time, 0.18);
      } else {
        // Kick pattern (double-bass on boss!)
        if (
          s === 0 || s === 8 ||
          (intensity === "battle" && s === 10) ||
          (intensity === "intense" && (s === 6 || s === 10 || s === 14)) ||
          (intensity === "boss" && (s === 2 || s === 6 || s === 10 || s === 14))
        ) {
          playKick(time, intensity === "boss" ? 0.36 : 0.3);
        }
        // Snare backbeat
        if (s === 4 || s === 12) {
          playSnare(time, intensity === "boss" ? 0.19 : 0.15);
        }
        // Crisp hi-hats
        if (s % 2 === 0 || intensity === "intense" || intensity === "boss") {
          playNoiseHit(time, s === 14 ? 0.1 : 0.03, 7200, s % 4 === 2 ? 0.065 : 0.035);
        }
      }
    }
  }

  function tick() {
    if (!running || !enabled || !ctx) return;
    if (nextNoteTime < ctx.currentTime - 0.15) {
      nextNoteTime = ctx.currentTime + 0.04;
    }
    const lookahead = 0.13;
    while (nextNoteTime < ctx.currentTime + lookahead) {
      scheduleStep(step, nextNoteTime);
      nextNoteTime += 60 / getBpm() / 4;
      step = (step + 1) % 128;
    }
  }

  function setEnabled(flag) {
    enabled = !!flag;
    if (enabled) {
      ensureContext();
      if (!ctx) return;
      if (!running) {
        running = true;
        step = 0;
        nextNoteTime = ctx.currentTime + 0.05;
        timer = setInterval(tick, 32);
      }
    } else {
      running = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }
  }

  function setState({ mode, stageIndex, boost }) {
    if (mode) intensity = mode;
    if (Number.isInteger(stageIndex)) {
      stageKey = [0, 5, 7][stageIndex % 3] || 0;
    }
    skillBoost = !!boost;
  }

  function unlock() {
    if (enabled) {
      ensureContext();
      if (!running && ctx) {
        running = true;
        step = 0;
        nextNoteTime = ctx.currentTime + 0.05;
        timer = setInterval(tick, 32);
      }
    }
  }

  return { setEnabled, setState, unlock };
})();
