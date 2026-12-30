"use strict";

const CQMusic = (() => {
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
  let fantasy = false;
  let score = null;

  // "calm" | "skirmish" | "intense" | "climax"
  let intensity = "skirmish";
  let stageKey = 0;
  let skillBoost = false;

  // Epic 8-bar tactical march & climax progression (relative to D minor / A minor)
  const PROG_MARCH = [
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: -2, chord: [-2, 2, 5, 10] },
    { root: -4, chord: [-4, 0, 3, 8] },
    { root: -2, chord: [-2, 2, 5, 10] },
    { root: 0,  chord: [0, 3, 7, 12] },
    { root: 3,  chord: [3, 7, 10, 15] },
    { root: 5,  chord: [5, 8, 12, 17] },
    { root: 7,  chord: [7, 11, 14, 19] }, // Dramatic dominant turnaround!
  ];

  const MELODY_CALM = [
    12, null, null, 14,  15, null, 14, null,  12, null, 10, null,  7, null, null, null,
    8, null, null, 10,   12, null, 10, null,  7, null, 8, null,    10, null, null, null,
    12, null, 14, 15,    17, null, 15, null,  14, null, 12, null,  10, null, null, null,
    12, null, 14, null,  15, null, 14, null,  11, null, 14, null,  12, null, null, null,
  ];

  const MELODY_SKIRMISH = [
    12, null, 12, 14,  15, null, 14, 12,  10, null, 12, 14,  7, null, null, null,
    10, null, 10, 12,  14, null, 12, 10,  8, null, 10, 12,   10, null, 7, null,
    12, null, 15, 17,  19, null, 17, 15,  14, null, 15, 17,  15, null, 14, null,
    17, null, 15, 14,  12, null, 14, 15,  16, null, 19, 17,  19, null, null, null,
  ];

  const MELODY_CLIMAX = [
    19, 19, 17, 19,   20, null, 19, 17,   15, 17, 19, 15,    14, null, 15, null,
    17, 17, 15, 17,   19, null, 17, 15,   14, null, 12, 14,  15, null, 17, null,
    19, null, 20, 22, 24, null, 22, 20,   19, 20, 22, 19,    17, null, 19, null,
    22, 20, 19, 17,   19, null, 22, 23,   24, null, 23, 22,  24, null, null, null,
  ];

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensureContext() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.16;

      master = ctx.createGain();
      master.gain.value = 0.24;
      master.connect(comp).connect(ctx.destination);

      delayNode = ctx.createDelay(0.6);
      delayNode.delayTime.value = 0.21;
      const fb = ctx.createGain();
      fb.gain.value = 0.24;
      const dlFilter = ctx.createBiquadFilter();
      dlFilter.type = "lowpass";
      dlFilter.frequency.value = 2200;
      delaySend = ctx.createGain();
      delaySend.gain.value = 0.22;
      delaySend.connect(delayNode).connect(dlFilter).connect(master);
      dlFilter.connect(fb).connect(delayNode);

      const len = ctx.sampleRate * 0.6;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  }

  function playBrassLead(freq, time, dur, vol, bright = 2700) {
    if (!ctx || !master) return;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 2.0;
    const cut = skillBoost ? bright * 1.45 : bright;
    filter.frequency.setValueAtTime(cut * 1.3, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(480, cut * 0.6), time + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    filter.connect(gain);
    gain.connect(master);
    if (delaySend) gain.connect(delaySend);
    for (const det of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = intensity === "calm" ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(det, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  function playPad(midis, time, dur, vol) {
    if (!ctx || !master) return;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = intensity === "climax" ? 1850 : 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.08);
    gain.gain.setValueAtTime(vol * 0.85, time + dur * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    filter.connect(gain).connect(master);
    for (const m of midis) {
      const osc = ctx.createOscillator();
      osc.type = intensity === "climax" ? "sawtooth" : "triangle";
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
    filter.frequency.setValueAtTime(intensity === "calm" ? 540 : 1150, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + dur);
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

  function playKick(time, punch = 0.32) {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(160, time);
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
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.48, time + 0.12);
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
    playNoiseHit(time, 0.11, 2400, vol);
    playTom(time, 225, vol * 0.65);
  }

  function currentBpm() {
    let bpm = intensity === "climax" ? 154 : intensity === "intense" ? 142 : intensity === "skirmish" ? 130 : 114;
    if (skillBoost) bpm += 8;
    return bpm;
  }

  function scheduleStep(idx, time) {
    const step64 = idx % 64;
    const bar = Math.floor(step64 / 16);
    const bar8 = Math.floor((idx % 128) / 16);
    const s = idx % 16;
    const stepDur = 60 / currentBpm() / 4;
    const chordInfo = PROG_MARCH[bar8 % PROG_MARCH.length];
    const baseMidi = 45 + stageKey;

    if (s === 0) {
      playPad(chordInfo.chord.map((c) => baseMidi + 12 + c), time, stepDur * 15.5, intensity === "calm" ? 0.065 : 0.09);
      if (intensity !== "calm" && (bar === 0 || bar === 2)) {
        playBrassLead(midiToFreq(baseMidi + 12 + chordInfo.root), time, stepDur * 2.2, 0.08, 2200);
        playBrassLead(midiToFreq(baseMidi + 19 + chordInfo.root), time, stepDur * 2.2, 0.065, 2400);
      }
      if (bar === 0 && intensity !== "calm") playNoiseHit(time, 0.42, 4000, 0.11);
    }

    const bassMidi = baseMidi + chordInfo.root;
    if (intensity === "calm") {
      if (s === 0 || s === 6 || s === 10) playBass(midiToFreq(bassMidi), time, stepDur * 2.4, 0.14);
    } else if (s % 2 === 0 || (intensity === "climax" && s === 15)) {
      const oct = s % 4 === 2 ? 12 : 0;
      playBass(midiToFreq(bassMidi + oct), time, stepDur * 1.4, intensity === "climax" ? 0.19 : 0.16);
    }

    const mel = intensity === "climax" ? MELODY_CLIMAX : intensity === "calm" ? MELODY_CALM : MELODY_SKIRMISH;
    const note = mel[step64];
    if (note !== null && note !== undefined) {
      const freq = midiToFreq(baseMidi + 12 + note);
      playBrassLead(freq, time, stepDur * (intensity === "calm" ? 2.4 : 1.8), intensity === "calm" ? 0.07 : 0.105, intensity === "climax" ? 3300 : 2700);
      if (intensity === "intense" || intensity === "climax" || skillBoost) {
        playPluck(freq * 2, time, stepDur * 1.3, 0.045);
      }
    }

    if (intensity === "calm") {
      if (s % 2 === 0) {
        const deg = chordInfo.chord[(s / 2) % chordInfo.chord.length];
        playPluck(midiToFreq(baseMidi + 24 + deg), time, stepDur * 1.8, 0.038);
      }
    } else if (intensity === "intense" || intensity === "climax" || skillBoost) {
      const deg = chordInfo.chord[s % chordInfo.chord.length];
      playPluck(midiToFreq(baseMidi + 24 + deg), time, stepDur * 0.85, 0.042);
    }

    if (intensity !== "calm") {
      const isFill = bar === 3 && s >= 12;
      if (isFill) {
        playTom(time, [300, 240, 190, 140][s - 12], 0.21);
        if (s === 15) playSnare(time, 0.18);
      } else {
        if (s === 0 || s === 8 || (intensity !== "skirmish" && (s === 6 || s === 10)) || (intensity === "climax" && s === 14)) {
          playKick(time, intensity === "climax" ? 0.35 : 0.28);
        }
        if (s === 4 || s === 12 || (intensity === "climax" && s === 15)) {
          playSnare(time, intensity === "climax" ? 0.18 : 0.14);
        }
        if (s % 2 === 0 || intensity === "intense" || intensity === "climax") {
          playNoiseHit(time, s === 14 ? 0.09 : 0.03, 7200, s % 4 === 2 ? 0.06 : 0.032);
        }
      }
    }
  }

  function tick() {
    if (!running || !enabled || !ctx) return;
    if (nextNoteTime < ctx.currentTime - 0.15) {
      nextNoteTime = ctx.currentTime + 0.04;
    }
    while (nextNoteTime < ctx.currentTime + 0.14) {
      scheduleStep(step, nextNoteTime);
      nextNoteTime += 60 / currentBpm() / 4;
      step = (step + 1) % 128;
    }
  }

  function syncPlayback() {
    if (!enabled || fantasy) {
      running = false;
      if (timer) clearInterval(timer);
      timer = null;
      if (master) master.gain.value = 0;
    }
    if (!enabled || !fantasy) score?.pause();
    if (!enabled) return;

    if (fantasy) {
      if (!score) {
        score = new Audio("assets/fantasy-battle.mp3");
        score.loop = true;
      }
      score.volume = scoreVolume();
      if (score.paused) score.play().catch(() => {});
    } else {
      ensureContext();
      if (master) master.gain.value = 0.24;
      if (!running && ctx) {
        running = true;
        step = 0;
        nextNoteTime = ctx.currentTime + 0.05;
        timer = setInterval(tick, 32);
      }
    }
  }

  function scoreVolume() {
    const levels = { calm: 0.4, skirmish: 0.54, intense: 0.66, climax: 0.76 };
    return levels[intensity] + (skillBoost ? 0.06 : 0);
  }

  return {
    setEnabled(val) {
      enabled = !!val;
      syncPlayback();
    },
    isEnabled() { return enabled; },
    setCampaign(nextFantasy) {
      if (nextFantasy === fantasy) return;
      fantasy = nextFantasy;
      syncPlayback();
    },
    setState({ intensity: nextInt, stageIndex, skillActive }) {
      if (nextInt) intensity = nextInt;
      if (typeof stageIndex === "number") {
        const keys = [0, 2, 5, 7, 3, 9];
        stageKey = keys[stageIndex % keys.length];
      }
      skillBoost = !!skillActive;
      if (fantasy && score && score.volume !== scoreVolume()) score.volume = scoreVolume();
    },
    unlock() { if (enabled) syncPlayback(); },
  };
})();
