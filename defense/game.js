"use strict";

(() => {
  const $ = (s) => document.querySelector(s);
  const SAVE_KEY = "school-defense-v1";
  const CHECKPOINT_KEY = "school-defense-checkpoint-v1";
  const COOKIE_PROFILE = "sd_profile";
  const COOKIE_CHECKPOINT = "sd_checkpoint";
  const SPEEDS = [1, 1.5, 2, 2.5];

  const canvas = $("#map");
  const ctx = TDArt.setupCanvas(canvas);
  const shell = $(".shell");
  const titleScreen = $("#title-screen");
  const gameScreen = $("#game-screen");
  const titleBack = $("#title-back");
  const overlay = $("#overlay");
  const commanderDialog = $("#commander-dialog");
  const nameDialog = $("#name-dialog");
  const rankingDialog = $("#ranking-dialog");

  function fitBattlefieldCanvas() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = window.devicePixelRatio || 1;
    const requiredScale = Math.max(width / MAP_WIDTH, height / MAP_HEIGHT) * density;
    const scale = Math.max(1, Math.min(3, Math.ceil(requiredScale * 4) / 4));
    TDArt.setupCanvas(canvas, scale);
  }

  if (typeof ResizeObserver === "function") {
    new ResizeObserver(fitBattlefieldCanvas).observe(canvas);
  }
  window.addEventListener("resize", fitBattlefieldCanvas, { passive: true });

  let audioCtx = null;
  let toastTimer = 0;
  let cutinTimer = 0;
  let animTime = 0;
  let lastFrame = 0;
  let debugSession = null; // null | { mode: "all" | "fresh", unlocked: number }
  let debugTyped = "";
  let logoTapCount = 0;
  let logoTapUntil = 0;
  let rankingFilter = { diff: "normal", board: "s-0" };
  let reopenOverlayAfterRanking = false;

  const RANK_ORDER = { C: 1, B: 2, A: 3, S: 4 };
  const RANK_BY_NUM = ["", "C", "B", "A", "S"];

  function setCookie(name, value, days = 180) {
    try {
      const encoded = encodeURIComponent(value);
      if (encoded.length > 3600) return; // Respect 4KB cookie limit
      const maxAge = days * 86400;
      document.cookie = `${name}=${encoded}; max-age=${maxAge}; path=/; SameSite=Lax`;
    } catch {
      // Ignore cookie errors
    }
  }

  function getCookie(name) {
    try {
      const prefix = `${name}=`;
      for (const part of document.cookie.split(";")) {
        const trimmed = part.trim();
        if (trimmed.startsWith(prefix)) return decodeURIComponent(trimmed.slice(prefix.length));
      }
    } catch {
      // Ignore cookie parse errors
    }
    return null;
  }

  function clearCookie(name) {
    try {
      document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax`;
    } catch {
      // Ignore
    }
  }

  function readStorageJson(key, cookieName) {
    const sources = [
      () => localStorage.getItem(key),
      () => getCookie(cookieName),
      () => sessionStorage.getItem(key),
    ];
    for (const getter of sources) {
      try {
        const raw = getter();
        if (raw) return JSON.parse(raw);
      } catch {
        // Try next source
      }
    }
    return null;
  }

  function writeStorageJson(key, cookieName, obj) {
    const str = JSON.stringify(obj);
    try { localStorage.setItem(key, str); } catch {}
    try { sessionStorage.setItem(key, str); } catch {}
    if (cookieName) setCookie(cookieName, str);
  }

  function sanitizeName(raw) {
    return String(raw || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16) || "ゲスト";
  }

  function loadSave() {
    const raw = readStorageJson(SAVE_KEY, COOKIE_PROFILE) || {};
    return {
      playerName: sanitizeName(raw.playerName || raw.name),
      nameRegistered: Boolean(raw.nameRegistered || (raw.playerName && raw.playerName !== "ゲスト")),
      commander: Number.isInteger(raw.commander) && COMMANDERS[raw.commander] ? raw.commander : 0,
      difficulty: raw.difficulty === "hard" ? "hard" : "normal",
      unlocked: Number.isInteger(raw.unlocked) ? Math.min(STAGES.length - 1, Math.max(0, raw.unlocked)) : 0,
      ranks: raw.ranks && typeof raw.ranks === "object" ? raw.ranks : {},
      ranksHard: raw.ranksHard && typeof raw.ranksHard === "object" ? raw.ranksHard : {},
      best: raw.best && typeof raw.best === "object" ? raw.best : {},
      bestHard: raw.bestHard && typeof raw.bestHard === "object" ? raw.bestHard : {},
      perfect: raw.perfect && typeof raw.perfect === "object" ? raw.perfect : {},
      perfectHard: raw.perfectHard && typeof raw.perfectHard === "object" ? raw.perfectHard : {},
      localBoards: raw.localBoards && typeof raw.localBoards === "object" ? raw.localBoards : {},
      sound: raw.sound !== false,
      music: raw.music !== false,
    };
  }

  const save = loadSave();

  function persistSave() {
    // Store compact copy in Cookie (without large localBoards) and full copy in local/sessionStorage
    const fullStr = JSON.stringify(save);
    try { localStorage.setItem(SAVE_KEY, fullStr); } catch {}
    try { sessionStorage.setItem(SAVE_KEY, fullStr); } catch {}
    const { localBoards, ...compact } = save;
    setCookie(COOKIE_PROFILE, JSON.stringify(compact));
  }

  function loadCheckpoint() {
    const cp = readStorageJson(CHECKPOINT_KEY, COOKIE_CHECKPOINT);
    if (!cp || cp.v !== 1 || !STAGES[cp.stageIndex] || !Array.isArray(cp.towers)) return null;
    return cp;
  }

  function saveCheckpoint(silent = true) {
    if (!state || state.ended || debugSession) return false;
    const cp = {
      v: 1,
      stageIndex: state.stageIndex,
      hard: !!state.hard,
      commander: state.commander.id,
      gold: Math.floor(state.gold),
      lives: state.lives,
      maxLives: state.maxLives,
      // Resume safely at start of active wave; keep cleared wave index during inter-wave countdown
      waveIndex: (state.waveActive && (state.spawnQueue.length > 0 || state.enemies.length > 0))
        ? Math.max(-1, state.waveIndex - 1)
        : state.waveIndex,
      kills: state.kills,
      maxCombo: state.maxCombo || 0,
      earlyWaveCalls: state.earlyWaveCalls || 0,
      soldCount: state.soldCount || 0,
      elapsed: Math.round(state.elapsed * 10) / 10,
      skillCooldownLeft: Math.round(state.skillCooldownLeft * 10) / 10,
      towers: state.towers.map((t) => [t.type, t.c, t.r, t.level, t.invested, Math.round(t.hp)]),
      savedAt: Date.now(),
    };
    writeStorageJson(CHECKPOINT_KEY, COOKIE_CHECKPOINT, cp);
    if (!silent) showToast("💾 セーブしました！次回「つづきから」で再開できます", 2.4);
    return true;
  }

  function clearCheckpoint() {
    try { localStorage.removeItem(CHECKPOINT_KEY); } catch {}
    try { sessionStorage.removeItem(CHECKPOINT_KEY); } catch {}
    clearCookie(COOKIE_CHECKPOINT);
  }

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, dur, type = "triangle", vol = 0.08, slideTo = null, cutoff = 3200, mapX) {
    if (!save.sound) return;
    ensureAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.014, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(filter).connect(gain);
    if (Number.isFinite(mapX) && typeof audioCtx.createStereoPanner === "function") {
      const panner = audioCtx.createStereoPanner();
      panner.pan.value = Math.max(-.8, Math.min(.8, (mapX / MAP_WIDTH * 2 - 1) * .8));
      gain.connect(panner).connect(audioCtx.destination);
    } else {
      gain.connect(audioCtx.destination);
    }
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  const SFX = {
    ui: () => { playTone(560, 0.055, "sine", 0.05, 720, 2600); },
    place: () => {
      playTone(300, 0.08, "triangle", 0.09, 480, 2400);
      setTimeout(() => playTone(640, 0.09, "sine", 0.06, 860, 3200), 35);
    },
    upgrade: (lv = 1) => {
      if (lv >= 4) {
        [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => setTimeout(() => playTone(f, 0.2, "sine", 0.09, null, 4200), i * 50));
      } else if (lv >= 3) {
        [440, 587, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.15, "triangle", 0.08, null, 3400), i * 50));
      } else {
        playTone(480, 0.09, "sine", 0.08, 720, 3000);
        setTimeout(() => playTone(720, 0.12, "triangle", 0.075, 960, 3400), 55);
      }
    },
    sell: () => {
      playTone(520, 0.08, "sine", 0.07, 340, 2200);
      setTimeout(() => playTone(780, 0.09, "sine", 0.05, 880, 2600), 50);
    },
    chalk: (x) => { playTone(620, 0.045, "triangle", 0.032, 390, 2000, x); },
    spray: (x) => { playTone(320, 0.1, "sine", 0.035, 190, 1400, x); },
    tesla: (x) => {
      playTone(760, 0.065, "triangle", 0.045, 420, 2400, x);
      playTone(1140, 0.05, "sine", 0.025, 680, 2800, x);
    },
    cannon: (x) => {
      playTone(145, 0.16, "triangle", 0.09, 52, 900, x);
      playTone(220, 0.1, "sine", 0.05, 80, 1200, x);
    },
    crit: () => {
      playTone(980, 0.09, "sine", 0.065, 1480, 4400);
    },
    coin: (combo = 1) => {
      const mul = Math.pow(1.045, Math.min(combo, 12));
      playTone(740 * mul, 0.065, "sine", 0.045, 1100 * mul, 3600);
    },
    breath: () => { playTone(135, 0.22, "triangle", 0.08, 72, 950); },
    towerHit: (x) => {
      playTone(190, 0.11, "triangle", 0.075, 95, 1100, x);
      playTone(340, 0.06, "sine", 0.04, 180, 1400, x);
    },
    towerBreak: (x) => {
      playTone(170, 0.24, "sawtooth", 0.085, 56, 900, x);
      setTimeout(() => playTone(115, 0.22, "triangle", 0.08, 48, 700, x), 60);
    },
    repair: () => {
      playTone(540, 0.09, "sine", 0.075, 810, 3400);
      setTimeout(() => playTone(810, 0.12, "triangle", 0.07, 1080, 3800), 55);
    },
    bossAlert: () => {
      [220, 277, 330, 220].forEach((f, i) => setTimeout(() => playTone(f, 0.2, "sawtooth", 0.075, f * 0.96, 1300), i * 110));
    },
    skill: () => {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => playTone(f, 0.18, "triangle", 0.09, null, 3800), i * 52));
    },
    wave: () => {
      playTone(587, 0.15, "sine", 0.085, null, 3000);
      setTimeout(() => playTone(880, 0.24, "sine", 0.085, null, 3400), 130);
    },
    leak: () => {
      playTone(155, 0.25, "triangle", 0.13, 52, 850);
      setTimeout(() => playTone(105, 0.2, "sawtooth", 0.065, 48, 700), 38);
    },
    win: () => {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => playTone(f, 0.24, "triangle", 0.095, null, 3800), i * 85));
    },
    lose: () => {
      [340, 294, 247, 196].forEach((f, i) => setTimeout(() => playTone(f, 0.24, "triangle", 0.085, null, 1400), i * 110));
    },
  };

  function syncMusicState() {
    if (typeof TDMusic === "undefined") return;
    if (!state || state.ended || !state.waveActive) {
      TDMusic.setState({ mode: "calm", stageIndex: state?.stageIndex ?? 0, boost: false });
      return;
    }
    const hasBoss = state.enemies.some((e) => e.boss);
    const lowHp = state.lives <= Math.ceil(state.maxLives * 0.45);
    const lateWave = state.waveIndex >= state.stage.waves.length - 2;
    const mode = hasBoss ? "boss" : (lowHp || lateWave) ? "intense" : "battle";
    const boost = state.globalRateBuffTimer > 0 || state.globalDmgBuffTimer > 0 || state.freezeOverlayTimer > 0;
    TDMusic.setState({ mode, stageIndex: state.stageIndex, boost });
  }

  function syncAudioButtons() {
    $("#sound").textContent = save.sound ? "SE ON" : "SE OFF";
    $("#sound").setAttribute("aria-pressed", String(save.sound));
    $("#bgm").textContent = save.music ? "BGM ON" : "BGM OFF";
    $("#bgm").setAttribute("aria-pressed", String(save.music));
    if (window.GameAds) GameAds.sound(save.sound || save.music);
    if (typeof TDMusic !== "undefined") {
      TDMusic.setEnabled(save.music);
      syncMusicState();
    }
  }

  let state = null;
  TDArt.classroomOakReady.then(loaded => {
    if (loaded && state?.stage.theme === "classroom") {
      state.backdrop = TDArt.buildStageBackdrop(state.stage, state.grid, state.terrainMap);
    }
  });
  const TOWER_BY_ID = Object.fromEntries(TOWERS.map((t) => [t.id, t]));
  const towerIconCache = new Map();
  function getTowerIcon(towerId, level = 0) {
    const key = `${towerId}:${level}`;
    if (!towerIconCache.has(key)) {
      towerIconCache.set(key, TDArt.towerIconDataUrl(towerId, level));
    }
    return towerIconCache.get(key);
  }
  const castleIconCache = new Map();
  function getCastleIcon(commander, hpRatio) {
    const tier = hpRatio <= 0.35 ? "danger" : hpRatio <= 0.72 ? "warn" : "ok";
    const key = `${commander.id}:${tier}`;
    if (!castleIconCache.has(key)) {
      const sample = tier === "danger" ? 0.2 : tier === "warn" ? 0.55 : 1;
      castleIconCache.set(key, TDArt.castleIconDataUrl(commander, sample));
    }
    return castleIconCache.get(key);
  }

  function getCommander() {
    return COMMANDERS[save.commander] || COMMANDERS[0];
  }

  function showToast(text, duration = 2.4) {
    const el = $("#toast");
    el.textContent = text;
    el.hidden = false;
    toastTimer = duration;
  }

  function showSkillCutin(cmd) {
    const el = $("#skill-cutin");
    $("#cutin-img").src = cmd.portrait;
    $("#cutin-title").textContent = `${cmd.name}「${cmd.skillName}」`;
    el.style.borderColor = cmd.skillColor || "#ffd16b";
    el.hidden = false;
    // Restart animation cleanly
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    cutinTimer = 1.55;
  }

  function isHardMode() {
    return save.difficulty === "hard";
  }

  function computeRank(lives, maxLives) {
    const ratio = lives / maxLives;
    if (lives === maxLives) return "S";
    if (ratio >= 0.75) return "A";
    if (ratio >= 0.45) return "B";
    return "C";
  }

  function getRankBonusForStage(stageIndex) {
    if (stageIndex <= 0) return { rank: null, bonus: 0 };
    const rankMap = debugSession
      ? (debugSession.ranks || {})
      : (isHardMode() ? save.ranksHard : save.ranks);
    const prevRank = rankMap[stageIndex - 1];
    if (!prevRank || !RANK_REWARDS[prevRank]) return { rank: null, bonus: 0 };
    return { rank: prevRank, bonus: RANK_REWARDS[prevRank].bonus };
  }

  function createStageState(stageIndex) {
    const stage = STAGES[stageIndex];
    const cmd = getCommander();
    const hard = isHardMode();
    const grid = buildStageGrid(stage);
    const terrainMap = buildTerrainMap(stage);
    const pathsPx = stage.paths.map(pathToPixels);
    const backdrop = TDArt.buildStageBackdrop(stage, grid, terrainMap);
    const goalTiles = [];
    const seenGoal = new Set();
    for (const p of stage.paths) {
      const g = p[p.length - 1];
      const key = `${g[0]},${g[1]}`;
      if (!seenGoal.has(key)) {
        seenGoal.add(key);
        goalTiles.push({ x: g[0] * TILE_SIZE + TILE_SIZE / 2, y: g[1] * TILE_SIZE + TILE_SIZE / 2 });
      }
    }
    const goalTile = stage.paths[0][stage.paths[0].length - 1];
    const rankBonus = getRankBonusForStage(stageIndex);
    const lives = Math.max(6, stage.lives - (hard ? 2 : 0));
    const startGold = BASE_START_GOLD + cmd.bonuses.startGold + rankBonus.bonus;
    return {
      stageIndex,
      stage,
      hard,
      commander: cmd,
      grid,
      terrainMap,
      pathsPx,
      goalTiles,
      backdrop,
      commanderPos: {
        x: Math.min(MAP_WIDTH - 20, goalTile[0] * TILE_SIZE + 16),
        y: Math.max(24, goalTile[1] * TILE_SIZE - 14),
      },
      rankBonus,
      gold: startGold,
      displayGold: startGold,
      lastGoldNotified: startGold,
      lives,
      maxLives: lives,
      waveIndex: -1,
      waveActive: false,
      waveCountdown: 0,
      spawnQueue: [],
      waveElapsed: 0,
      kills: 0,
      towers: [],
      enemies: [],
      projectiles: [],
      effects: [],
      floats: [],
      selectedBuildType: "chalk",
      selectedTower: null,
      hoverTile: null,
      speedIndex: 0,
      speed: SPEEDS[0],
      paused: false,
      ended: false,
      skillCooldownLeft: 0,
      globalRateBuffTimer: 0,
      globalRateMul: 1,
      globalDmgBuffTimer: 0,
      skillFlashTimer: 0,
      skillFlashColor: "#ffd16b",
      freezeOverlayTimer: 0,
      baseHitFlash: 0,
      damageVignette: 0,
      shakeTimer: 0,
      shakeAmp: 0,
      combo: 0,
      maxCombo: 0,
      comboTimer: 0,
      earlyWaveCalls: 0,
      soldCount: 0,
      elapsed: 0,
      nextId: 1,
    };
  }

  function renderTerrainLegend() {
    const wrap = $("#terrain-legend");
    wrap.replaceChildren();
    if (!state) return;
    const seen = new Set((state.stage.terrain || []).map((t) => t.type));
    for (const key of seen) {
      const info = TERRAIN_INFO[key];
      if (!info) continue;
      const chip = document.createElement("span");
      chip.className = "terrain-chip";
      chip.innerHTML = `<i class="terrain-dot" style="background:${info.color}"></i><b>${info.name}</b>：${info.desc}`;
      wrap.append(chip);
    }
  }

  function effectiveUnlocked() {
    if (!debugSession) return save.unlocked;
    return debugSession.mode === "all" ? STAGES.length - 1 : debugSession.unlocked;
  }

  function enterDebug(mode = "all") {
    debugSession = { mode, unlocked: mode === "all" ? STAGES.length - 1 : 0 };
    renderTitle();
    openDebugDialog();
  }

  function exitDebug() {
    debugSession = null;
    closeOverlay();
    if (state) showTitle();
    else renderTitle();
  }

  function openDebugDialog() {
    const wrap = document.createElement("div");
    wrap.style.display = "grid";
    wrap.style.gap = "10px";

    const modeRow = document.createElement("div");
    modeRow.style.display = "flex";
    modeRow.style.gap = "8px";
    modeRow.style.flexWrap = "wrap";
    for (const [m, label] of [["all", "全ステージ解放"], ["fresh", "初期状態からテスト"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = debugSession?.mode === m ? "button primary" : "button";
      b.textContent = label;
      b.onclick = () => {
        debugSession = { mode: m, unlocked: m === "all" ? STAGES.length - 1 : 0 };
        renderTitle();
        openDebugDialog();
      };
      modeRow.append(b);
    }
    wrap.append(modeRow);

    const stageRow = document.createElement("div");
    stageRow.style.display = "grid";
    stageRow.style.gap = "6px";
    STAGES.forEach((st, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "button";
      b.style.justifyContent = "space-between";
      b.innerHTML = `<span>STAGE 0${i + 1}：${st.name}</span><span>${st.waves.length} Waves ▶</span>`;
      b.onclick = () => {
        closeOverlay();
        startStage(i);
      };
      stageRow.append(b);
    });
    wrap.append(stageRow);

    if (state) {
      const cheatRow = document.createElement("div");
      cheatRow.style.display = "flex";
      cheatRow.style.gap = "8px";
      cheatRow.style.flexWrap = "wrap";
      const addGoldBtn = document.createElement("button");
      addGoldBtn.type = "button";
      addGoldBtn.className = "button";
      addGoldBtn.textContent = "部費 +500";
      addGoldBtn.onclick = () => {
        state.gold += 500;
        syncHud();
        renderInspector();
        closeOverlay();
        showToast("[DEBUG] 部費 +500", 1.8);
      };
      const chargeBtn = document.createElement("button");
      chargeBtn.type = "button";
      chargeBtn.className = "button";
      chargeBtn.textContent = "必殺技 即チャージ";
      chargeBtn.onclick = () => {
        state.skillCooldownLeft = 0;
        syncHud();
        closeOverlay();
        showToast("[DEBUG] 必殺技チャージ完了", 1.8);
      };
      const nextWaveBtn = document.createElement("button");
      nextWaveBtn.type = "button";
      nextWaveBtn.className = "button";
      nextWaveBtn.textContent = "次のWaveを即開始";
      nextWaveBtn.onclick = () => {
        closeOverlay();
        startNextWave(false);
      };
      cheatRow.append(addGoldBtn, chargeBtn, nextWaveBtn);
      wrap.append(cheatRow);
    }

    showOverlay(
      "DEBUG モード",
      "テスト中のクリア・スコアは通常のセーブデータに保存されません。",
      wrap,
      [
        ["デバッグ終了", exitDebug, false],
        ["とじる", closeOverlay, true],
      ],
      false
    );
  }

  function resumeFromCheckpoint(cp) {
    if (!cp || !STAGES[cp.stageIndex]) return;
    save.difficulty = cp.hard ? "hard" : "normal";
    if (COMMANDERS[cp.commander]) save.commander = cp.commander;
    persistSave();
    startStage(cp.stageIndex, cp);
  }

  function startStage(stageIndex, checkpoint = null) {
    state = createStageState(stageIndex);
    if (checkpoint) {
      state.gold = Math.max(0, Number(checkpoint.gold) || state.gold);
      state.displayGold = state.gold;
      state.lastGoldNotified = state.gold;
      state.lives = Math.min(state.maxLives, Math.max(1, Number(checkpoint.lives) || state.lives));
      state.waveIndex = Number.isInteger(checkpoint.waveIndex) ? checkpoint.waveIndex : -1;
      state.kills = Number(checkpoint.kills) || 0;
      state.maxCombo = Number(checkpoint.maxCombo) || 0;
      state.earlyWaveCalls = Number(checkpoint.earlyWaveCalls) || 0;
      state.soldCount = Number(checkpoint.soldCount) || 0;
      state.elapsed = Number(checkpoint.elapsed) || 0;
      state.skillCooldownLeft = Number(checkpoint.skillCooldownLeft) || 0;
      state.towers = (checkpoint.towers || [])
        .filter(([type, c, r]) => TOWERS.some((t) => t.id === type) && c >= 0 && c < TD_COLS && r >= 0 && r < TD_ROWS)
        .map(([type, c, r, level, invested, savedHp]) => {
          const lv = Math.min(4, Math.max(0, Number(level) || 0));
          const maxHp = getTowerMaxHp({ type, level: lv });
          const hp = typeof savedHp === "number" ? Math.min(maxHp, Math.max(0, savedHp)) : maxHp;
          return {
            id: state.nextId++,
            type,
            c,
            r,
            x: c * TILE_SIZE + TILE_SIZE / 2,
            y: r * TILE_SIZE + TILE_SIZE / 2,
            level: lv,
            invested: Number(invested) || 50,
            maxHp,
            hp,
            broken: hp <= 0,
            hitFlash: 0,
            cooldown: 0,
            angle: 0,
            recoil: 0,
            jamTimer: 0,
            levelUpAnim: 0,
          };
        });
    }
    shell.dataset.screen = "game";
    titleScreen.hidden = true;
    gameScreen.hidden = false;
    fitBattlefieldCanvas();
    titleBack.hidden = false;
    $("#debug-menu").hidden = !debugSession;
    $("#difficulty-badge").hidden = !state.hard;
    $("#stage-number").textContent = String(stageIndex + 1).padStart(2, "0");
    $("#stage-title").textContent = state.stage.name;
    $("#wave-hint").textContent = formatWavePreview(state.waveIndex + 1) || state.stage.hint;
    $("#speed-toggle").textContent = "1x";
    $("#speed-toggle").setAttribute("aria-pressed", "false");
    $("#pause-toggle").textContent = "一時停止";
    $("#pause-toggle").setAttribute("aria-pressed", "false");

    renderTerrainLegend();
    renderCommanderHud();
    renderTowerPalette();
    renderInspector();
    syncHud();
    syncMusicState();
    if (checkpoint) {
      const nextW = Math.min(state.stage.waves.length, state.waveIndex + 2);
      showToast(`💾 セーブから再開！Wave ${nextW} の準備状態からスタートします`, 3.4);
    } else {
      const bonusMsg = state.rankBonus.bonus > 0
        ? `（前ステージ ${state.rankBonus.rank}ランクボーナス +${state.rankBonus.bonus}部費！）`
        : "";
      const diffTag = state.hard ? "【HARD 🔥】" : "";
      showToast(`${diffTag}${state.stage.name}${bonusMsg} — 配置して「Wave 1 開始」を押そう！`, 3.4);
    }
    window.GameReactions?.clear();
    window.GameReactions?.show({
      container: canvas.parentElement,
      speakerId: `hero-${state.commander.id}`,
      situation: "start",
      mood: "calm",
      slot: "player",
    });
    if (!debugSession) {
      window.MinigameAnalytics?.trackStage("stage_start", "defense", stageIndex + 1, {
        difficulty: state.hard ? "hard" : "normal",
      });
      window.MinigameStats?.recordPlay("defense");
    }
  }

  function showTitle() {
    window.GameReactions?.clear();
    if (isLandscapeActive()) setLandscapeMode(false);
    if (document.documentElement.dataset.immersive === "true") setFullscreenMode(false);
    if (state && !state.ended && !debugSession && (state.towers.length > 0 || state.waveIndex >= 0)) {
      saveCheckpoint(true);
    }
    state = null;
    shell.dataset.screen = "title";
    titleScreen.hidden = false;
    gameScreen.hidden = true;
    titleBack.hidden = true;
    syncMusicState();
    renderTitle();
  }

  function renderTitle() {
    const cmd = getCommander();
    const hard = isHardMode();
    $("#diff-normal").classList.toggle("active", !hard);
    $("#diff-hard").classList.toggle("active", hard);
    $("#difficulty-note").textContent = hard
      ? "🔥 HARD：敵HP約1.4倍・速度UP・装甲＆装備攻撃強化・修理費通常・拠点HP-2・スコア1.5倍！"
      : "NORMAL：初期部費200ベース＆装備修理費が半額！配置バランスと修理で高ランクを目指そう！";

    $("#title-commander-img").src = cmd.portrait;
    $("#title-commander-name").textContent = `${cmd.name}（${cmd.role}）`;
    $("#title-commander-passive").textContent = `${cmd.passiveDesc} / 必殺：${cmd.skillName}`;
    $("#choose-player").textContent = `👤 NAME：${save.playerName}`;

    const cp = !debugSession ? loadCheckpoint() : null;
    const resumeBtn = $("#resume-game");
    if (cp) {
      const nextWaveNum = Math.min(STAGES[cp.stageIndex].waves.length, cp.waveIndex + 2);
      resumeBtn.hidden = false;
      resumeBtn.textContent = `▶ つづきから（ST0${cp.stageIndex + 1} ${cp.hard ? "HARD " : ""}W${nextWaveNum}）`;
    } else {
      resumeBtn.hidden = true;
    }

    const list = $("#title-stage-list");
    list.replaceChildren();
    const unlocked = effectiveUnlocked();
    const bestMap = hard ? save.bestHard : save.best;
    const rankMap = hard ? save.ranksHard : save.ranks;
    STAGES.forEach((stage, i) => {
      const locked = i > unlocked;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-card";
      btn.disabled = locked;
      const best = bestMap[i];
      const rank = rankMap[i];
      const rankPill = rank
        ? `<span class="stage-rank-pill" style="color:${RANK_REWARDS[rank].color}">${rank}</span>`
        : "";
      const modeTag = hard ? " 🔥HARD" : "";
      const badge = locked
        ? "🔒 未解放"
        : `${rankPill}${stage.waves.length} Waves${modeTag}${debugSession ? " [DEBUG]" : ""}`;
      const rb = getRankBonusForStage(i);
      const bonusTag = i > 0 && !locked && rb.bonus > 0 ? ` ・ 開始ボーナス +${rb.bonus}` : "";
      btn.innerHTML = `
        <div class="stage-card-head">
          <span class="stage-card-num">STAGE 0${i + 1}</span>
          <span class="stage-card-badge">${badge}</span>
        </div>
        <strong>${stage.name}</strong>
        <small>${stage.subtitle}</small>
        <div class="stage-card-best">${best ? `ベストスコア：${best.toLocaleString()} pt` : "未クリア"}${bonusTag}</div>
      `;
      btn.onclick = () => startStage(i);
      list.append(btn);
    });
  }

  function renderCommanderHud() {
    if (!state) return;
    const cmd = state.commander;
    $("#hud-commander-img").src = cmd.portrait;
    $("#hud-commander-name").textContent = cmd.name;
    $("#hud-commander-role").textContent = cmd.role;
    $("#hud-commander-passive").textContent = cmd.passiveDesc;
    $("#skill-name").textContent = cmd.skillName;
    $("#skill-desc").textContent = cmd.skillDesc;
    $("#base-owner-label").textContent = `${cmd.name}の城`;
    $("#base-castle-img").src = getCastleIcon(cmd, state.lives / state.maxLives);
  }

  function renderTowerPalette() {
    const wrap = $("#tower-palette");
    wrap.replaceChildren();
    TOWERS.forEach((t) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tower-card";
      btn.dataset.towerId = t.id;
      btn.innerHTML = `
        <img src="${getTowerIcon(t.id, 0)}" alt="">
        <div class="tower-card-info">
          <div class="tower-card-top">
            <strong>${t.name}</strong>
            <span class="tower-cost">${t.cost}</span>
          </div>
          <small data-sub>[${t.key}] ${t.short}</small>
        </div>
      `;
      btn.onclick = () => {
        if (!state || state.ended) return;
        state.selectedTower = null;
        state.selectedBuildType = state.selectedBuildType === t.id ? null : t.id;
        syncPaletteSelection();
        renderInspector();
      };
      wrap.append(btn);
    });
    syncPaletteSelection();
  }

  function syncPaletteSelection() {
    if (!state) return;
    document.querySelectorAll(".tower-card").forEach((el) => {
      const def = TOWERS.find((t) => t.id === el.dataset.towerId);
      const affordable = state.gold >= def.cost;
      el.classList.toggle("selected", state.selectedBuildType === def.id);
      el.classList.toggle("can-afford", affordable);
      el.classList.toggle("cant-afford", !affordable);
      const sub = el.querySelector("[data-sub]");
      if (sub) {
        sub.textContent = affordable ? `[${def.key}] ${def.short}` : `あと ${Math.ceil(def.cost - state.gold)} 部費`;
      }
    });
  }

  function getTowerMaxHp(tower) {
    const def = TOWERS.find((t) => t.id === tower.type);
    const base = def?.baseHp || 120;
    return Math.round(base * (1 + (tower.level || 0) * 0.35));
  }

  function getRepairCost(tower) {
    if (!tower || !tower.maxHp || tower.hp >= tower.maxHp) return 0;
    const def = TOWERS.find((t) => t.id === tower.type);
    const missing = Math.min(1, Math.max(0, 1 - tower.hp / tower.maxHp));
    const raw = Math.max(8, Math.round((def?.cost || 60) * 0.42 * missing) + (tower.broken ? 12 : 0));
    const modeMul = state?.hard ? 1 : 0.5;
    const disc = state?.commander?.bonuses?.upgradeDiscount || 0;
    return Math.max(3, Math.round(raw * modeMul * (1 - disc)));
  }

  function repairTower(tower, free = false) {
    if (!state || !tower || tower.hp >= tower.maxHp) return false;
    const cost = free ? 0 : getRepairCost(tower);
    if (!free && state.gold < cost) return false;
    if (!free) state.gold -= cost;
    const wasBroken = tower.broken;
    tower.hp = tower.maxHp;
    tower.broken = false;
    tower.jamTimer = 0;
    tower.levelUpAnim = 0.55;
    SFX.repair();
    addEffect("ring", tower.x, tower.y, 26, "#67e0a3", 0.38);
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      state.effects.push({
        kind: "star",
        x: tower.x,
        y: tower.y - 2,
        vx: Math.cos(a) * 32,
        vy: Math.sin(a) * 32 - 12,
        r: 2.8,
        color: i % 2 ? "#a8f7d0" : "#ffffff",
        dur: 0.42,
        maxDur: 0.42,
      });
    }
    addFloat(tower.x, tower.y - 12, wasBroken ? "🔧 復旧完了!" : "🔧 修理完了!", "#8ef5c4", 8.5);
    window.GameReactions?.show({
      container: canvas.parentElement,
      speakerId: `hero-${state.commander.id}`,
      situation: "repair",
      mood: "repair",
      slot: "player",
    });
    return true;
  }

  function repairAllTowers() {
    if (!state || state.ended) return;
    const damaged = state.towers
      .filter((t) => t.hp < t.maxHp)
      .sort((a, b) => (b.broken - a.broken) || (a.hp / a.maxHp - b.hp / b.maxHp));
    if (!damaged.length) return;
    let fixed = 0;
    for (const t of damaged) {
      const cost = getRepairCost(t);
      if (state.gold >= cost) {
        repairTower(t, false);
        fixed++;
      }
    }
    if (fixed > 0) {
      saveCheckpoint(true);
      showToast(`🔧 ${fixed}基の装備を修理しました！`, 2.0);
      renderInspector();
      syncHud();
    } else {
      const cheapest = Math.min(...damaged.map((t) => getRepairCost(t)));
      showToast(`部費が足りません（最低修理費：${cheapest}）`, 1.8);
    }
  }

  function damageTower(tower, rawDmg, source = null) {
    if (!state || !tower || tower.broken) return;
    const dmg = Math.max(1, Math.round(rawDmg * (state.hard ? 1.2 : 1)));
    tower.hp = Math.max(0, tower.hp - dmg);
    tower.hitFlash = 0.22;
    const direction = source
      ? Math.atan2(tower.y - source.y, tower.x - source.x)
      : Math.random() * Math.PI * 2;
    const fragments = Array.from({ length: tower.hp === 0 ? 9 : 5 }, (_, index) => {
      const angle = direction + (Math.random() - .5) * 2;
      const speed = 30 + Math.random() * 44;
      return {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        lift: 20 + Math.random() * 35,
        color: index % 3 ? "#ffb675" : "#fff1cf",
      };
    });
    addEffect("impactFragments", tower.x, tower.y, 0, "#ffb675", .34, fragments);
    addFloat(tower.x + (Math.random() - 0.5) * 6, tower.y - 12, `-${dmg}`, "#ff8ca3", 7.8);
    if (tower.hp <= 0) {
      tower.hp = 0;
      tower.broken = true;
      tower.jamTimer = 0;
      SFX.towerBreak(tower.x);
      state.shakeTimer = Math.max(state.shakeTimer, 0.16);
      state.shakeAmp = Math.max(state.shakeAmp, 2.2);
      addEffect("boom", tower.x, tower.y, 22, "#ff6b6b", 0.36);
      const def = TOWERS.find((t) => t.id === tower.type);
      addFloat(tower.x, tower.y - 16, "💥 大破！", "#ff6b85", 9.5);
      showToast(`⚠️ ${def?.name || "装備"}が大破！タップまたは「修理」で復旧しよう`, 2.8);
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: `hero-${state.commander.id}`,
        situation: "pinch",
        mood: "pinch",
        slot: "player",
      });
      if (state.selectedTower === tower) renderInspector();
    } else {
      SFX.towerHit(tower.x);
    }
  }

  function getTowerStats(tower) {
    const def = TOWER_BY_ID[tower.type];
    const lv = def.levels[tower.level];
    const cmd = state.commander.bonuses;
    const terrainKey = state.terrainMap[tower.r]?.[tower.c];
    const terrain = terrainKey ? TERRAIN_INFO[terrainKey] : null;

    let buffDmg = 1;
    let buffRate = 1;
    let buffed = false;
    if (tower.type !== "speaker") {
      const sDef = TOWER_BY_ID.speaker;
      for (const other of state.towers) {
        if (other.type !== "speaker" || other.broken) continue;
        const sLv = sDef.levels[other.level];
        const sTerrain = state.terrainMap[other.r]?.[other.c];
        const sRangeMul = cmd.rangeMul * (TERRAIN_INFO[sTerrain]?.rangeMul || 1);
        const sRange = sLv.range * sRangeMul;
        const dist = Math.hypot(other.x - tower.x, other.y - tower.y);
        if (dist <= sRange) {
          buffDmg = Math.max(buffDmg, sLv.buffDmg);
          buffRate = Math.max(buffRate, sLv.buffRate);
          buffed = true;
        }
      }
    }

    const isAoeOrTrap = tower.type === "cannon" || tower.type === "spray" || tower.type === "barricade";
    const terrainDmg = terrain?.dmgMul || 1;
    const terrainRate = terrain?.rateMul || 1;
    const terrainRange = terrain?.rangeMul || 1;

    const dmgMul = cmd.dmgMul * (isAoeOrTrap ? cmd.aoeMul : 1) * buffDmg * terrainDmg * (state.globalDmgBuffTimer > 0 ? 1.35 : 1);
    const rateMul = cmd.rateMul * buffRate * terrainRate * (state.globalRateBuffTimer > 0 ? state.globalRateMul : 1);

    return {
      dmg: Math.round(lv.dmg * dmgMul),
      range: Math.round(lv.range * cmd.rangeMul * terrainRange),
      rate: +(lv.rate * rateMul).toFixed(2),
      crit: lv.crit || 0,
      slow: lv.slow || 0,
      slowDur: (lv.slowDur || 0) * cmd.slowDurMul,
      maxTargets: lv.maxTargets || 0,
      chains: lv.chains || 0,
      splash: lv.splash || 0,
      income: lv.income || 0,
      buffDmg: lv.buffDmg || 1,
      buffRate: lv.buffRate || 1,
      pierceArmor: !!def.pierceArmor,
      upgradeCost: lv.upgradeCost ? Math.round(lv.upgradeCost * (1 - cmd.upgradeDiscount)) : 0,
      buffed,
      terrainName: terrain?.kind === "build" ? terrain.name : null,
    };
  }

  function renderInspector() {
    const panel = $("#inspector-panel");
    const title = $("#inspector-title");
    const body = $("#inspector-body");
    const clearBtn = $("#clear-selection");
    if (!state) return;
    panel.classList.toggle("has-tower", !!state.selectedTower);

    if (state.selectedTower) {
      const tower = state.selectedTower;
      const def = TOWERS.find((t) => t.id === tower.type);
      const stats = getTowerStats(tower);
      const nextLv = def.levels[tower.level + 1] || null;
      const isMax = !nextLv;
      const tierTitle = LEVEL_TITLES[tower.level] || "";
      const nextTierTitle = nextLv ? (LEVEL_TITLES[tower.level + 1] || "") : "";
      const sellValue = Math.round(tower.invested * 0.7);
      const repairCost = getRepairCost(tower);
      const needsRepair = tower.hp < tower.maxHp;
      const canRepair = needsRepair && state.gold >= repairCost;
      const canUp = !isMax && !tower.broken && state.gold >= stats.upgradeCost;
      const hpRatio = Math.max(0, Math.min(1, tower.hp / Math.max(1, tower.maxHp)));
      const hpBarClass = hpRatio <= 0.3 ? "danger" : hpRatio <= 0.65 ? "warn" : "";
      title.textContent = `${def.name} Lv.${tower.level + 1}`;
      clearBtn.hidden = false;

      const tags = [];
      if (stats.terrainName) tags.push(`地形：${stats.terrainName}`);
      if (stats.buffed) tags.push("アンプ強化中");
      if (stats.pierceArmor) tags.push("装甲貫通");
      if (stats.maxTargets) tags.push(`同時${stats.maxTargets}体`);

      const terr = state.terrainMap[tower.r]?.[tower.c];
      const terrRangeMul = TERRAIN_INFO[terr]?.rangeMul || 1;
      const dmgDelta = nextLv && def.levels[tower.level].dmg
        ? `<span class="delta">+${Math.max(1, Math.round((nextLv.dmg - def.levels[tower.level].dmg) * (stats.dmg / def.levels[tower.level].dmg)))}</span>`
        : "";
      const rangeDelta = nextLv
        ? `<span class="delta">+${Math.round((nextLv.range - def.levels[tower.level].range) * state.commander.bonuses.rangeMul * terrRangeMul)}</span>`
        : "";

      const extraStat = tower.type === "speaker"
        ? `<div class="inspector-stat">周囲強化<b>火力×${stats.buffDmg} / 速度×${stats.buffRate}</b></div><div class="inspector-stat">部費生成<b>+${stats.income}${nextLv ? `<span class="delta">→+${nextLv.income}</span>` : ""}</b></div>`
        : `<div class="inspector-stat">攻撃力<b>${stats.dmg}${dmgDelta}</b></div><div class="inspector-stat">射程 / 連射<b>${stats.range}${rangeDelta} / ${stats.rate}/s</b></div>`;

      const hpStat = `
        <div class="inspector-stat" style="grid-column:1 / -1">
          耐久HP${tower.broken ? `<span class="broken-pill">大破・停止中</span>` : ""}
          <b id="insp-hp-text">${Math.ceil(tower.hp)} / ${tower.maxHp}</b>
          <div class="hp-inline-track"><div class="hp-inline-fill ${hpBarClass}" id="insp-hp-fill" style="width:${hpRatio * 100}%"></div></div>
        </div>
      `;

      const upBtnClass = isMax ? "button" : canUp ? "button can-upgrade" : "button cant-upgrade";
      const upBtnLabel = tower.broken
        ? "まず修理して復旧しよう"
        : isMax
          ? "★ MAX覚醒済み"
          : canUp
            ? `⬆ Lv.${tower.level + 2}「${nextTierTitle}」へ強化 (${stats.upgradeCost})`
            : `部費不足 Lv.${tower.level + 2} (あと${Math.ceil(stats.upgradeCost - state.gold)})`;

      const repairBtnHtml = needsRepair
        ? `<button type="button" class="${canRepair ? (tower.broken ? "button can-repair urgent" : "button can-repair") : "button cant-repair"}" id="btn-repair" ${!canRepair ? "disabled" : ""}>${tower.broken ? `🔧 復旧修理 (${repairCost})` : `🔧 耐久回復 (${repairCost})`}</button>`
        : "";

      body.innerHTML = `
        <div class="inspector-evo ${isMax ? "max-tier" : ""}">
          <img src="${getTowerIcon(tower.type, tower.level)}" alt="">
          <div class="evo-meta">
            <span class="evo-tier ${isMax ? "max" : ""}">Lv.${tower.level + 1} ${tierTitle}</span>
            <span class="evo-next">${tower.broken ? "大破中！修理すると再稼働します" : isMax ? "最終覚醒形態に到達！" : `次段階：Lv.${tower.level + 2} ${nextTierTitle}`}</span>
          </div>
        </div>
        <p class="muted">${def.desc}${tags.length ? `（${tags.join("・")}）` : ""}</p>
        <div class="inspector-stats">${hpStat}${extraStat}</div>
        <div class="inspector-actions">
          ${repairBtnHtml}
          <button type="button" class="${upBtnClass}" id="btn-upgrade" ${!canUp ? "disabled" : ""}>${upBtnLabel}</button>
          <button type="button" class="button danger" id="btn-sell">撤去 (+${sellValue})</button>
        </div>
      `;

      const repBtn = $("#btn-repair");
      if (repBtn) {
        repBtn.onclick = () => {
          if (repairTower(tower, false)) {
            saveCheckpoint(true);
            renderInspector();
            syncHud();
          }
        };
      }

      const upBtn = $("#btn-upgrade");
      if (upBtn && stats.upgradeCost) {
        upBtn.onclick = () => {
          if (tower.broken || state.gold < stats.upgradeCost || tower.level >= def.levels.length - 1) return;
          state.gold -= stats.upgradeCost;
          tower.invested += stats.upgradeCost;
          tower.level++;
          tower.maxHp = getTowerMaxHp(tower);
          tower.hp = tower.maxHp;
          tower.broken = false;
          tower.levelUpAnim = 1.0;
          const isNowMax = tower.level >= def.levels.length - 1;
          SFX.upgrade(tower.level);
          triggerLevelUpFX(tower, isNowMax);
          saveCheckpoint(true);
          renderInspector();
          syncHud();
        };
      }
      $("#btn-sell").onclick = () => {
        tower.sold = true;
        state.gold += sellValue;
        state.soldCount = (state.soldCount || 0) + 1;
        state.towers = state.towers.filter((t) => t.id !== tower.id);
        state.selectedTower = null;
        SFX.sell();
        addFloat(tower.x, tower.y - 6, `+${sellValue}`, "#ffd16b");
        saveCheckpoint(true);
        renderInspector();
        syncHud();
      };
      return;
    }

    if (state.selectedBuildType) {
      const def = TOWERS.find((t) => t.id === state.selectedBuildType);
      const lv0 = def.levels[0];
      title.textContent = `設置モード：${def.name}`;
      clearBtn.hidden = false;
      const where = def.placement === "path" ? "敵の通路マス" : "床・地形マス";
      body.innerHTML = `
        <p class="muted">${def.desc}</p>
        <div class="inspector-stats">
          <div class="inspector-stat">必要部費<b>${def.cost}</b></div>
          <div class="inspector-stat">設置場所<b>${where}</b></div>
          <div class="inspector-stat">初期火力 / 射程<b>${lv0.dmg || "支援"} / ${Math.round(lv0.range * state.commander.bonuses.rangeMul)}</b></div>
          <div class="inspector-stat">特徴<b>${def.short}</b></div>
        </div>
      `;
      return;
    }

    title.textContent = "施設の詳細";
    clearBtn.hidden = true;
    body.innerHTML = `<p class="muted">上のリストから設備を選んでマップに設置するか、設置済みの施設をタップすると強化・撤去できます。</p>`;
  }

  function pulseBaseHit() {
    const el = $("#base-meter");
    el.classList.remove("hit");
    void el.offsetWidth;
    el.classList.add("hit");
  }

  function syncWalletBar() {
    if (!state) return;
    const goldNow = Math.floor(state.gold);
    const diff = goldNow - state.lastGoldNotified;
    if (diff !== 0) {
      state.lastGoldNotified = goldNow;
      const deltaEl = $("#wallet-delta");
      deltaEl.textContent = diff > 0 ? `+${diff}` : `${diff}`;
      deltaEl.classList.toggle("spend", diff < 0);
      deltaEl.hidden = false;
      deltaEl.style.animation = "none";
      void deltaEl.offsetWidth;
      deltaEl.style.animation = "";

      const amtEl = $("#stat-gold");
      amtEl.classList.add("bump");
      setTimeout(() => amtEl.classList.remove("bump"), 140);

      if (diff > 0) {
        const w = $("#gold-wallet");
        w.classList.add("gain-flash");
        setTimeout(() => w.classList.remove("gain-flash"), 240);
      }
    }

    // Target cost for progress bar (selected tower upgrade > selected build > cheapest build)
    let targetName = "";
    let targetCost = 100;
    if (state.selectedTower) {
      if (state.selectedTower.broken) {
        targetName = "復旧修理";
        targetCost = getRepairCost(state.selectedTower);
      } else {
        const st = getTowerStats(state.selectedTower);
        if (st.upgradeCost > 0) {
          targetName = `Lv.${state.selectedTower.level + 2}強化`;
          targetCost = st.upgradeCost;
        } else {
          targetName = "MAX覚醒済み";
          targetCost = Math.max(1, goldNow);
        }
      }
    } else if (state.selectedBuildType) {
      const def = TOWERS.find((t) => t.id === state.selectedBuildType);
      targetName = def.name;
      targetCost = def.cost;
    } else {
      targetName = "チョーク砲台";
      targetCost = TOWERS[0].cost;
    }

    const pct = Math.min(100, Math.max(0, (state.gold / Math.max(1, targetCost)) * 100));
    $("#wallet-fill").style.width = `${pct}%`;
    const ready = state.gold >= targetCost;
    const tEl = $("#wallet-target");
    tEl.classList.toggle("ok", ready);
    $("#gold-wallet").classList.toggle("ready-glow", ready);
    tEl.textContent = ready
      ? `${targetName} (${targetCost}) 購入OK ✨`
      : `${targetName} まであと ${Math.ceil(targetCost - state.gold)}`;
  }

  function syncHud() {
    if (!state) return;
    $("#stat-gold").textContent = Math.floor(state.displayGold);
    $("#stat-lives").textContent = `${state.lives} / ${state.maxLives}`;
    const hpRatio = state.lives / state.maxLives;
    $("#base-hp-fill").style.width = `${Math.max(0, hpRatio * 100)}%`;
    const baseMeter = $("#base-meter");
    baseMeter.classList.toggle("danger", hpRatio <= 0.35);
    baseMeter.classList.toggle("warn", hpRatio > 0.35 && hpRatio <= 0.65);
    const castleUrl = getCastleIcon(state.commander, hpRatio);
    const castleImg = $("#base-castle-img");
    if (castleImg && castleImg.dataset.iconSrc !== castleUrl) {
      castleImg.dataset.iconSrc = castleUrl;
      castleImg.src = castleUrl;
    }

    $("#stat-wave").textContent = `${Math.max(0, state.waveIndex + 1)} / ${state.stage.waves.length}`;
    $("#stat-kills").textContent = state.kills;
    syncWalletBar();

    const waveBtn = $("#next-wave");
    const totalWaves = state.stage.waves.length;
    if (state.ended) {
      waveBtn.disabled = true;
      waveBtn.textContent = "終了";
    } else if (state.waveIndex === -1) {
      waveBtn.disabled = false;
      waveBtn.textContent = "Wave 1 開始 ▶";
    } else if (state.waveIndex + 1 >= totalWaves) {
      waveBtn.disabled = true;
      waveBtn.textContent = "最終Wave 防衛中";
    } else if (state.spawnQueue.length === 0) {
      waveBtn.disabled = false;
      const sec = Math.ceil(state.waveCountdown);
      waveBtn.textContent = `Wave ${state.waveIndex + 2} を早呼び (+15部費 / ${sec}s)`;
    } else {
      waveBtn.disabled = true;
      waveBtn.textContent = `Wave ${state.waveIndex + 1} 進行中...`;
    }

    const skillBtn = $("#commander-skill");
    const ready = state.skillCooldownLeft <= 0 && !state.ended;
    skillBtn.disabled = !ready;
    skillBtn.classList.toggle("ready", ready);
    $("#skill-cd").textContent = ready ? "READY [Space]" : `${Math.ceil(state.skillCooldownLeft)}s`;

    const boss = state.enemies.find((e) => e.boss);
    const bossWrap = $("#boss-bar-wrap");
    if (boss) {
      bossWrap.hidden = false;
      $("#boss-name").textContent = `BOSS: ${boss.name}`;
      $("#boss-fill").style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
    } else {
      bossWrap.hidden = true;
    }

    syncMusicState();
    syncPaletteSelection();

    const repairAllBtn = $("#repair-all-btn");
    if (repairAllBtn) {
      const damaged = state.towers.filter((t) => t.hp < t.maxHp);
      if (damaged.length && !state.ended) {
        const brokenCount = damaged.filter((t) => t.broken).length;
        const totalCost = damaged.reduce((sum, t) => sum + getRepairCost(t), 0);
        const minCost = Math.min(...damaged.map((t) => getRepairCost(t)));
        const canAny = state.gold >= minCost;
        repairAllBtn.hidden = false;
        repairAllBtn.disabled = !canAny;
        repairAllBtn.className = "button repair-all-btn " + (canAny ? (brokenCount > 0 ? "can-repair urgent" : "can-repair") : "cant-repair");
        repairAllBtn.textContent = brokenCount > 0
          ? `🔧 大破${brokenCount}基を含む${damaged.length}基を修理 (${totalCost}部費)`
          : `🔧 損傷した装備${damaged.length}基を一括修理 (${totalCost}部費)`;
      } else {
        repairAllBtn.hidden = true;
      }
    }

    if (state.selectedTower) {
      const tower = state.selectedTower;
      const hpText = $("#insp-hp-text");
      const hpFill = $("#insp-hp-fill");
      if (hpText && hpFill) {
        const hpRatio = Math.max(0, Math.min(1, tower.hp / Math.max(1, tower.maxHp)));
        hpText.textContent = `${Math.ceil(tower.hp)} / ${tower.maxHp}`;
        hpFill.style.width = `${hpRatio * 100}%`;
        hpFill.className = "hp-inline-fill" + (hpRatio <= 0.3 ? " danger" : hpRatio <= 0.65 ? " warn" : "");
      }
      const needsRepair = tower.hp < tower.maxHp;
      const repBtn = $("#btn-repair");
      if (needsRepair && !repBtn) {
        renderInspector();
        return;
      }
      if (repBtn) {
        const rCost = getRepairCost(tower);
        const canRep = needsRepair && state.gold >= rCost;
        repBtn.disabled = !canRep;
        repBtn.className = canRep ? (tower.broken ? "button can-repair urgent" : "button can-repair") : "button cant-repair";
        repBtn.textContent = tower.broken ? `🔧 復旧修理 (${rCost})` : `🔧 耐久回復 (${rCost})`;
      }
      const upBtn = $("#btn-upgrade");
      if (upBtn) {
        const stats = getTowerStats(tower);
        const def = TOWERS.find((t) => t.id === tower.type);
        const nextLv = def.levels[tower.level + 1];
        const canUp = !!nextLv && !tower.broken && state.gold >= stats.upgradeCost;
        upBtn.disabled = !canUp;
        if (tower.broken) {
          upBtn.className = "button cant-upgrade";
          upBtn.textContent = "まず修理して復旧しよう";
        } else if (nextLv) {
          const nextTitle = LEVEL_TITLES[tower.level + 1] || "";
          upBtn.className = canUp ? "button can-upgrade" : "button cant-upgrade";
          upBtn.textContent = canUp
            ? `⬆ Lv.${tower.level + 2}「${nextTitle}」へ強化 (${stats.upgradeCost})`
            : `部費不足 Lv.${tower.level + 2} (あと${Math.ceil(stats.upgradeCost - state.gold)})`;
        }
      }
    }
  }

  function triggerLevelUpFX(tower, isMax) {
    const color = isMax ? "#ffd16b" : tower.level >= 3 ? "#c0adf3" : "#86d6b2";
    // Light pillar beam + double shockwave rings
    addEffect("beam", tower.x, tower.y, isMax ? 22 : 14, color, isMax ? 0.55 : 0.38);
    addEffect("ring", tower.x, tower.y, isMax ? 46 : 32, color, 0.42);
    addEffect("ring", tower.x, tower.y, isMax ? 30 : 20, "#ffffff", 0.3);
    // Burst of spinning star particles
    const starCount = isMax ? 16 : 9;
    const starColors = isMax ? ["#ffd16b", "#fff3b0", "#ff9b85", "#86d6b2"] : [color, "#ffd16b", "#ffffff"];
    for (let i = 0; i < starCount; i++) {
      const ang = (Math.PI * 2 * i) / starCount + (Math.random() - 0.5) * 0.25;
      const spd = (isMax ? 58 : 42) + Math.random() * 28;
      state.effects.push({
        kind: "star",
        x: tower.x,
        y: tower.y - 2,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        r: (isMax ? 4.4 : 3.2) + Math.random() * 1.4,
        color: starColors[i % starColors.length],
        dur: isMax ? 0.65 : 0.48,
        maxDur: isMax ? 0.65 : 0.48,
      });
    }
    // Subtle screen shake + golden flash
    state.shakeTimer = isMax ? 0.28 : 0.14;
    state.shakeAmp = isMax ? 3.5 : 1.6;
    state.skillFlashTimer = Math.max(state.skillFlashTimer, isMax ? 0.34 : 0.18);
    state.skillFlashColor = isMax ? "#ffd16b" : color;
    // Floating LV.UP banner
    const title = LEVEL_TITLES[tower.level] || "";
    addFloat(
      tower.x,
      tower.y - 14,
      isMax ? `👑 LV.5 ★覚醒!` : `★ LV.${tower.level + 1} ${title}!`,
      isMax ? "#ffe88a" : "#ffffff",
      isMax ? 11 : 9.5
    );
    if (tower.level >= 1) {
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: `hero-${state.commander.id}`,
        situation: isMax ? "awaken" : "upgrade",
        mood: isMax ? "awaken" : "hyped",
        slot: "player",
        priority: isMax,
      });
    }
  }

  function formatWavePreview(nextIdx) {
    if (!state || nextIdx < 0 || nextIdx >= state.stage.waves.length) return "";
    const w = state.stage.waves[nextIdx];
    let flying = 0;
    let armored = 0;
    let towerAtk = 0;
    let bossName = "";
    for (const grp of w.groups) {
      const def = ENEMIES[grp.type];
      if (!def) continue;
      if (def.flying) flying += grp.count;
      if ((def.armor || 0) >= 0.25) armored += grp.count;
      if ((def.towerAtk || 0) > 0) towerAtk += grp.count;
      if (def.boss) bossName = def.name;
    }
    const tags = [];
    if (bossName) tags.push(`BOSS:${bossName}`);
    if (flying) tags.push(`飛行×${flying}`);
    if (armored) tags.push(`重装甲×${armored}`);
    if (towerAtk) tags.push(`装備攻撃×${towerAtk}`);
    const traitTxt = tags.length ? `【${tags.join(" / ")}】` : "";
    return `次WAVE ${nextIdx + 1}: ${w.label} ${traitTxt} — ${state.stage.hint}`;
  }

  function startNextWave(earlyBonus = false) {
    if (!state || state.ended) return;
    if (state.waveIndex + 1 >= state.stage.waves.length) return;
    if (earlyBonus && state.waveIndex >= 0 && state.spawnQueue.length === 0) {
      state.earlyWaveCalls = (state.earlyWaveCalls || 0) + 1;
      state.gold += 15;
      addFloat(MAP_WIDTH / 2, 34, "早呼びボーナス +15部費", "#ffd16b");
    }
    state.waveIndex++;
    state.waveActive = true;
    state.waveElapsed = 0;
    state.waveCountdown = 0;

    const wave = state.stage.waves[state.waveIndex];
    const queue = [];
    for (const grp of wave.groups) {
      const baseDelay = grp.delay || 0;
      for (let i = 0; i < grp.count; i++) {
        queue.push({
          time: baseDelay + i * grp.interval,
          type: grp.type,
          pathIndex: grp.path ?? (i % state.stage.paths.length),
        });
      }
    }
    queue.sort((a, b) => a.time - b.time);
    state.spawnQueue = queue;

    SFX.wave();
    saveCheckpoint(true);
    showToast(`WAVE ${state.waveIndex + 1} / ${state.stage.waves.length} — ${wave.label}`, 2.8);
    $("#wave-hint").textContent = `WAVE ${state.waveIndex + 1}: ${wave.label} — ${state.stage.hint}`;
    syncHud();
  }

  function spawnEnemy(type, pathIndex, customPos = null, customWp = 1) {
    const def = ENEMIES[type];
    const path = state.pathsPx[pathIndex % state.pathsPx.length];
    const stageMul = state.stage.difficultyMul || 1;
    const hardHpMul = state.hard ? (def.boss ? 1.45 : 1.38) : 1;
    const hardSpeedMul = state.hard ? 1.12 : 1;
    const w = Math.max(0, state.waveIndex);
    const waveScale = 1 + w * 0.12 + Math.max(0, w - 3) * 0.06;
    const hp = Math.round(def.hp * (def.boss ? (0.85 + stageMul * 0.18) : (stageMul * waveScale)) * hardHpMul);
    const armor = def.armor ? Math.min(0.55, def.armor + (state.hard ? 0.06 : 0)) : 0;
    const regen = def.regen ? def.regen * (state.hard ? 1.35 : 1) : 0;
    const start = customPos || path[0];
    if (def.boss) {
      SFX.bossAlert();
      state.shakeTimer = Math.max(state.shakeTimer, 0.36);
      state.shakeAmp = Math.max(state.shakeAmp, 3.8);
      state.skillFlashTimer = Math.max(state.skillFlashTimer, 0.32);
      state.skillFlashColor = "#ff5e7e";
      showToast(`⚠️ BOSS出現！${def.name} が迫ってくる！`, 3.2);
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: "cpu-boss",
        customName: def.name,
        situation: "appear",
        mood: "boss",
        slot: "enemy",
        priority: true,
        duration: 3800,
      });
      const runState = state;
      setTimeout(() => {
        if (state !== runState || state.ended) return;
        window.GameReactions?.show({
          container: canvas.parentElement,
          speakerId: `hero-${state.commander.id}`,
          situation: "boss",
          mood: "pinch",
          slot: "player",
        });
      }, 2200);
    }
    state.enemies.push({
      id: state.nextId++,
      type,
      family: def.family || "monster",
      name: def.name,
      boss: !!def.boss,
      flying: !!def.flying,
      coldResist: !!def.coldResist,
      armor,
      regen,
      dashInterval: def.dashInterval || 0,
      dashClock: def.dashInterval ? def.dashInterval * 0.6 : 0,
      dashBoostTimer: 0,
      breathInterval: def.breathInterval || 0,
      breathClock: def.breathInterval ? def.breathInterval * 0.7 : 0,
      towerAtk: def.towerAtk || 0,
      towerRange: def.towerRange || 0,
      towerInterval: def.towerInterval || 0,
      towerAtkKind: def.towerAtkKind || "smash",
      towerAtkClock: def.towerInterval ? def.towerInterval * 0.55 : 0,
      auraInterval: def.auraInterval || 0,
      auraClock: def.auraInterval ? def.auraInterval * 0.6 : 0,
      x: start.x,
      y: start.y,
      pathIndex: pathIndex % state.pathsPx.length,
      wp: customWp,
      hp,
      maxHp: hp,
      trailHp: hp,
      lastDmgPopAt: -1,
      dotAccum: 0,
      dotFxClock: 0,
      speed: def.speed * hardSpeedMul,
      reward: def.reward,
      damage: def.damage,
      radius: def.radius,
      color: def.color,
      splitInto: def.splitInto || null,
      splitCount: def.splitCount || 0,
      slowFactor: 1,
      slowTimer: 0,
      stunTimer: 0,
      dotTimer: 0,
      dotDps: 0,
      vulnTimer: 0,
      armorBrokenTimer: 0,
      antiRegenTimer: 0,
      hitFlash: 0,
      seed: Math.random() * 10,
      progress: 0,
    });
  }

  function triggerCommanderSkill() {
    if (!state || state.ended || state.skillCooldownLeft > 0) return;
    const cmd = state.commander;
    state.skillCooldownLeft = cmd.skillCooldown;
    state.skillFlashTimer = 0.55;
    state.skillFlashColor = cmd.skillColor || "#ffd16b";
    SFX.skill();
    showSkillCutin(cmd);
    window.GameReactions?.show({
      container: canvas.parentElement,
      speakerId: `hero-${cmd.id}`,
      situation: "skill",
      mood: "skill",
      slot: "player",
      priority: true,
    });

    if (cmd.id === 0) {
      // スミレ：超音速チャイム共鳴（音波3連発＋飛行含む全敵減速＋連射+35%）
      state.globalRateBuffTimer = 8;
      state.globalRateMul = 1.35;
      addEffect("ring", MAP_WIDTH / 2, MAP_HEIGHT / 2, 160, "#c0adf3", 0.55);
      addEffect("ring", MAP_WIDTH / 2, MAP_HEIGHT / 2, 240, "#ffd16b", 0.75);
      addEffect("ring", state.commanderPos.x, state.commanderPos.y, 120, "#c0adf3", 0.45);
      for (const e of state.enemies) {
        e.slowFactor = Math.min(e.slowFactor, 0.55);
        e.slowTimer = Math.max(e.slowTimer, 8);
      }
      showToast("スミレ「超音速チャイム共鳴」全敵減速＆全施設+35%加速！", 2.8);
    } else if (cmd.id === 1) {
      // ハル：全力スプリント補給（部費+110＆火力+35%＆連射+20%）
      state.gold += 110;
      state.globalDmgBuffTimer = 7;
      state.globalRateBuffTimer = Math.max(state.globalRateBuffTimer, 7);
      state.globalRateMul = Math.max(state.globalRateMul, 1.2);
      addFloat(state.commanderPos.x, state.commanderPos.y - 12, "+110部費！", "#ffd16b");
      for (const t of state.towers) {
        addEffect("ring", t.x, t.y, 26, "#ffd16b", 0.45);
      }
      showToast("ハル「全力スプリント補給」部費+110＆全施設ブースト！", 2.8);
    } else if (cmd.id === 2) {
      // ミオ：絶対防衛バリア＆聖光（拠点HP+4＆全装備50%修理復旧＆装甲無視ダメージ・悪魔/幽霊1.5倍）
      state.lives = Math.min(state.maxLives, state.lives + 4);
      addFloat(state.commanderPos.x, state.commanderPos.y - 12, "拠点HP +4", "#86d6b2");
      addEffect("ring", state.commanderPos.x, state.commanderPos.y, 48, "#59dace", 0.6);
      let repairedSelected = false;
      for (const t of state.towers) {
        if (t.hp < t.maxHp) {
          t.hp = Math.min(t.maxHp, t.hp + Math.round(t.maxHp * 0.5));
          t.broken = false;
          t.jamTimer = 0;
          if (t === state.selectedTower) repairedSelected = true;
          addEffect("ring", t.x, t.y, 24, "#86d6b2", 0.45);
          addFloat(t.x, t.y - 10, "🔧 修理+50%", "#8ef5c4", 8);
        }
      }
      if (repairedSelected) renderInspector();
      for (const e of [...state.enemies]) {
        const holyBonus = (e.family === "demon" || e.family === "undead") ? 1.5 : 1;
        addEffect("beam", e.x, e.y, 14, "#9ef7ec", 0.42);
        damageEnemy(e, (90 + state.waveIndex * 14) * holyBonus, "#59dace", { pierceArmor: true });
      }
      showToast("ミオ「絶対防衛バリア＆聖光」拠点＆全装備を修理＋悪魔・幽霊に特効！", 2.8);
    } else if (cmd.id === 3) {
      // ソウ：絶対静粛フリーズ（全敵停止＆継続ダメ＆悪魔再生封印）
      state.freezeOverlayTimer = 5.0;
      for (const e of state.enemies) {
        e.stunTimer = Math.max(e.stunTimer, e.boss ? 3.0 : 5.0);
        e.dotTimer = Math.max(e.dotTimer, 5.0);
        e.dotDps = Math.max(e.dotDps, 20 + state.waveIndex * 4);
        e.antiRegenTimer = Math.max(e.antiRegenTimer, 8.0);
        addEffect("ring", e.x, e.y, e.radius + 10, "#7ad7f0", 0.5);
      }
      showToast("ソウ「絶対静粛フリーズ」全敵凍結＆悪魔の再生を封印！", 2.8);
    } else if (cmd.id === 4) {
      // アカリ：レインボーペイントメテオ（装甲破壊＋被ダメ1.45倍＋大ダメージ）
      const palette = ["#ff7a90", "#ffd16b", "#86d6b2", "#7ad7f0", "#c0adf3"];
      for (let i = 0; i < 12; i++) {
        const rx = 40 + Math.random() * (MAP_WIDTH - 80);
        const ry = 30 + Math.random() * (MAP_HEIGHT - 60);
        addEffect("boom", rx, ry, 28, palette[i % palette.length], 0.45);
      }
      for (const e of [...state.enemies]) {
        e.vulnTimer = Math.max(e.vulnTimer, 10);
        e.armorBrokenTimer = Math.max(e.armorBrokenTimer, 10);
        addEffect("boom", e.x, e.y, 30, "#ff946c", 0.4);
        damageEnemy(e, 110 + state.waveIndex * 18, "#ff946c", { pierceArmor: true });
      }
      showToast("アカリ「レインボーペイントメテオ」装甲破壊＆被ダメ1.45倍！", 2.8);
    }
    syncHud();
  }

  function addEffect(kind, x, y, r, color, dur, extra = null) {
    state.effects.push({ kind, x, y, r, color, dur, maxDur: dur, extra });
  }

  function addFloat(x, y, text, color = "#ffffff", size = 8) {
    state.floats.push({ x, y, text, color, size, dur: 0.95, maxDur: 0.95 });
  }

  function getEnemyTerrain(enemy) {
    const c = Math.floor(enemy.x / TILE_SIZE);
    const r = Math.floor(enemy.y / TILE_SIZE);
    return state.terrainMap[r]?.[c] || null;
  }

  function applySlow(enemy, factor, duration) {
    const terr = getEnemyTerrain(enemy);
    const onWax = terr === "wax" && !enemy.flying;
    const effFactor = onWax ? Math.max(0.22, factor * 0.85) : factor;
    const effDur = onWax ? duration * 1.4 : duration;
    enemy.slowFactor = Math.min(enemy.slowFactor, effFactor);
    enemy.slowTimer = Math.max(enemy.slowTimer, effDur);
  }

  function damageEnemy(enemy, rawAmount, color = "#ffd16b", opts = {}) {
    if (enemy.hp <= 0) return;
    let mult = enemy.vulnTimer > 0 ? 1.45 : 1;
    if (!enemy.flying && getEnemyTerrain(enemy) === "acid") {
      mult *= 1.25;
    }
    const isCrit = !!(opts.crit && Math.random() < opts.crit);
    if (isCrit) mult *= 1.65;
    const armor = (opts.pierceArmor || enemy.armorBrokenTimer > 0) ? 0 : enemy.armor;
    const scaled = rawAmount * mult * (1 - armor);
    const dmg = opts.continuous ? scaled : Math.max(1, Math.round(scaled));
    enemy.hp -= dmg;
    if (!opts.continuous) enemy.hitFlash = 0.12;
    if (isCrit) {
      SFX.crit();
      addFloat(enemy.x, enemy.y - 12, `★${Math.round(dmg)}!`, "#ffe47a", 10);
      state.shakeTimer = Math.max(state.shakeTimer, 0.08);
      state.shakeAmp = Math.max(state.shakeAmp, 1.2);
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        state.effects.push({
          kind: "star",
          x: enemy.x,
          y: enemy.y,
          vx: Math.cos(a) * 32,
          vy: Math.sin(a) * 32 - 8,
          r: 2.6,
          color: "#ffe88a",
          dur: 0.3,
          maxDur: 0.3,
        });
      }
    } else if (!opts.continuous && dmg >= 6 && state.elapsed - (enemy.lastDmgPopAt || -1) > 0.22) {
      enemy.lastDmgPopAt = state.elapsed;
      let popText = `-${dmg}`;
      let popColor = "#fff2f2";
      if (opts.tag === "coldResist") {
        popText = `耐性 -${dmg}`;
        popColor = "#9dc4d8";
      } else if (opts.tag === "cold") {
        popText = `❄-${dmg}`;
        popColor = "#8ee7ff";
      } else if (opts.pierceArmor && enemy.armor >= 0.2) {
        popText = `⚡-${dmg}`;
        popColor = "#d9c2ff";
      } else if (armor >= 0.25) {
        popText = `🛡-${dmg}`;
        popColor = "#a8b8d0";
      }
      addFloat(enemy.x + (Math.random() - 0.5) * 8, enemy.y - 9, popText, popColor, 7.2);
    }
    if (enemy.hp <= 0) {
      killEnemy(enemy, color);
    }
  }

  function killEnemy(enemy, color) {
    const idx = state.enemies.indexOf(enemy);
    if (idx === -1) return;
    state.enemies.splice(idx, 1);
    state.kills++;
    state.combo++;
    state.maxCombo = Math.max(state.maxCombo || 0, state.combo);
    state.comboTimer = 3.2;
    if (state.combo >= 3) {
      const badge = $("#combo-badge");
      $("#combo-num").textContent = state.combo;
      badge.hidden = false;
      badge.style.animation = "none";
      void badge.offsetWidth;
      badge.style.animation = "";
    }
    const gain = Math.round(enemy.reward * state.commander.bonuses.killGoldMul);
    state.gold += gain;
    if (state.combo % 2 === 1 || enemy.boss) SFX.coin(state.combo);
    addEffect("boom", enemy.x, enemy.y, enemy.boss ? 42 : 16, color || enemy.color, enemy.boss ? 0.55 : 0.25);
    addFloat(enemy.x, enemy.y - 6, `+${gain}`, "#ffd16b");
    if (enemy.boss) {
      state.shakeTimer = 0.4;
      state.shakeAmp = 4.6;
      state.skillFlashTimer = 0.38;
      state.skillFlashColor = "#fff2a6";
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: "cpu-boss",
        customName: enemy.name,
        situation: "defeated",
        mood: "lose",
        slot: "enemy",
        priority: true,
      });
      const runState = state;
      setTimeout(() => {
        if (state !== runState || state.ended) return;
        window.GameReactions?.show({
          container: canvas.parentElement,
          speakerId: `hero-${state.commander.id}`,
          situation: "capture",
          mood: "hyped",
          slot: "player",
        });
      }, 2200);
    } else if (state.combo === 6 || state.combo === 12 || state.combo === 20 || state.combo === 30) {
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: `hero-${state.commander.id}`,
        situation: "capture",
        mood: "hyped",
        slot: "player",
      });
    }

    if (enemy.splitInto && enemy.splitCount > 0) {
      for (let i = 0; i < enemy.splitCount; i++) {
        const ox = (i - (enemy.splitCount - 1) / 2) * 10;
        spawnEnemy(enemy.splitInto, enemy.pathIndex, { x: enemy.x + ox, y: enemy.y + (i % 2 ? 4 : -4) }, enemy.wp);
      }
    }
  }

  function matchesPlacement(cell, placement) {
    if (placement === "path") return cell === 1;
    if (placement === "build") return cell === 0;
    return true;
  }

  function canPlaceAt(c, r, towerId) {
    if (!state || c < 0 || c >= TD_COLS || r < 0 || r >= TD_ROWS) return false;
    const def = TOWERS.find((t) => t.id === towerId);
    if (!def) return false;
    if (!matchesPlacement(state.grid[r][c], def.placement)) return false;
    return !state.towers.some((t) => t.c === c && t.r === r);
  }

  function tileFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    if (document.documentElement.dataset.forceLandscape === "true") {
      const x = ((ev.clientY - rect.top) / rect.height) * MAP_WIDTH;
      const y = (1 - (ev.clientX - rect.left) / rect.width) * MAP_HEIGHT;
      return { c: Math.floor(x / TILE_SIZE), r: Math.floor(y / TILE_SIZE) };
    }
    const x = ((ev.clientX - rect.left) / rect.width) * MAP_WIDTH;
    const y = ((ev.clientY - rect.top) / rect.height) * MAP_HEIGHT;
    return { c: Math.floor(x / TILE_SIZE), r: Math.floor(y / TILE_SIZE) };
  }

  let touchPlacement = null;
  let lastTouchRelease = -Infinity;

  canvas.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "touch" || touchPlacement || !state || state.ended) return;
    touchPlacement = { id: ev.pointerId, stage: state };
    state.hoverTile = tileFromEvent(ev);
    try { canvas.setPointerCapture(ev.pointerId); } catch {}
  });

  canvas.addEventListener("pointermove", (ev) => {
    if (!state) return;
    if (ev.pointerType === "touch" && touchPlacement?.id !== ev.pointerId) return;
    state.hoverTile = tileFromEvent(ev);
  });

  canvas.addEventListener("pointerleave", () => {
    if (state && !touchPlacement) state.hoverTile = null;
  });

  function finishTouchPlacement(ev) {
    if (touchPlacement?.id !== ev.pointerId) return;
    const { stage } = touchPlacement;
    touchPlacement = null;
    lastTouchRelease = performance.now();
    if (state !== stage) return;
    state.hoverTile = null;
    if (ev.type !== "pointerup") return;
    const { c, r } = tileFromEvent(ev);
    if (c >= 0 && c < TD_COLS && r >= 0 && r < TD_ROWS) activateTile(c, r);
  }

  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, finishTouchPlacement);
  }

  canvas.addEventListener("click", (ev) => {
    if (ev.pointerType === "touch" || ev.sourceCapabilities?.firesTouchEvents ||
        (!ev.pointerType && ev.detail > 0 && performance.now() - lastTouchRelease < 500)) return;
    const { c, r } = tileFromEvent(ev);
    activateTile(c, r);
  });

  function activateTile(c, r) {
    if (!state || state.ended) return;
    const existing = state.towers.find((t) => t.c === c && t.r === r);
    if (existing) {
      state.selectedTower = existing;
      state.selectedBuildType = null;
      syncPaletteSelection();
      renderInspector();
      return;
    }

    if (state.selectedBuildType) {
      const def = TOWERS.find((t) => t.id === state.selectedBuildType);
      if (!canPlaceAt(c, r, def.id)) {
        showToast(def.placement === "path" ? "通路マスに設置してください。" : "床・地形の空きマスに設置してください。", 1.6);
        return;
      }
      if (state.gold < def.cost) {
        showToast(`部費が足りません（必要：${def.cost}）`, 1.6);
        return;
      }
      state.gold -= def.cost;
      const maxHp = getTowerMaxHp({ type: def.id, level: 0 });
      const tower = {
        id: state.nextId++,
        type: def.id,
        c,
        r,
        x: c * TILE_SIZE + TILE_SIZE / 2,
        y: r * TILE_SIZE + TILE_SIZE / 2,
        level: 0,
        invested: def.cost,
        maxHp,
        hp: maxHp,
        broken: false,
        hitFlash: 0,
        cooldown: 0,
        angle: 0,
        recoil: 0,
        jamTimer: 0,
        levelUpAnim: 0.7,
      };
      state.towers.push(tower);
      SFX.place();
      addEffect("ring", tower.x, tower.y, 20, def.color, 0.28);
      const terr = state.terrainMap[r]?.[c];
      if (terr && TERRAIN_INFO[terr]?.kind === "build") {
        addFloat(tower.x, tower.y - 12, `${TERRAIN_INFO[terr].name}ボーナス！`, TERRAIN_INFO[terr].color);
      }
      if (state.towers.length === 1 || def.id === "tesla" || def.id === "cannon") {
        window.GameReactions?.show({
          container: canvas.parentElement,
          speakerId: `hero-${state.commander.id}`,
          situation: "place",
          mood: "place",
          slot: "player",
        });
      }
      saveCheckpoint(true);
      syncHud();
      renderInspector();
      return;
    }

    state.selectedTower = null;
    renderInspector();
  }

  function stepSimulation(step, rawDt) {
    state.elapsed += step;

    if (state.skillCooldownLeft > 0) state.skillCooldownLeft = Math.max(0, state.skillCooldownLeft - step);
    if (state.globalRateBuffTimer > 0) {
      state.globalRateBuffTimer = Math.max(0, state.globalRateBuffTimer - step);
      if (state.globalRateBuffTimer <= 0) state.globalRateMul = 1;
    }
    if (state.globalDmgBuffTimer > 0) state.globalDmgBuffTimer = Math.max(0, state.globalDmgBuffTimer - step);
    if (state.freezeOverlayTimer > 0) state.freezeOverlayTimer = Math.max(0, state.freezeOverlayTimer - step);
    if (state.skillFlashTimer > 0) state.skillFlashTimer = Math.max(0, state.skillFlashTimer - rawDt);
    if (state.baseHitFlash > 0) state.baseHitFlash = Math.max(0, state.baseHitFlash - rawDt);
    if (state.damageVignette > 0) state.damageVignette = Math.max(0, state.damageVignette - rawDt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - rawDt);
    if (state.comboTimer > 0) {
      state.comboTimer -= rawDt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        $("#combo-badge").hidden = true;
      }
    }

    if (state.waveActive) {
      state.waveElapsed += step;
      while (state.spawnQueue.length && state.spawnQueue[0].time <= state.waveElapsed) {
        const item = state.spawnQueue.shift();
        spawnEnemy(item.type, item.pathIndex);
      }
      if (state.spawnQueue.length === 0 && state.waveIndex + 1 < state.stage.waves.length) {
        if (state.waveCountdown <= 0) {
          state.waveCountdown = 10;
          $("#wave-hint").textContent = formatWavePreview(state.waveIndex + 1) || state.stage.hint;
        } else {
          state.waveCountdown -= step;
          if (state.waveCountdown <= 0) startNextWave(false);
        }
      }
    }

    // Move & update enemies
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
      if (e.trailHp > e.hp) {
        e.trailHp = Math.max(e.hp, e.trailHp - Math.max(e.maxHp * 0.6, 40) * rawDt);
      }
      if (e.slowTimer > 0) {
        e.slowTimer -= step;
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }
      if (e.vulnTimer > 0) e.vulnTimer = Math.max(0, e.vulnTimer - step);
      if (e.armorBrokenTimer > 0) e.armorBrokenTimer = Math.max(0, e.armorBrokenTimer - step);
      if (e.antiRegenTimer > 0) e.antiRegenTimer = Math.max(0, e.antiRegenTimer - step);
      if (e.dashBoostTimer > 0) e.dashBoostTimer = Math.max(0, e.dashBoostTimer - step);

      const terr = getEnemyTerrain(e);

      // Acid terrain DoT (ground enemies) & Skill DoT (framerate-independent)
      let totalDotDps = 0;
      let dotColor = "#7ad7f0";
      if (!e.flying && terr === "acid") {
        totalDotDps += 10;
        dotColor = "#67e0a3";
      }

      // Demon regen & cursed terrain heal
      if (e.antiRegenTimer <= 0 && e.stunTimer <= 0) {
        const healPerSec = e.regen + (terr === "cursed" ? 6 : 0);
        if (healPerSec > 0 && e.hp < e.maxHp) {
          e.hp = Math.min(e.maxHp, e.hp + healPerSec * step);
        }
      }

      // Skill DoT
      if (e.dotTimer > 0) {
        e.dotTimer -= step;
        totalDotDps += e.dotDps;
        dotColor = "#7ad7f0";
      }

      if (totalDotDps > 0) {
        e.dotAccum = (e.dotAccum || 0) + totalDotDps * step;
        e.dotFxClock = (e.dotFxClock || 0) + step;
        if (e.dotFxClock >= 0.25 || e.dotAccum >= e.hp) {
          const tickDmg = e.dotAccum;
          e.dotAccum = 0;
          e.dotFxClock = 0;
          damageEnemy(e, tickDmg, dotColor, { pierceArmor: true, continuous: true });
          if (e.hp <= 0) continue;
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= step;
        continue;
      }

      // Imp short dash
      if (e.dashInterval > 0) {
        e.dashClock -= step;
        if (e.dashClock <= 0) {
          e.dashClock = e.dashInterval;
          e.dashBoostTimer = 0.7;
          addEffect("spark", e.x, e.y, 10, "#ff7895", 0.2);
        }
      }

      // Demon boss heal aura
      if (e.auraInterval > 0) {
        e.auraClock -= step;
        if (e.auraClock <= 0) {
          e.auraClock = e.auraInterval;
          addEffect("ring", e.x, e.y, 64, "#e06697", 0.45);
          for (const ally of state.enemies) {
            if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 64 && ally.antiRegenTimer <= 0) {
              ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.1));
            }
          }
        }
      }

      // Enemies that attack player equipment (Bomber Imp, Golems, Demons, Dragons, Bosses)
      if (e.towerAtk > 0 && e.towerInterval > 0) {
        e.towerAtkClock -= step;
        if (e.towerAtkClock <= 0) {
          let nearest = null;
          let bestD = e.towerRange;
          for (const t of state.towers) {
            if (t.broken) continue;
            const d = Math.hypot(t.x - e.x, t.y - e.y);
            if (d <= bestD) { bestD = d; nearest = t; }
          }
          if (nearest) {
            e.towerAtkClock = e.towerInterval;
            if (e.towerAtkKind === "bomb" || e.towerAtkKind === "fire") {
              state.projectiles.push({
                kind: e.towerAtkKind === "bomb" ? "enemyBomb" : "enemyFire",
                x: e.x,
                y: e.y - 4,
                tx: nearest.x,
                ty: nearest.y,
                flightDistance: Math.hypot(nearest.x - e.x, nearest.y - e.y + 4),
                targetTower: nearest,
                speed: e.towerAtkKind === "bomb" ? 165 : 195,
                dmg: e.towerAtk,
                jam: e.breathInterval > 0 ? 0.95 : 0,
                color: e.towerAtkKind === "bomb" ? "#ff9847" : "#ff5947",
              });
              if (e.breathInterval > 0) SFX.breath();
            } else {
              addEffect("ring", nearest.x, nearest.y, 18, "#ff9b6b", 0.25);
              damageTower(nearest, e.towerAtk, e);
            }
          } else {
            e.towerAtkClock = 0.35; // Recheck shortly when moving near towers
          }
        }
      }

      const path = state.pathsPx[e.pathIndex];
      const target = path[e.wp];
      if (!target) continue;
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy);

      let terrainSpeedMul = 1;
      if (!e.flying && terr === "wax") terrainSpeedMul = 1.08;
      if (terr === "cursed") terrainSpeedMul = 1.22;
      const dashMul = e.dashBoostTimer > 0 ? 1.55 : 1;
      const move = e.speed * e.slowFactor * terrainSpeedMul * dashMul * step;

      if (dist <= move) {
        e.x = target.x;
        e.y = target.y;
        e.progress += dist;
        e.wp++;
        if (e.wp >= path.length) {
          state.enemies.splice(i, 1);
          state.lives = Math.max(0, state.lives - e.damage);
          SFX.leak();
          pulseBaseHit();
          state.baseHitFlash = 0.45;
          state.damageVignette = 0.42;
          state.shakeTimer = Math.max(state.shakeTimer, 0.28);
          state.shakeAmp = Math.max(state.shakeAmp, 3.6);
          addEffect("boom", e.x, e.y, 28, "#ff5e7e", 0.38);
          addEffect("ring", e.x, e.y, 36, "#ff8ca3", 0.42);
          // Flying stone brick debris from castle impact!
          const brickCols = ["#d6cfe0", "#9b91ad", "#ff7a6b", "#ffd16b"];
          for (let d = 0; d < 10; d++) {
            const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
            const spd = 38 + Math.random() * 44;
            state.effects.push({
              kind: "debris",
              x: e.x + (Math.random() - 0.5) * 10,
              y: e.y - 4,
              vx: Math.cos(a) * spd,
              vy: Math.sin(a) * spd - 14,
              r: 2.2 + Math.random() * 1.4,
              color: brickCols[d % brickCols.length],
              dur: 0.55,
              maxDur: 0.55,
            });
          }
          addFloat(e.x, e.y - 14, `💥 -${e.damage} 城ダメージ!`, "#ff7a96", 9.5);
          window.GameReactions?.show({
            container: canvas.parentElement,
            speakerId: `hero-${state.commander.id}`,
            situation: "pinch",
            mood: "pinch",
            slot: "player",
          });
          if (e.boss) {
            window.GameReactions?.show({
              container: canvas.parentElement,
              speakerId: "cpu-boss",
              customName: e.name,
              situation: "attack",
              mood: "smug",
              slot: "enemy",
            });
          }
          if (state.lives <= 0) {
            endGame(false);
            return;
          }
        }
      } else {
        e.x += (dx / dist) * move;
        e.y += (dy / dist) * move;
        e.progress += move;
      }
    }

    // Update towers
    for (const tower of state.towers) {
      if (tower.recoil > 0) tower.recoil = Math.max(0, tower.recoil - step * 5);
      if (tower.hitFlash > 0) tower.hitFlash = Math.max(0, tower.hitFlash - rawDt);
      if (tower.levelUpAnim > 0) tower.levelUpAnim = Math.max(0, tower.levelUpAnim - rawDt * 2.6);
      if (tower.broken) continue;
      if (tower.jamTimer > 0) {
        tower.jamTimer = Math.max(0, tower.jamTimer - step);
        continue;
      }
      if (tower.cooldown > 0) tower.cooldown -= step;
      if (tower.cooldown > 0) continue;

      const stats = getTowerStats(tower);

      if (tower.type === "speaker") {
        if (state.waveActive && (state.enemies.length > 0 || state.spawnQueue.length > 0)) {
          state.gold += stats.income;
          addFloat(tower.x, tower.y - 10, `+${stats.income}`, "#86d6b2");
          addEffect("ring", tower.x, tower.y, stats.range, "#86d6b244", 0.45);
          tower.cooldown = 1 / stats.rate;
        }
        continue;
      }

      const inRange = state.enemies.filter((e) => {
        if (tower.type === "barricade" && e.flying) return false;
        return Math.hypot(e.x - tower.x, e.y - tower.y) <= stats.range + e.radius;
      });
      if (!inRange.length) continue;
      inRange.sort((a, b) => b.progress - a.progress);
      const primary = inRange[0];
      tower.angle = Math.atan2(primary.y - tower.y, primary.x - tower.x);

      if (tower.type === "chalk") {
        state.projectiles.push({
          kind: "chalk",
          x: tower.x,
          y: tower.y,
          target: primary,
          speed: 285 + tower.level * 15,
          dmg: stats.dmg,
          crit: stats.crit,
          color: tower.level >= 4 ? "#ffe47a" : "#fff7dc",
        });
        tower.recoil = 1;
        SFX.chalk(tower.x);
      } else if (tower.type === "spray") {
        const cap = stats.maxTargets || 4;
        const targets = inRange.slice(0, cap);
        for (const e of targets) {
          const resist = !!e.coldResist;
          const effSlow = resist ? (1 - (1 - stats.slow) * 0.45) : stats.slow;
          const effDur = resist ? stats.slowDur * 0.6 : stats.slowDur;
          const effDmg = resist ? Math.max(1, Math.round(stats.dmg * 0.5)) : stats.dmg;
          applySlow(e, effSlow, effDur);
          damageEnemy(e, effDmg, "#7ad7f0", { tag: resist ? "coldResist" : "cold" });
        }
        addEffect("ring", tower.x, tower.y, stats.range, "#9be8ff", 0.32);
        SFX.spray(tower.x);
      } else if (tower.type === "barricade") {
        for (const e of [...inRange]) {
          applySlow(e, stats.slow, stats.slowDur);
          damageEnemy(e, stats.dmg, "#e6a468");
        }
        addEffect("ring", tower.x, tower.y, 18, "#ffd16b", 0.22);
      } else if (tower.type === "tesla") {
        const hit = [primary];
        let last = primary;
        while (hit.length < stats.chains) {
          let best = null;
          let bestDist = 74;
          for (const cand of state.enemies) {
            if (hit.includes(cand)) continue;
            const d = Math.hypot(cand.x - last.x, cand.y - last.y);
            if (d < bestDist) { bestDist = d; best = cand; }
          }
          if (!best) break;
          hit.push(best);
          last = best;
        }
        const pts = [{ x: tower.x, y: tower.y }, ...hit.map((e) => ({ x: e.x, y: e.y }))];
        addEffect("lightning", tower.x, tower.y, tower.level >= 4 ? 3 : 2, tower.level >= 4 ? "#ffe89e" : "#d7c7ff", 0.2, pts);
        hit.forEach((e, idx) => {
          damageEnemy(e, stats.dmg * Math.pow(0.88, idx), "#c0adf3", { pierceArmor: true, crit: stats.crit });
        });
        SFX.tesla(tower.x);
      } else if (tower.type === "cannon") {
        // Predictive lead along target's current path segment so fast enemies don't easily dodge splash
        let leadX = primary.x;
        let leadY = primary.y;
        const path = state.pathsPx[primary.pathIndex];
        const wpTarget = path?.[primary.wp];
        if (wpTarget && primary.stunTimer <= 0) {
          const rawDist = Math.hypot(primary.x - tower.x, primary.y - tower.y);
          const flightT = Math.min(0.65, rawDist / 205);
          const vx = wpTarget.x - primary.x;
          const vy = wpTarget.y - primary.y;
          const segDist = Math.hypot(vx, vy);
          if (segDist > 1) {
            const advance = Math.min(segDist, primary.speed * primary.slowFactor * flightT * 0.72);
            leadX = primary.x + (vx / segDist) * advance;
            leadY = primary.y + (vy / segDist) * advance;
          }
        }
        state.projectiles.push({
          kind: "cannon",
          x: tower.x,
          y: tower.y,
          tx: leadX,
          ty: leadY,
          flightDistance: Math.max(12, Math.hypot(leadX - tower.x, leadY - tower.y)),
          speed: 205,
          dmg: stats.dmg,
          crit: stats.crit,
          splash: stats.splash,
          slow: stats.slow,
          slowDur: stats.slowDur,
          color: tower.level >= 4 ? "#ffd16b" : "#ff9b85",
        });
        tower.recoil = 1;
        SFX.cannon(tower.x);
      }

      tower.cooldown = 1 / stats.rate;
    }

    // Update projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (p.kind === "enemyBomb" || p.kind === "enemyFire") {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        const move = p.speed * step;
        if (dist <= move + 4) {
          addEffect("boom", p.tx, p.ty, p.kind === "enemyBomb" ? 16 : 14, p.color, 0.28);
          if (p.targetTower && !p.targetTower.broken && !p.targetTower.sold) {
            if (p.jam > 0) p.targetTower.jamTimer = Math.max(p.targetTower.jamTimer, p.jam);
            damageTower(p.targetTower, p.dmg, p);
          }
          state.projectiles.splice(i, 1);
        } else {
          p.x += (dx / dist) * move;
          p.y += (dy / dist) * move;
        }
        continue;
      }
      const tx = p.target && p.target.hp > 0 ? p.target.x : (p.tx ?? p.x);
      const ty = p.target && p.target.hp > 0 ? p.target.y : (p.ty ?? p.y);
      p.tx = tx;
      p.ty = ty;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dist = Math.hypot(dx, dy);
      const move = p.speed * step;
      if (dist <= move + 4) {
        if (p.kind === "cannon") {
          addEffect("boom", tx, ty, p.splash, "#ffe9d6", 0.32);
          addEffect("ring", tx, ty, p.splash, p.color, 0.28);
          for (const e of [...state.enemies]) {
            if (Math.hypot(e.x - tx, e.y - ty) <= p.splash + e.radius) {
              if (p.slow) applySlow(e, p.slow, p.slowDur);
              damageEnemy(e, p.dmg, p.color, { crit: p.crit });
            }
          }
        } else if (p.target && p.target.hp > 0) {
          addEffect("spark", tx, ty, 6, p.color, 0.14);
          damageEnemy(p.target, p.dmg, p.color, { crit: p.crit });
        }
        state.projectiles.splice(i, 1);
      } else {
        p.x += (dx / dist) * move;
        p.y += (dy / dist) * move;
      }
    }

    for (let i = state.effects.length - 1; i >= 0; i--) {
      const fx = state.effects[i];
      fx.dur -= step;
      if (fx.kind === "star" || fx.kind === "debris") {
        fx.x += fx.vx * step;
        fx.y += fx.vy * step;
        fx.vy += (fx.kind === "debris" ? 130 : 65) * step;
      }
      if (fx.dur <= 0) state.effects.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i--) {
      state.floats[i].dur -= step;
      state.floats[i].y -= 18 * step;
      if (state.floats[i].dur <= 0) state.floats.splice(i, 1);
    }

    if (
      state.waveActive &&
      state.waveIndex + 1 >= state.stage.waves.length &&
      state.spawnQueue.length === 0 &&
      state.enemies.length === 0
    ) {
      endGame(true);
    }
  }

  let hudSyncAccum = 0;
  function update(dt) {
    if (!state || state.paused || state.ended) return;
    // Sub-step at high speeds (up to 2.5x) so physics & hits stay accurate
    let remaining = dt * state.speed;
    const maxStep = 0.035;
    while (remaining > 0 && !state.ended) {
      const s = Math.min(maxStep, remaining);
      stepSimulation(s, dt * (s / (dt * state.speed || 1)));
      remaining -= s;
    }
    hudSyncAccum += dt;
    if (hudSyncAccum >= 0.1 || state.ended) {
      hudSyncAccum = 0;
      syncHud();
    }
  }

  function recordLocalBoard(board, entry) {
    save.localBoards = save.localBoards || {};
    const list = Array.isArray(save.localBoards[board]) ? save.localBoards[board] : [];
    list.push({ ...entry, createdAt: new Date().toISOString() });
    list.sort((a, b) => b.total - a.total || a.seconds - b.seconds);
    save.localBoards[board] = list.slice(0, 20);
    persistSave();
  }

  async function submitNationalScore(stageIndex, hard, total, rank, seconds, heroId, perfect, statusEl) {
    const diff = hard ? "hard" : "normal";
    const stageBoard = `td-s-${stageIndex}-${diff}`;
    const payload = {
      name: save.playerName || "ゲスト",
      hero: heroId,
      total,
      seconds: Math.max(1, Math.round(seconds * 10) / 10),
      trophies: RANK_ORDER[rank] || 1,
      undetected: !!perfect,
    };
    recordLocalBoard(stageBoard, payload);

    const social = window.AfterClassSocial;
    if (!social || !social.isOnlineConfigured()) {
      if (statusEl) statusEl.textContent = "端末内ランキングに記録しました";
      return;
    }

    const res = await social.submitScore(stageBoard, payload);
    if (res.online) {
      const rankLabel = res.rank ? (social.formatRank ? social.formatRank(res.rank) : `${res.rank}位`) : "";
      const totalTxt = res.totalCount ? ` / 全${res.totalCount.toLocaleString()}件` : "";
      const rankTxt = rankLabel ? `🏆 全国 ${rankLabel}${totalTxt}！` : "全国ランキングに登録完了！";
      if (statusEl) statusEl.textContent = `${rankTxt}（${save.playerName}）`;
    } else if (statusEl) {
      statusEl.textContent = "オフラインのため端末内ランキングに記録しました";
    }

    // Also submit overall total if all 3 stages cleared on this difficulty
    const bestMap = hard ? save.bestHard : save.best;
    if (STAGES.every((_, i) => bestMap[i] > 0)) {
      const sumTotal = STAGES.reduce((acc, _, i) => acc + (bestMap[i] || 0), 0);
      const rankMap = hard ? save.ranksHard : save.ranks;
      const sCount = STAGES.filter((_, i) => rankMap[i] === "S").length;
      const allBoard = `td-all-${diff}`;
      const allPayload = {
        name: save.playerName || "ゲスト",
        hero: heroId,
        total: sumTotal,
        seconds: Math.max(1, Math.round(seconds * 10) / 10),
        trophies: sCount,
        undetected: sCount === STAGES.length,
      };
      recordLocalBoard(allBoard, allPayload);
      social.submitScore(allBoard, allPayload).catch(() => {});
    }
  }

  function endGame(victory) {
    if (state.ended) return;
    state.ended = true;
    // Immediately stop any screen shake / combat flashes so the screen never stays shaking
    state.shakeTimer = 0;
    state.shakeAmp = 0;
    state.skillFlashTimer = 0;
    state.freezeOverlayTimer = 0;
    state.baseHitFlash = 0;
    state.damageVignette = 0;
    state.selectedBuildType = null;
    state.selectedTower = null;
    if (!debugSession) {
      clearCheckpoint();
      window.MinigameAnalytics?.trackStage(victory ? "stage_clear" : "game_over", "defense", state.stageIndex + 1, {
        difficulty: state.hard ? "hard" : "normal",
        elapsed: state.elapsed,
      });
    }
    syncHud();

    if (victory) {
      SFX.win();
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: `hero-${state.commander.id}`,
        situation: "win",
        mood: "win",
        slot: "player",
        priority: true,
      });
      // Celebratory fireworks on canvas
      const fwColors = ["#ffd16b", "#86d6b2", "#c0adf3", "#ff9b85", "#7ad7f0"];
      for (let b = 0; b < 5; b++) {
        const fx = 90 + b * 75;
        const fy = 70 + (b % 2) * 70;
        addEffect("ring", fx, fy, 42, fwColors[b % fwColors.length], 0.7);
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * 2 * i) / 10;
          state.effects.push({
            kind: "star",
            x: fx,
            y: fy,
            vx: Math.cos(a) * (40 + Math.random() * 28),
            vy: Math.sin(a) * (40 + Math.random() * 28) - 20,
            r: 3.8,
            color: fwColors[(b + i) % fwColors.length],
            dur: 0.9,
            maxDur: 0.9,
          });
        }
      }

      const perfect = state.lives === state.maxLives;
      const isFinalStage = state.stageIndex + 1 >= STAGES.length;
      const rank = computeRank(state.lives, state.maxLives);
      const rankInfo = RANK_REWARDS[rank];
      const baseScore = 2500 + state.stageIndex * 1000;
      const hpBonus = state.lives * 180;
      const goldBonus = Math.floor(state.gold) * 4;
      const perfectBonus = perfect ? 1500 : 0;
      const timeBonus = Math.max(0, Math.round((state.stage.waves.length * 42 - state.elapsed) * 18));
      const comboBonus = Math.min(1800, (state.maxCombo || 0) * 35);
      const earlyPts = (state.earlyWaveCalls || 0) * 220;
      const awakenPts = state.towers.filter((t) => t.level >= 4).length * 280;
      const noSellPts = (state.soldCount || 0) === 0 ? 400 : 0;
      const techBonus = comboBonus + earlyPts + awakenPts + noSellPts;
      const diffMul = state.hard ? 1.5 : 1;
      const total = Math.round((baseScore + hpBonus + goldBonus + perfectBonus + timeBonus + techBonus) * diffMul);
      const techTags = [];
      if (timeBonus) techTags.push(`速攻 +${timeBonus}`);
      if (comboBonus) techTags.push(`最大${state.maxCombo}連撃 +${comboBonus}`);
      if (earlyPts) techTags.push(`早呼び +${earlyPts}`);
      if (awakenPts) techTags.push(`★覚醒 +${awakenPts}`);
      if (noSellPts) techTags.push(`無撤去 +${noSellPts}`);

      if (debugSession) {
        debugSession.ranks = debugSession.ranks || {};
        if (!debugSession.ranks[state.stageIndex] || RANK_ORDER[rank] > RANK_ORDER[debugSession.ranks[state.stageIndex]]) {
          debugSession.ranks[state.stageIndex] = rank;
        }
        if (debugSession.mode === "fresh" && state.stageIndex + 1 > debugSession.unlocked && state.stageIndex + 1 < STAGES.length) {
          debugSession.unlocked = state.stageIndex + 1;
        }
      } else {
        const bestMap = state.hard ? save.bestHard : save.best;
        const perfMap = state.hard ? save.perfectHard : save.perfect;
        const rankMap = state.hard ? save.ranksHard : save.ranks;
        if (!rankMap[state.stageIndex] || RANK_ORDER[rank] > RANK_ORDER[rankMap[state.stageIndex]]) {
          rankMap[state.stageIndex] = rank;
        }
        if (state.stageIndex + 1 > save.unlocked && state.stageIndex + 1 < STAGES.length) {
          save.unlocked = state.stageIndex + 1;
        }
        if (!bestMap[state.stageIndex] || total > bestMap[state.stageIndex]) {
          bestMap[state.stageIndex] = total;
        }
        if (perfect) perfMap[state.stageIndex] = true;
        persistSave();
      }

      const details = document.createElement("div");
      const nextBonusText = !isFinalStage
        ? `次ステージ開始ボーナス：+${rankInfo.bonus} 部費`
        : "全ステージ完全制覇！おめでとう！";
      details.innerHTML = `
        <div class="celebration-hero">
          <img src="${state.commander.portrait}" alt="${state.commander.name}">
          <div class="celebration-copy">
            <span class="celebration-kicker">${isFinalStage ? "👑 ALL STAGE CLEAR!!" : "🎉 CONGRATULATIONS!!"}</span>
            <strong>${state.commander.name}「やったね！防衛大成功！」</strong>
            <small>${state.stage.name}${state.hard ? "（HARD 🔥）" : ""} を守り切りました！</small>
          </div>
        </div>
        <div class="rank-banner">
          <div class="rank-letter" style="color:${rankInfo.color};border-color:${rankInfo.color}">${rank}</div>
          <div class="rank-meta">
            <strong>評価 ${rank}：${rankInfo.title}</strong>
            <small>${nextBonusText}</small>
            <small id="clear-national-rank" style="color:#ffd16b">${debugSession ? "[DEBUG] ランキング送信なし" : "全国ランキングへ送信中..."}</small>
          </div>
        </div>
        <div class="score-summary">
          <div class="score-box">防衛スコア合計${state.hard ? " (HARD×1.5)" : ""}<b>${total.toLocaleString()} pt</b></div>
          <div class="score-box">残り拠点HP<b>${state.lives} / ${state.maxLives} ${perfect ? "🏆" : ""}</b></div>
          <div class="score-box">精密タイム / 撃破<b>${state.elapsed.toFixed(1)}秒 / ${state.kills}体</b></div>
          <div class="score-box">テクニック加算<b>+${techBonus.toLocaleString()} pt</b></div>
        </div>
        ${techTags.length ? `<p class="muted" style="margin:6px 0 0;font-size:.76rem">内訳：${techTags.join(" · ")}</p>` : ""}
      `;

      const actions = [];
      if (!isFinalStage) {
        actions.push([`▶ 次のステージへ (+${rankInfo.bonus}部費)`, () => {
          if (shell.inert) return;
          reopenOverlayAfterRanking = false;
          closeOverlay();
          const nextIndex = state.stageIndex + 1;
          if (debugSession || !window.GameAds) {
            startStage(nextIndex);
            return;
          }
          shell.inert = true;
          window.GameAds.sound(save.sound || save.music);
          window.GameAds.nextStage(() => {
            shell.inert = false;
            TDMusic.setEnabled(save.music);
            startStage(nextIndex);
          }, () => TDMusic.setEnabled(false));
        }, true, true]);
      }
      actions.push(["🏆 全国ランキングを見る", () => {
        const diff = state.hard ? "hard" : "normal";
        const board = `s-${state.stageIndex}`;
        reopenOverlayAfterRanking = true;
        closeOverlay();
        openRankingDialog(diff, board);
      }, isFinalStage, false]);
      actions.push(["🔁 もう一度遊ぶ", () => {
        reopenOverlayAfterRanking = false;
        closeOverlay();
        startStage(state.stageIndex);
      }, false, false]);
      actions.push(["🏠 トップへ戻る", () => {
        reopenOverlayAfterRanking = false;
        closeOverlay();
        showTitle();
      }, false, !isFinalStage ? false : true]);

      showOverlay(
        isFinalStage ? "👑 完全制覇おめでとう！" : (perfect ? "🎉 パーフェクト防衛おめでとう！" : "🎉 ステージクリアおめでとう！"),
        "次の行動を選んでください。",
        details,
        actions,
        true,
        true
      );

      if (!debugSession) {
        submitNationalScore(
          state.stageIndex,
          state.hard,
          total,
          rank,
          state.elapsed,
          state.commander.id,
          perfect,
          details.querySelector("#clear-national-rank")
        );
      }
    } else {
      SFX.lose();
      window.GameReactions?.show({
        container: canvas.parentElement,
        speakerId: `hero-${state.commander.id}`,
        situation: "lose",
        mood: "lose",
        slot: "player",
        priority: true,
      });
      const details = document.createElement("div");
      details.className = "score-summary";
      details.innerHTML = `
        <div class="score-box">到達Wave<b>WAVE ${Math.max(1, state.waveIndex + 1)} / ${state.stage.waves.length}</b></div>
        <div class="score-box">撃破した敵<b>${state.kills} 体</b></div>
      `;
      showOverlay(
        "防衛ライン突破…",
        "高台や電源床などの地形ボーナス、電撃の装甲貫通、指揮官の必殺技を組み合わせてみよう！",
        details,
        [
          ["🔁 やり直す", () => { closeOverlay(); startStage(state.stageIndex); }, true, false],
          ["🏠 トップへ戻る", () => { closeOverlay(); showTitle(); }, false, false],
        ],
        false,
        true
      );
    }
  }

  function showOverlay(title, desc, detailsEl, actions, confetti = false, gridMenu = false) {
    $("#overlay-title").textContent = title;
    $("#overlay-description").textContent = desc;
    const dWrap = $("#overlay-details");
    dWrap.replaceChildren();
    if (detailsEl) dWrap.append(detailsEl);

    const aWrap = $("#overlay-actions");
    aWrap.replaceChildren();
    aWrap.className = gridMenu ? "dialog-actions clear-menu-grid" : "dialog-actions";
    for (const [label, fn, primary, full] of actions) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = (primary ? "button primary" : "button") + (full ? " full" : "");
      b.textContent = label;
      b.onclick = fn;
      aWrap.append(b);
    }

    const cWrap = $("#confetti");
    cWrap.replaceChildren();
    if (confetti) {
      const colors = ["#ffd16b", "#86d6b2", "#c0adf3", "#ff9b85", "#7ad7f0", "#fff3a6"];
      for (let i = 0; i < 48; i++) {
        const piece = document.createElement("span");
        piece.className = "confetti-piece";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.background = colors[i % colors.length];
        piece.style.animationDelay = `${Math.random() * 0.65}s`;
        cWrap.append(piece);
      }
    }
    if (!overlay.open) overlay.showModal();
  }

  function closeOverlay() {
    if (overlay.open) overlay.close();
  }

  const occupiedBuildCells = new Uint8Array(TD_ROWS * TD_COLS);

  function render() {
    if (!state) return;
    ctx.save();
    if (state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeAmp;
      const sy = (Math.random() - 0.5) * 2 * state.shakeAmp;
      ctx.translate(sx, sy);
    }
    ctx.drawImage(state.backdrop, 0, 0, MAP_WIDTH, MAP_HEIGHT);

    for (const tower of state.towers) {
      if (tower.broken || !(tower.recoil > .16)) continue;
      const muzzleX = tower.x + Math.cos(tower.angle) * 13;
      const muzzleY = tower.y + Math.sin(tower.angle) * 13;
      TDArt.drawLocalLight(ctx, muzzleX, muzzleY, tower.type === "cannon" ? 29 : 17,
        tower.type === "cannon" ? "#ffad62" : "#fbdda7", .48 * tower.recoil ** 2);
    }
    let projectileLights = 0;
    for (const projectile of state.projectiles) {
      if (projectile.kind !== "enemyFire") continue;
      TDArt.drawLocalLight(ctx, projectile.x, projectile.y + 2, 16, "#ff7653", .34);
      if (++projectileLights === 12) break;
    }

    if (state.selectedBuildType && !state.ended) {
      const def = TOWERS.find((t) => t.id === state.selectedBuildType);
      occupiedBuildCells.fill(0);
      for (const tower of state.towers) occupiedBuildCells[tower.r * TD_COLS + tower.c] = 1;
      ctx.fillStyle = def.placement === "path" ? "#ffd16b26" : "#86d6b222";
      ctx.beginPath();
      for (let r = 0; r < TD_ROWS; r++) {
        for (let c = 0; c < TD_COLS; c++) {
          if (!occupiedBuildCells[r * TD_COLS + c] && matchesPlacement(state.grid[r][c], def.placement)) {
            ctx.rect(c * TILE_SIZE + 2, r * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
          }
        }
      }
      ctx.fill();
    }

    if (state.hoverTile && state.selectedBuildType && !state.ended) {
      const { c, r } = state.hoverTile;
      if (c >= 0 && c < TD_COLS && r >= 0 && r < TD_ROWS) {
        const valid = canPlaceAt(c, r, state.selectedBuildType);
        const def = TOWERS.find((t) => t.id === state.selectedBuildType);
        const terr = state.terrainMap[r]?.[c];
        const terrRange = TERRAIN_INFO[terr]?.rangeMul || 1;
        const cx = c * TILE_SIZE + TILE_SIZE / 2;
        const cy = r * TILE_SIZE + TILE_SIZE / 2;
        const range = def.levels[0].range * state.commander.bonuses.rangeMul * terrRange;

        ctx.fillStyle = valid ? "#86d6b233" : "#ff6b7b33";
        ctx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = valid ? "#86d6b2aa" : "#ff6b7baa";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(c * TILE_SIZE + 0.6, r * TILE_SIZE + 0.6, TILE_SIZE - 1.2, TILE_SIZE - 1.2);

        if (valid) {
          ctx.beginPath();
          ctx.arc(cx, cy, range, 0, Math.PI * 2);
          ctx.fillStyle = "#ffd16b18";
          ctx.fill();
          ctx.strokeStyle = "#ffd16b88";
          ctx.stroke();
        }
      }
    }

    if (state.selectedTower) {
      const t = state.selectedTower;
      const stats = getTowerStats(t);
      ctx.beginPath();
      ctx.arc(t.x, t.y, stats.range, 0, Math.PI * 2);
      ctx.fillStyle = t.type === "speaker" ? "#86d6b21e" : "#ffd16b1e";
      ctx.fill();
      ctx.strokeStyle = t.type === "speaker" ? "#86d6b2bb" : "#ffd16bbb";
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    const subjects = [
      ...state.towers.map(tower => ({ depth: tower.y + 3, kind: "tower", subject: tower })),
      ...state.goalTiles.map(goal => ({ depth: goal.y + 8, kind: "goal", subject: goal })),
      { depth: state.commanderPos.y, kind: "commander", subject: state.commanderPos },
      ...state.enemies.map(enemy => ({
        depth: enemy.y + (enemy.flying ? MAP_HEIGHT : 0),
        kind: "enemy",
        subject: enemy,
      })),
    ];
    subjects.sort((a, b) => a.depth - b.depth);
    for (const { kind, subject } of subjects) {
      if (kind === "tower") {
        const stats = getTowerStats(subject);
        const canUpgrade = !subject.broken && !!stats.upgradeCost && state.gold >= stats.upgradeCost && !state.ended;
        TDArt.drawTower(ctx, subject, animTime, stats.buffed, canUpgrade);
      } else if (kind === "goal") {
        TDArt.drawBaseEmblem(ctx, subject.x, subject.y, state.lives / state.maxLives,
          animTime, state.commander, state.baseHitFlash, true);
      } else if (kind === "commander") {
        TDArt.drawCommanderChibi(ctx, state.commander, subject.x, subject.y, animTime);
      } else {
        TDArt.drawEnemy(ctx, subject, animTime);
      }
    }

    for (const p of state.projectiles) {
      if (p.kind === "cannon") {
        const remaining = Math.hypot(p.tx - p.x, p.ty - p.y);
        const total = Math.max(1, p.flightDistance || remaining || 1);
        const progress = 1 - Math.min(1, remaining / total);
        const lift = 4 * progress * (1 - progress) * Math.min(22, total * 0.26);
        const airborneY = p.y - lift;
        ctx.fillStyle = "#120e2255";
        ctx.beginPath();
        ctx.ellipse(p.x + lift * 0.2, p.y + 2, 4 + lift * 0.05, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        TDArt.circle(ctx, p.x, airborneY, 4.5, "#2c2033");
        TDArt.circle(ctx, p.x, airborneY, 3.2, "#ffe5d4");
        TDArt.circle(ctx, p.x - 0.8, airborneY - 0.9, 1.3, p.color);
      } else if (p.kind === "enemyBomb") {
        const remaining = Math.hypot(p.tx - p.x, p.ty - p.y);
        const progress = 1 - Math.min(1, remaining / Math.max(1, p.flightDistance));
        const lift = 4 * progress * (1 - progress) * Math.min(20, p.flightDistance * .28);
        const airborneY = p.y - lift;
        ctx.fillStyle = "#120e225e";
        ctx.beginPath();
        ctx.ellipse(p.x + lift * .23, p.y + 2, 4.1 + lift * .06, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        TDArt.circle(ctx, p.x, airborneY, 4.3, "#1c1324");
        TDArt.circle(ctx, p.x - .5, airborneY - .35, 3, "#4b4558");
        TDArt.circle(ctx, p.x + 1.6, airborneY - 2.4, 1.5, "#ffe47a");
      } else if (p.kind === "enemyFire") {
        const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
        ctx.strokeStyle = "#ff7b4f93";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(angle) * 10, p.y - Math.sin(angle) * 10);
        ctx.stroke();
        TDArt.circle(ctx, p.x, p.y, 4.0, "#ff4d36");
        TDArt.circle(ctx, p.x, p.y, 2.3, "#ffe88a");
      } else {
        TDArt.circle(ctx, p.x, p.y, 2.5, "#2c2033");
        TDArt.circle(ctx, p.x, p.y, 1.7, p.color);
      }
    }

    for (const fx of state.effects) {
      const alpha = Math.max(0, fx.dur / fx.maxDur);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (fx.kind === "ring") {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y, fx.r * (1.05 - alpha * 0.35), 0, Math.PI * 2);
        ctx.stroke();
      } else if (fx.kind === "boom") {
        TDArt.circle(ctx, fx.x, fx.y, fx.r * (1.1 - alpha * 0.4), fx.color);
      } else if (fx.kind === "spark") {
        TDArt.circle(ctx, fx.x, fx.y, fx.r * alpha, fx.color);
      } else if (fx.kind === "impactFragments") {
        const age = fx.maxDur - fx.dur;
        for (const chip of fx.extra) {
          const x = fx.x + chip.vx * age;
          const y = fx.y + chip.vy * age;
          const height = Math.max(0, chip.lift * age - 115 * age * age);
          ctx.fillStyle = "#18101960";
          ctx.fillRect(x, y + 1, 2.4, 1.1);
          ctx.fillStyle = chip.color;
          ctx.fillRect(x, y - height, 1.6 + alpha, 1.2);
        }
      } else if (fx.kind === "star") {
        TDArt.drawStar(ctx, fx.x, fx.y, fx.r * (0.4 + alpha * 0.6), fx.color);
      } else if (fx.kind === "debris") {
        TDArt.rect(ctx, fx.x - fx.r * 0.6, fx.y - fx.r * 0.5, fx.r * 1.2, fx.r, fx.color);
      } else if (fx.kind === "beam") {
        ctx.fillStyle = fx.color;
        ctx.fillRect(fx.x - fx.r * alpha * 0.5, 0, fx.r * alpha, fx.y + 8);
      } else if (fx.kind === "lightning" && fx.extra) {
        ctx.strokeStyle = fx.color;
        ctx.lineWidth = fx.r || 2;
        ctx.beginPath();
        fx.extra.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else {
            const prev = fx.extra[idx - 1];
            const mx = (prev.x + pt.x) / 2 + (Math.random() - 0.5) * 8;
            const my = (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 8;
            ctx.lineTo(mx, my);
            ctx.lineTo(pt.x, pt.y);
          }
        });
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.textAlign = "center";
    for (const f of state.floats) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.dur / f.maxDur);
      ctx.font = `bold ${f.size || 8}px sans-serif`;
      ctx.fillStyle = "#181320";
      ctx.fillText(f.text, f.x + 0.8, f.y + 0.8);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    if (state.freezeOverlayTimer > 0) {
      ctx.fillStyle = "rgba(122, 215, 240, 0.12)";
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    }

    if (state.damageVignette > 0) {
      const vg = ctx.createRadialGradient(MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_HEIGHT * 0.25, MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH * 0.6);
      vg.addColorStop(0, "rgba(255, 50, 80, 0)");
      vg.addColorStop(1, `rgba(255, 40, 75, ${(state.damageVignette / 0.42) * 0.48})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    }

    if (state.skillFlashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = (state.skillFlashTimer / 0.55) * 0.28;
      ctx.fillStyle = state.skillFlashColor;
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      ctx.restore();
    }

    if (state.paused) {
      ctx.fillStyle = "rgba(20, 16, 28, 0.55)";
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      ctx.fillStyle = "#ffd16b";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", MAP_WIDTH / 2, MAP_HEIGHT / 2 + 6);
    }
    ctx.restore();
  }

  function loop(now) {
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    animTime += dt;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) $("#toast").hidden = true;
    }
    if (cutinTimer > 0) {
      cutinTimer -= dt;
      if (cutinTimer <= 0) $("#skill-cutin").hidden = true;
    }
    if (state && Math.abs(state.displayGold - state.gold) > 0.2) {
      const gap = state.gold - state.displayGold;
      state.displayGold += gap * Math.min(1, dt * 14);
      if (Math.abs(state.gold - state.displayGold) < 0.8) state.displayGold = state.gold;
      $("#stat-gold").textContent = Math.floor(state.displayGold);
    }
    if (state && state.ended) {
      // Keep celebratory particles animating and guarantee shake decays to 0
      if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
      for (let i = state.effects.length - 1; i >= 0; i--) {
        const fx = state.effects[i];
        fx.dur -= dt;
        if (fx.kind === "star") {
          fx.x += fx.vx * dt;
          fx.y += fx.vy * dt;
          fx.vy += 65 * dt;
        }
        if (fx.dur <= 0) state.effects.splice(i, 1);
      }
      for (let i = state.floats.length - 1; i >= 0; i--) {
        state.floats[i].dur -= dt;
        state.floats[i].y -= 18 * dt;
        if (state.floats[i].dur <= 0) state.floats.splice(i, 1);
      }
    }
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function openCommanderDialog() {
    const grid = $("#commander-grid");
    grid.replaceChildren();
    COMMANDERS.forEach((cmd) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "commander-pick" + (save.commander === cmd.id ? " active" : "");
      card.innerHTML = `
        <img src="${cmd.portrait}" alt="${cmd.name}">
        <strong>${cmd.name}（${cmd.role}）</strong>
        <small>特性：${cmd.passiveDesc}</small>
        <span class="skill-tag">必殺：${cmd.skillName}</span>
        <small>${cmd.skillDesc}</small>
      `;
      card.onclick = () => {
        save.commander = cmd.id;
        persistSave();
        renderTitle();
        commanderDialog.close();
        window.GameReactions?.preview(`hero-${cmd.id}`, document.body);
      };
      grid.append(card);
    });
    commanderDialog.showModal();
  }

  $("#start-game").onclick = () => startStage(Math.min(effectiveUnlocked(), STAGES.length - 1));
  $("#diff-normal").onclick = () => {
    save.difficulty = "normal";
    persistSave();
    renderTitle();
  };
  $("#diff-hard").onclick = () => {
    save.difficulty = "hard";
    persistSave();
    renderTitle();
  };
  $("#debug-menu").onclick = openDebugDialog;
  $("#title-heading").onclick = () => {
    const now = performance.now();
    logoTapCount = now <= logoTapUntil ? logoTapCount + 1 : 1;
    logoTapUntil = now + 1800;
    if (logoTapCount >= 5) {
      logoTapCount = 0;
      enterDebug("all");
    }
  };
  $("#choose-commander").onclick = openCommanderDialog;
  $("#title-commander-card").onclick = () => {
    window.GameReactions?.preview(`hero-${save.commander}`, document.body);
  };
  $("#close-commander").onclick = () => commanderDialog.close();
  $("#title-back").onclick = showTitle;
  const landscapeBtn = $("#landscape-toggle");
  const fullscreenBtn = $("#fullscreen-toggle");
  let nativeLandscapeLocked = false;
  function isLandscapeActive() {
    return document.documentElement.dataset.forceLandscape === "true" || nativeLandscapeLocked;
  }
  function syncLandscapeBtn() {
    if (!landscapeBtn) return;
    const active = isLandscapeActive();
    landscapeBtn.setAttribute("aria-pressed", String(active));
    landscapeBtn.textContent = active ? "📱 縦に戻す" : "📱 横画面";
  }
  function isFullscreenActive() {
    return document.documentElement.dataset.immersive === "true" || Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }
  function syncFullscreenBtn() {
    if (!fullscreenBtn) return;
    const active = isFullscreenActive();
    fullscreenBtn.setAttribute("aria-pressed", String(active));
    fullscreenBtn.textContent = active ? "✕ 全画面" : "⛶ 全画面";
  }
  async function setFullscreenMode(enable) {
    if (enable) {
      document.documentElement.dataset.immersive = "true";
      try {
        const el = document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } catch {}
    } else {
      delete document.documentElement.dataset.immersive;
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
      } catch {}
    }
    syncFullscreenBtn();
  }
  async function setLandscapeMode(enable) {
    if (enable) {
      if (window.innerWidth > window.innerHeight) {
        nativeLandscapeLocked = true;
        await setFullscreenMode(true);
        syncLandscapeBtn();
        return;
      }
      let locked = false;
      try {
        if (document.documentElement.requestFullscreen && screen.orientation?.lock) {
          await document.documentElement.requestFullscreen();
          await screen.orientation.lock("landscape");
          locked = true;
          nativeLandscapeLocked = true;
        }
      } catch {}
      if (!locked) document.documentElement.dataset.forceLandscape = "true";
    } else {
      nativeLandscapeLocked = false;
      delete document.documentElement.dataset.forceLandscape;
      delete document.documentElement.dataset.immersive;
      try { screen.orientation?.unlock?.(); } catch {}
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
    }
    syncLandscapeBtn();
    syncFullscreenBtn();
  }
  landscapeBtn?.addEventListener("click", () => {
    setLandscapeMode(!isLandscapeActive());
  });
  fullscreenBtn?.addEventListener("click", () => {
    setFullscreenMode(!isFullscreenActive());
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement) {
      nativeLandscapeLocked = false;
      if (document.documentElement.dataset.forceLandscape !== "true") {
        delete document.documentElement.dataset.immersive;
      }
    }
    syncFullscreenBtn();
    syncLandscapeBtn();
  });
  const resetLandscapeIfWide = () => {
    if (window.innerWidth > window.innerHeight && document.documentElement.dataset.forceLandscape === "true") {
      delete document.documentElement.dataset.forceLandscape;
      syncLandscapeBtn();
    }
  };
  window.addEventListener("orientationchange", resetLandscapeIfWide, { passive: true });
  window.addEventListener("resize", resetLandscapeIfWide, { passive: true });

  $("#next-wave").onclick = () => startNextWave(true);
  $("#commander-skill").onclick = triggerCommanderSkill;
  $("#repair-all-btn").onclick = repairAllTowers;
  $("#clear-selection").onclick = () => {
    if (!state) return;
    state.selectedBuildType = null;
    state.selectedTower = null;
    syncPaletteSelection();
    renderInspector();
  };
  $("#speed-toggle").onclick = () => {
    if (!state) return;
    state.speedIndex = (state.speedIndex + 1) % SPEEDS.length;
    state.speed = SPEEDS[state.speedIndex];
    $("#speed-toggle").textContent = `${state.speed}x`;
    $("#speed-toggle").setAttribute("aria-pressed", String(state.speed > 1));
  };
  $("#pause-toggle").onclick = () => {
    if (!state || state.ended) return;
    state.paused = !state.paused;
    $("#pause-toggle").textContent = state.paused ? "再開" : "一時停止";
    $("#pause-toggle").setAttribute("aria-pressed", String(state.paused));
  };
  function openNameDialog() {
    $("#player-name-input").value = save.nameRegistered ? save.playerName : "";
    if (!nameDialog.open) nameDialog.showModal();
    setTimeout(() => $("#player-name-input").focus(), 40);
  }

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }

  async function loadRankingBoard() {
    const boardKey = `td-${rankingFilter.board}-${rankingFilter.diff}`;
    const list = $("#ranking-list");
    const status = $("#ranking-status");
    status.textContent = "全国データ取得中...";
    list.innerHTML = `<p class="muted" style="padding:12px 4px">読み込み中...</p>`;

    document.querySelectorAll("#ranking-diff-tabs [data-rdiff]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rdiff === rankingFilter.diff);
    });
    document.querySelectorAll("#ranking-board-tabs [data-rboard]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rboard === rankingFilter.board);
    });

    const social = window.AfterClassSocial;
    let entries = [];
    let online = false;
    let totalCount = 0;
    if (social && social.isOnlineConfigured()) {
      const res = await social.fetchBoard(boardKey, 500);
      if (res.online && Array.isArray(res.entries)) {
        entries = res.entries;
        totalCount = res.totalCount ?? entries.length;
        online = true;
      }
    }
    if (!online) {
      entries = save.localBoards?.[boardKey] || [];
      status.textContent = "端末内ランキング（オフライン）";
    } else {
      let myRankTxt = "";
      const myLocal = (save.localBoards?.[boardKey] || []).find((e) => e.name === save.playerName);
      if (myLocal) {
        const idx = entries.findIndex((e) => e.name === save.playerName && e.total === myLocal.total);
        let r = idx >= 0 ? idx + 1 : null;
        if (r === null && social.fetchRankForScore) r = await social.fetchRankForScore(boardKey, myLocal.total);
        if (r) myRankTxt = ` ／ あなたの順位：${social.formatRank ? social.formatRank(r) : `${r}位`}${r > 500 ? "（500位圏外）" : ""}`;
      }
      status.textContent = `全国オンライン TOP ${Math.min(500, entries.length)}（全 ${totalCount.toLocaleString()}件）${myRankTxt}`;
    }

    list.replaceChildren();
    if (!entries.length) {
      list.innerHTML = `<p class="muted" style="padding:16px 4px">まだ記録がありません。クリアして最初の1位を目指そう！</p>`;
      return;
    }

    entries.forEach((e, idx) => {
      const row = document.createElement("div");
      row.className = "ranking-row" + (e.name === save.playerName ? " me" : "") + (idx < 3 ? ` rank-${idx + 1}` : "");
      const cmd = COMMANDERS[e.hero] || COMMANDERS[0];
      const rankChip = rankingFilter.board === "all"
        ? `★S×${e.trophies || 0}`
        : (RANK_BY_NUM[e.trophies] || (e.undetected ? "S" : "B"));
      const chipColor = RANK_REWARDS[rankChip]?.color || "#ffd16b";
      const secText = e.seconds ? `${Number(e.seconds).toFixed(1)}s` : "";
      row.innerHTML = `
        <span class="ranking-pos">#${idx + 1}</span>
        <img class="ranking-avatar" src="${cmd.portrait}" alt="${cmd.name}" loading="lazy" width="34" height="34">
        <div class="ranking-name">${escapeHtml(e.name)}<small>${cmd.name}（${cmd.role}）${secText ? ` · ${secText}` : ""}</small></div>
        <span class="ranking-rank-chip" style="color:${chipColor};border-color:${chipColor}">${rankChip}</span>
        <span class="ranking-score">${Number(e.total || 0).toLocaleString()} pt</span>
      `;
      list.append(row);
    });
  }

  function openRankingDialog(diff = save.difficulty, board = "s-0") {
    rankingFilter = { diff: diff === "hard" ? "hard" : "normal", board };
    if (!rankingDialog.open) rankingDialog.showModal();
    loadRankingBoard();
  }

  $("#resume-game").onclick = () => {
    const cp = loadCheckpoint();
    if (cp) resumeFromCheckpoint(cp);
  };
  $("#choose-player").onclick = openNameDialog;
  $("#open-ranking").onclick = () => openRankingDialog(save.difficulty, "s-0");
  $("#close-ranking").onclick = () => {
    rankingDialog.close();
    if (reopenOverlayAfterRanking && state && state.ended) {
      reopenOverlayAfterRanking = false;
      if (!overlay.open) overlay.showModal();
    }
  };
  rankingDialog.addEventListener("cancel", () => {
    if (reopenOverlayAfterRanking && state && state.ended) {
      reopenOverlayAfterRanking = false;
      setTimeout(() => { if (!overlay.open) overlay.showModal(); }, 0);
    }
  });
  $("#refresh-ranking").onclick = loadRankingBoard;
  $("#ranking-diff-tabs").onclick = (ev) => {
    const btn = ev.target.closest("[data-rdiff]");
    if (!btn) return;
    rankingFilter.diff = btn.dataset.rdiff;
    loadRankingBoard();
  };
  $("#ranking-board-tabs").onclick = (ev) => {
    const btn = ev.target.closest("[data-rboard]");
    if (!btn) return;
    rankingFilter.board = btn.dataset.rboard;
    loadRankingBoard();
  };
  $("#name-form").onsubmit = (ev) => {
    ev.preventDefault();
    save.playerName = sanitizeName($("#player-name-input").value);
    save.nameRegistered = true;
    persistSave();
    nameDialog.close();
    renderTitle();
  };
  $("#skip-name").onclick = () => {
    save.playerName = save.playerName || "ゲスト";
    save.nameRegistered = true;
    persistSave();
    nameDialog.close();
    renderTitle();
  };
  $("#save-now").onclick = () => {
    if (state && !state.ended) saveCheckpoint(false);
  };

  window.addEventListener("pagehide", () => {
    if (state && !state.ended && !debugSession && (state.towers.length > 0 || state.waveIndex >= 0)) {
      saveCheckpoint(true);
    }
  });

  $("#restart-stage").onclick = () => {
    if (state) startStage(state.stageIndex);
  };
  $("#sound").onclick = () => {
    save.sound = !save.sound;
    persistSave();
    syncAudioButtons();
  };
  $("#bgm").onclick = () => {
    save.music = !save.music;
    persistSave();
    syncAudioButtons();
  };
  $("#help").onclick = () => {
    const ul = document.createElement("ul");
    ul.className = "help-list";
    ul.innerHTML = `
      <li><b>地形ボーナス</b>：高台（射程+22%）・実験電源床（連射+25%）・スポットライト（火力+25%）に施設を置くと大幅強化！</li>
      <li><b>装備の耐久と修理</b>：爆弾インプ・ゴーレム・悪魔・ドラゴンは<b>装備を攻撃</b>してきます！HPが0になると大破して停止しますが、タップや「一括修理」ボタン（<kbd>R</kbd>キー）で部費を使って修理・復旧できます。ミオの必殺技でも回復可能！</li>
      <li><b>属性と相性</b>：炎・悪魔系は消火器スプレイヤーの冷却に耐性あり。チョーク砲台・テスラコイル（装甲貫通）・キャノンを組み合わせて突破しよう！</li>
      <li><b>指揮官の必殺技</b>：<kbd>Space</kbd> またはスキルボタンでカットイン発動！</li>
      <li><b>速度変更</b>：<kbd>F</kbd> キーまたは速度ボタンで <b>1x → 1.5x → 2x → 2.5x</b> を切り替えられます。</li>
    `;
    showOverlay("あそびかた", "地形と必殺技を駆使して、悪魔・ゴーレム・ドラゴンから学校を守り抜こう！", ul, [["とじる", closeOverlay, true]], false);
  };

  window.addEventListener("keydown", () => {
    if (typeof TDMusic !== "undefined") TDMusic.unlock();
  }, { passive: true });

  window.addEventListener("pointerdown", () => {
    if (typeof TDMusic !== "undefined") TDMusic.unlock();
  }, { passive: true });

  window.addEventListener("keydown", (ev) => {
    const anyModal = overlay.open || commanderDialog.open || nameDialog.open || rankingDialog.open;
    if (!state && !anyModal) {
      if (ev.key.length === 1 && /[a-z]/i.test(ev.key)) {
        debugTyped = (debugTyped + ev.key.toUpperCase()).slice(-5);
        if (debugTyped === "DEBUG") {
          debugTyped = "";
          enterDebug("all");
        }
      }
      return;
    }
    if (!state || anyModal || shell.inert) return;
    if (ev.key >= "1" && ev.key <= "6") {
      const t = TOWERS[Number(ev.key) - 1];
      if (t) {
        state.selectedTower = null;
        state.selectedBuildType = t.id;
        syncPaletteSelection();
        renderInspector();
      }
    } else if (ev.code === "Space") {
      ev.preventDefault();
      triggerCommanderSkill();
    } else if (ev.key === "Escape") {
      state.selectedTower = null;
      state.selectedBuildType = null;
      syncPaletteSelection();
      renderInspector();
    } else if (ev.key.toLowerCase() === "f") {
      $("#speed-toggle").click();
    } else if (ev.key.toLowerCase() === "p") {
      $("#pause-toggle").click();
    } else if (ev.key.toLowerCase() === "r") {
      repairAllTowers();
    }
  });

  window.__TD = {
    getState: () => state,
    startStage,
    startNextWave,
    triggerCommanderSkill,
  };

  syncAudioButtons();
  window.GameReactions?.bindVoiceButton($("#voice-toggle"));
  renderTitle();
  if (!save.nameRegistered) {
    openNameDialog();
  }
  requestAnimationFrame(loop);
})();
