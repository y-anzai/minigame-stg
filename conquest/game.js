"use strict";

(() => {
  const SAVE_KEY = "school_conquest_save_v1";
  const SPEEDS = [1, 1.5, 2, 2.5];
  const RANK_META = {
    S: { order: 4, color: "#ffd16b" },
    A: { order: 3, color: "#86d6b2" },
    B: { order: 2, color: "#7cc8ff" },
    C: { order: 1, color: "#c8bfd9" },
  };
  const RANK_BY_NUM = { 4: "S", 3: "A", 2: "B", 1: "C" };

  const CAMPAIGNS = {
    school: { key: "school", stages: STAGES, types: BASE_TYPES, levels: BASE_LEVELS, title: "校内陣取り戦", backdrop: "rooftop", analyticsId: "conquest" },
    fantasy: { key: "fantasy", stages: FANTASY_STAGES, types: FANTASY_BASE_TYPES, levels: FANTASY_WALL_LEVELS, title: "中世ファンタジー", backdrop: "citadel", analyticsId: "conquest_fantasy" },
  };

  const dom = {
    shell: document.querySelector(".shell"),
    brand: document.querySelector(".brand"),
    brandMark: document.querySelector(".brand-mark"),
    titleScreen: document.getElementById("title-screen"),
    gameScreen: document.getElementById("game-screen"),
    titleBack: document.getElementById("title-back"),
    choosePlayer: document.getElementById("choose-player"),
    openRanking: document.getElementById("open-ranking"),
    bgmBtn: document.getElementById("bgm"),
    soundBtn: document.getElementById("sound"),
    helpBtn: document.getElementById("help"),
    diffNormal: document.getElementById("diff-normal"),
    diffHard: document.getElementById("diff-hard"),
    diffNote: document.getElementById("difficulty-note"),
    startGame: document.getElementById("start-game"),
    openPvp: document.getElementById("open-pvp"),
    chooseCommander: document.getElementById("choose-commander"),
    brandSubtitle: document.getElementById("brand-subtitle"),
    campaignSummary: document.getElementById("campaign-summary"),
    campaignButtons: Array.from(document.querySelectorAll(".campaign-btn")),
    titleIllustration: document.querySelector(".title-illustration"),
    titleCommanderCard: document.getElementById("title-commander-card"),
    titleCommanderImg: document.getElementById("title-commander-img"),
    titleCommanderName: document.getElementById("title-commander-name"),
    titleCommanderPassive: document.getElementById("title-commander-passive"),
    titleEquippedSkill: document.getElementById("title-equipped-skill"),
    stageListHeading: document.getElementById("stage-list-heading"),
    titleStageList: document.getElementById("title-stage-list"),

    stageNumber: document.getElementById("stage-number"),
    stageTitle: document.getElementById("stage-title"),
    diffBadge: document.getElementById("difficulty-badge"),
    pvpBadge: document.getElementById("pvp-badge"),
    debugMenuBtn: document.getElementById("debug-menu"),
    speedToggle: document.getElementById("speed-toggle"),
    pauseToggle: document.getElementById("pause-toggle"),
    restartStage: document.getElementById("restart-stage"),

    pvpBanner: document.getElementById("pvp-banner"),
    pvpP1Label: document.getElementById("pvp-p1-label"),
    pvpModeLabel: document.getElementById("pvp-mode-label"),
    pvpP2Label: document.getElementById("pvp-p2-label"),
    p2LocalBar: document.getElementById("p2-local-bar"),
    p2SkillBtn: document.getElementById("p2-skill-btn"),
    p2SkillCd: document.getElementById("p2-skill-cd"),
    p2UpgradeBtn: document.getElementById("p2-upgrade-btn"),
    p2TrainBtn: document.getElementById("p2-train-btn"),
    p2TroopStrip: document.getElementById("p2-troop-strip"),

    powerBar: document.getElementById("power-bar"),
    powerLegend: document.getElementById("power-legend"),
    canvas: document.getElementById("map"),
    comboBadge: document.getElementById("combo-badge"),
    comboNum: document.getElementById("combo-num"),
    skillCutin: document.getElementById("skill-cutin"),
    cutinImg: document.getElementById("cutin-img"),
    cutinLabel: document.getElementById("cutin-label"),
    cutinTitle: document.getElementById("cutin-title"),
    toast: document.getElementById("toast"),

    ratioBtns: Array.from(document.querySelectorAll(".ratio-btn")),
    troopPanel: document.getElementById("troop-panel"),
    troopPicker: document.getElementById("troop-picker"),
    troopMatchup: document.getElementById("troop-matchup"),
    dragonStatus: document.getElementById("dragon-status"),
    allAttackBtn: document.getElementById("all-attack-btn"),
    upgradeSelectedBtn: document.getElementById("upgrade-selected-btn"),
    trainSelectedBtn: document.getElementById("train-selected-btn"),
    stageHint: document.getElementById("stage-hint"),

    hudCommanderImg: document.getElementById("hud-commander-img"),
    hudCommanderName: document.getElementById("hud-commander-name"),
    hudCommanderRole: document.getElementById("hud-commander-role"),
    hudCommanderPassive: document.getElementById("hud-commander-passive"),
    commanderSkillBtn: document.getElementById("commander-skill"),
    skillName: document.getElementById("skill-name"),
    skillCd: document.getElementById("skill-cd"),
    skillDesc: document.getElementById("skill-desc"),

    statTime: document.getElementById("stat-time"),
    statBases: document.getElementById("stat-bases"),
    statTroops: document.getElementById("stat-troops"),
    statCaptures: document.getElementById("stat-captures"),
    statEnemies: document.getElementById("stat-enemies"),
    inspectorTitle: document.getElementById("inspector-title"),
    inspectorPortrait: document.getElementById("inspector-portrait"),
    inspectorHint: document.getElementById("inspector-hint"),
    inspectorBody: document.getElementById("inspector-body"),

    nameModal: document.getElementById("name-modal"),
    closeNameModal: document.getElementById("close-name-modal"),
    nameForm: document.getElementById("name-form"),
    playerNameInput: document.getElementById("player-name-input"),

    rankingModal: document.getElementById("ranking-modal"),
    closeRankingModal: document.getElementById("close-ranking-modal"),
    rankingCampaignTabs: document.getElementById("ranking-campaign-tabs"),
    rankingDiffTabs: document.getElementById("ranking-diff-tabs"),
    rankingBoardTabs: document.getElementById("ranking-board-tabs"),
    rankingStatus: document.getElementById("ranking-status"),
    rankingEditName: document.getElementById("ranking-edit-name"),
    rankingList: document.getElementById("ranking-list"),

    pvpModal: document.getElementById("pvp-modal"),
    closePvpModal: document.getElementById("close-pvp-modal"),
    pvpModeTabs: document.getElementById("pvp-mode-tabs"),
    pvpStageConfig: document.getElementById("pvp-stage-config"),
    pvpCampaignSelect: document.getElementById("pvp-campaign-select"),
    pvpStageSelect: document.getElementById("pvp-stage-select"),
    pvpCpuChaos: document.getElementById("pvp-cpu-chaos"),
    pvpOnlinePanel: document.getElementById("pvp-online-panel"),
    pvpLocalPanel: document.getElementById("pvp-local-panel"),
    pvpHostBtn: document.getElementById("pvp-host-btn"),
    pvpHostLobby: document.getElementById("pvp-host-lobby"),
    pvpRoomCode: document.getElementById("pvp-room-code"),
    pvpCopyUrl: document.getElementById("pvp-copy-url"),
    pvpCopyCode: document.getElementById("pvp-copy-code"),
    pvpLeaveBtn: document.getElementById("pvp-leave-btn"),
    pvpHostStatus: document.getElementById("pvp-host-status"),
    pvpStartOnlineBtn: document.getElementById("pvp-start-online-btn"),
    pvpJoinCode: document.getElementById("pvp-join-code"),
    pvpJoinBtn: document.getElementById("pvp-join-btn"),
    pvpGuestStatus: document.getElementById("pvp-guest-status"),
    pvpP1Cmd: document.getElementById("pvp-p1-cmd"),
    pvpP2Cmd: document.getElementById("pvp-p2-cmd"),
    pvpStartLocalBtn: document.getElementById("pvp-start-local-btn"),

    commanderModal: document.getElementById("commander-modal"),
    closeCommanderModal: document.getElementById("close-commander-modal"),
    commanderList: document.getElementById("commander-list"),
    commanderModalGuide: document.getElementById("commander-modal-guide"),
    helpModal: document.getElementById("help-modal"),
    schoolHelp: document.getElementById("school-help"),
    fantasyHelp: document.getElementById("fantasy-help"),
    closeHelpModal: document.getElementById("close-help-modal"),
    resultModal: document.getElementById("result-modal"),
    resultBadge: document.getElementById("result-badge"),
    resultTitle: document.getElementById("result-title"),
    resultSummary: document.getElementById("result-summary"),
    resultStats: document.getElementById("result-stats"),
    resultRankStatus: document.getElementById("result-rank-status"),
    resultNext: document.getElementById("result-next"),
    resultRetry: document.getElementById("result-retry"),
    resultRankingBtn: document.getElementById("result-ranking-btn"),
    resultTitleBtn: document.getElementById("result-title-btn"),

    debugModal: document.getElementById("debug-modal"),
    closeDebugModal: document.getElementById("close-debug-modal"),
    debugAddTroops: document.getElementById("debug-add-troops"),
    debugFillSkill: document.getElementById("debug-fill-skill"),
    debugUnlockAll: document.getElementById("debug-unlock-all"),
    debugExit: document.getElementById("debug-exit"),
    debugStageList: document.getElementById("debug-stage-list"),
  };

  const ctx = dom.canvas.getContext("2d");
  function fitMapCanvas() {
    const cssWidth = dom.canvas.clientWidth;
    const cssHeight = dom.canvas.clientHeight;
    if (!cssWidth || !cssHeight) return;
    const density = window.devicePixelRatio || 1;
    const scale = Math.min(3, Math.max(1, Math.ceil(Math.max(cssWidth / CQ_WIDTH, cssHeight / CQ_HEIGHT) * density * 4) / 4));
    const width = Math.round(CQ_WIDTH * scale);
    const height = Math.round(CQ_HEIGHT * scale);
    if (dom.canvas.width === width && dom.canvas.height === height) return;
    dom.canvas.width = width;
    dom.canvas.height = height;
    ctx.setTransform(width / CQ_WIDTH, 0, 0, height / CQ_HEIGHT, 0, 0);
  }
  if (typeof ResizeObserver === "function") new ResizeObserver(fitMapCanvas).observe(dom.canvas);
  window.addEventListener("resize", fitMapCanvas, { passive: true });
  const stageBackdrops = new Map();

  // --- Audio SE ---
  let seEnabled = true;
  let seCtx = null;
  let clashNoise;
  let nextClashTime = 0;

  function connectMapSound(node, x) {
    if (!Number.isFinite(x) || typeof seCtx.createStereoPanner !== "function") {
      node.connect(seCtx.destination);
      return;
    }
    const panner = seCtx.createStereoPanner();
    panner.pan.value = Math.max(-.76, Math.min(.76, (x / CQ_WIDTH * 2 - 1) * .84));
    node.connect(panner).connect(seCtx.destination);
  }

  function playTone(freq, dur, type = "triangle", vol = 0.11, slide = null, cutoff = 3200, x) {
    if (!seEnabled) return;
    if (!seCtx && (window.AudioContext || window.webkitAudioContext)) {
      seCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (!seCtx) return;
    if (seCtx.state === "suspended") seCtx.resume().catch(() => {});
    const now = seCtx.currentTime;
    const osc = seCtx.createOscillator();
    const filter = seCtx.createBiquadFilter();
    const gain = seCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), now + dur);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.014, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(filter).connect(gain);
    connectMapSound(gain, x);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playClash(x, scale, metallic) {
    if (!seEnabled || performance.now() < nextClashTime) return;
    nextClashTime = performance.now() + 75;
    const weight = Math.min(1, Math.max(.3, Math.sqrt(scale / 22)));
    playTone(metallic ? 420 : 195, .085, "triangle", .075 * weight, metallic ? 245 : 75, 1600, x);
    if (!seCtx || seCtx.state !== "running") return;
    if (!clashNoise) {
      clashNoise = seCtx.createBuffer(1, Math.round(seCtx.sampleRate * .12), seCtx.sampleRate);
      const samples = clashNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const noise = seCtx.createBufferSource();
    const material = seCtx.createBiquadFilter();
    const envelope = seCtx.createGain();
    const now = seCtx.currentTime;
    noise.buffer = clashNoise;
    material.type = "bandpass";
    material.frequency.value = metallic ? 2550 : 850;
    material.Q.value = metallic ? 1.8 : .72;
    envelope.gain.setValueAtTime(.065 * weight, now);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + (metallic ? .09 : .052));
    noise.connect(material).connect(envelope);
    connectMapSound(envelope, x);
    noise.start();
  }

  const SE = {
    send() {
      playTone(390, 0.075, "triangle", 0.085, 580, 2600);
      setTimeout(() => playTone(620, 0.06, "sine", 0.05, 760, 3000), 25);
    },
    capture(combo) {
      const base = 440 * Math.pow(1.06, Math.min(combo, 8));
      playTone(base, 0.13, "triangle", 0.12, null, 3400);
      setTimeout(() => playTone(base * 1.25, 0.16, "triangle", 0.12, null, 3600), 55);
      setTimeout(() => playTone(base * 1.5, 0.22, "sine", 0.13, null, 4000), 115);
    },
    lost() {
      playTone(240, 0.2, "triangle", 0.12, 110, 1100);
      setTimeout(() => playTone(160, 0.18, "sawtooth", 0.06, 90, 900), 45);
    },
    upgrade(lvl) {
      const notes = lvl >= 3 ? [523, 659, 784, 1046, 1318] : [440, 554, 659, 880];
      notes.forEach((n, i) => setTimeout(() => playTone(n, 0.16, "sine", 0.11, null, 3800), i * 55));
    },
    skill() {
      [440, 554, 659, 880, 1108].forEach((n, i) => setTimeout(() => playTone(n, 0.2, "triangle", 0.11, null, 3600), i * 45));
    },
    dragon(element) {
      if (element === "ice") {
        [880, 1175, 1397].forEach((n, i) => setTimeout(() => playTone(n, 0.22, "sine", 0.11, n * 0.72, 4200), i * 55));
      } else if (element === "storm") {
        [740, 988, 1480].forEach((n, i) => setTimeout(() => playTone(n, 0.14, "sawtooth", 0.09, n * 1.15, 3600), i * 40));
      } else {
        [220, 330, 440].forEach((n, i) => setTimeout(() => playTone(n, 0.24, "sawtooth", 0.1, n * 0.75, 2200), i * 55));
      }
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((n, i) => setTimeout(() => playTone(n, 0.24, "triangle", 0.13, null, 3800), i * 85));
    },
    lose() {
      [330, 294, 262, 196].forEach((n, i) => setTimeout(() => playTone(n, 0.24, "triangle", 0.1, null, 1400), i * 110));
    },
  };

  // --- Save Data ---
  function readProgress(raw) {
    return {
      unlocked: Math.max(1, Math.trunc(Number(raw?.unlocked)) || 1),
      cleared: raw?.cleared && typeof raw.cleared === "object" ? raw.cleared : {},
    };
  }

  function loadSave() {
    let raw;
    try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); } catch {}
    return {
      ...readProgress(raw),
      fantasy: readProgress(raw?.fantasy),
      fantasySkills: COMMANDERS.map((cmd) => (raw?.fantasySkills?.[cmd.id] === 1 ? 1 : 0)),
      campaign: raw?.campaign === "fantasy" ? "fantasy" : "school",
      commanderId: Number.isInteger(raw?.commanderId) ? raw.commanderId : 0,
      difficulty: raw?.difficulty === "hard" ? "hard" : "normal",
      playerName: cleanName(raw?.playerName) || "ゲスト",
      localBoards: raw?.localBoards && typeof raw.localBoards === "object" ? raw.localBoards : {},
    };
  }
  function cleanName(val) {
    return String(val || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
  }
  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  let save = loadSave();
  const schoolSummary = dom.campaignSummary.innerHTML;
  const schoolMark = dom.brandMark.textContent;

  function campaignProgress(campaign) {
    return campaign === CAMPAIGNS.fantasy ? save.fantasy : save;
  }
  function persistSave() {
    if (debugMode) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
  }

  // --- Runtime State ---
  let debugMode = false;
  let debugBuffer = "";
  let brandTapCount = 0;
  let brandTapTimer = null;

  let currentStageIndex = 0;
  let speedIndex = 0;
  let paused = false;
  let sendRatio = 0.5;
  let selectedTroop = "infantry";
  let p2SelectedTroop = "infantry";
  let allAttackMode = false;

  let game = null;
  let rafId = null;
  let lastFrame = 0;
  let toastTimer = null;
  let cutinTimer = null;

  // Multi-touch pointer tracking (supports Solo, Online PvP, and Local 2P simultaneous drag!)
  const activeDrags = new Map(); // pointerId -> { owner, selectedIds, startBaseId, startPt, moved, prevSelected, pointer, hoverBaseId }
  let selectedByOwner = { 1: null, 2: null };
  let hoverBaseId = null;
  let lastTapByOwner = { 1: { id: null, time: 0 }, 2: { id: null, time: 0 } };

  // Ranking filter state
  let rankingFilter = { campaign: save.campaign, diff: save.difficulty, board: "all" };

  // Online PvP lobby state & session persistence (survives browser reloads)
  const PVP_SESSION_KEY = "scq_pvp_session_v1";
  let pvpLobby = {
    mode: "online", // "online" | "local"
    role: null,     // "host" | "guest" | null
    roomCode: "",
    guestInfo: null, // { name, commanderId, skillSlot }
    hostInfo: null,  // { name, commanderId, skillSlot, campaign, stageIndex, cpuChaos }
    reconnectTimer: null,
    helloRetryTimer: null,
  };

  function savePvpSession(data) {
    try { sessionStorage.setItem(PVP_SESSION_KEY, JSON.stringify({ ...data, savedAt: Date.now() })); } catch {}
  }

  function loadPvpSession() {
    try {
      const raw = JSON.parse(sessionStorage.getItem(PVP_SESSION_KEY) || "null");
      if (!raw || !raw.role || !raw.roomCode) return null;
      if (Date.now() - (raw.savedAt || 0) > 1000 * 60 * 30) {
        sessionStorage.removeItem(PVP_SESSION_KEY);
        return null;
      }
      return raw;
    } catch {
      return null;
    }
  }

  function clearPvpSession() {
    if (pvpLobby.reconnectTimer) { clearTimeout(pvpLobby.reconnectTimer); pvpLobby.reconnectTimer = null; }
    if (pvpLobby.helloRetryTimer) { clearTimeout(pvpLobby.helloRetryTimer); pvpLobby.helloRetryTimer = null; }
    try { sessionStorage.removeItem(PVP_SESSION_KEY); } catch {}
  }

  function getCommander(id = save.commanderId) {
    return COMMANDERS[id] || COMMANDERS[0];
  }

  function commanderSkill(cmd, fantasy, slot = save.fantasySkills[cmd.id]) {
    if (fantasy && slot === 1) return { ...FANTASY_ALTERNATE_SKILLS[cmd.id], alternate: true };
    return {
      name: fantasy ? FANTASY_SKILL_NAMES[cmd.id] : cmd.skillName,
      description: fantasy ? cmd.skillDesc.replaceAll("放送塔", "弓塔") : cmd.skillDesc,
      cooldown: cmd.skillCooldown,
      alternate: false,
    };
  }

  function localOwner() {
    return game?.pvp?.localOwner ?? 1;
  }

  function getPlayerState(owner) {
    return game?.players?.[owner] || null;
  }

  function classicSkillActive(owner, id) {
    const p = getPlayerState(owner);
    return Boolean(p && p.skillActiveTimer > 0 && p.cmd.id === id && !p.skill.alternate);
  }

  function alternateSkillActive(owner) {
    const p = getPlayerState(owner);
    return p && p.skillActiveTimer > 0 && p.skill.alternate ? p.skill : null;
  }

  function enemyHasClassicSkill(victimOwner, id) {
    if (!game) return false;
    for (const [k, p] of Object.entries(game.players)) {
      if (Number(k) !== victimOwner && p.skillActiveTimer > 0 && p.cmd.id === id && !p.skill.alternate) return true;
    }
    return false;
  }

  function enemyAlternateSkill(victimOwner) {
    if (!game) return null;
    for (const [k, p] of Object.entries(game.players)) {
      if (Number(k) !== victimOwner && p.skillActiveTimer > 0 && p.skill.alternate) return p.skill;
    }
    return null;
  }

  function showToast(msg, ms = 1900) {
    dom.toast.textContent = msg;
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { dom.toast.hidden = true; }, ms);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  // --- Title & Modals ---
  function renderTitle() {
    const cmd = getCommander();
    const campaign = CAMPAIGNS[save.campaign];
    const isFantasy = save.campaign === "fantasy";
    const progress = campaignProgress(campaign);
    dom.shell.dataset.campaign = save.campaign;
    dom.brandSubtitle.textContent = campaign.title;
    dom.choosePlayer.textContent = `👤 ${save.playerName}`;
    CQMusic.setCampaign(isFantasy);
    if (isFantasy) {
      FantasyArt.preload();
      if (!dom.brandMark.firstElementChild) {
        const crest = document.createElement("img");
        crest.src = FantasyArt.assetPath("dragon");
        crest.alt = "";
        crest.className = "brand-crest";
        dom.brandMark.replaceChildren(crest);
      }
    } else {
      dom.brandMark.textContent = schoolMark;
    }
    dom.schoolHelp.hidden = isFantasy;
    dom.fantasyHelp.hidden = !isFantasy;
    dom.titleIllustration.src = `assets/${campaign.backdrop}.webp`;
    for (const button of dom.campaignButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.campaign === save.campaign));
    }
    dom.campaignSummary.innerHTML = isFantasy
      ? "5人の指揮官と全8戦場へ。炎竜・氷竜・雷竜の3属性ドラゴン、城壁強化、兵種相性で王城を制覇せよ！"
      : schoolSummary;
    dom.titleCommanderImg.src = cmd.portrait;
    dom.titleCommanderName.textContent = `${cmd.name}（${cmd.role}）`;
    dom.titleCommanderPassive.textContent = isFantasy ? cmd.passiveDesc.replaceAll("放送塔", "弓塔") : cmd.passiveDesc;
    dom.titleEquippedSkill.hidden = !isFantasy;
    if (isFantasy) dom.titleEquippedSkill.textContent = `必殺技 ${commanderSkill(cmd, true).name}`;
    dom.chooseCommander.textContent = isFantasy ? "指揮官・必殺技" : "指揮官を選ぶ";
    dom.stageListHeading.textContent = `アーケード・ステージ選択（全${campaign.stages.length}面・最大4勢力乱戦）`;

    dom.diffNormal.classList.toggle("active", save.difficulty === "normal");
    dom.diffHard.classList.toggle("active", save.difficulty === "hard");
    dom.diffNote.textContent = save.difficulty === "hard"
      ? "HARDではCPUの行動間隔が短くなり、兵力の補充が速まります（スコア 1.35倍！）。"
      : `全${campaign.stages.length}ステージ。クリアすると次の戦場が開き、全国ランキングに記録されます。`;

    dom.titleStageList.innerHTML = "";
    const maxUnlocked = debugMode ? campaign.stages.length : progress.unlocked;
    campaign.stages.forEach((st, idx) => {
      const unlocked = idx + 1 <= maxUnlocked;
      const clearInfo = progress.cleared[st.id];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-card" + (unlocked ? "" : " locked");
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <div class="stage-card-top">
          <span>STAGE ${st.code}</span>
          <span>${clearInfo ? `🏆 ${clearInfo.rank || "CLEAR"}` : unlocked ? "挑戦可能" : "🔒 未解放"}</span>
        </div>
        <strong>${st.name}</strong>
        <small>${st.subtitle}</small>
        <div class="stage-meta">
          <span class="stage-pill">${st.enemyCount + 1}勢力</span>
          <span class="stage-pill">${st.bases.length}拠点</span>
          ${clearInfo ? `<span class="stage-pill cleared">BEST ${formatTime(clearInfo.bestTime)}</span>` : ""}
        </div>
      `;
      btn.addEventListener("click", () => startStage(idx));
      dom.titleStageList.appendChild(btn);
    });
  }

  function updateTroopPicker() {
    const troop = FANTASY_TROOPS[selectedTroop] || FANTASY_TROOPS.infantry;
    const matchups = Object.keys(FANTASY_TROOPS);
    const strong = matchups.filter((id) => fantasyMatchup(selectedTroop, id) > 1.01).map((id) => FANTASY_TROOPS[id].name).join("・");
    const weak = matchups.filter((id) => fantasyMatchup(selectedTroop, id) < 0.99).map((id) => FANTASY_TROOPS[id].name).join("・");
    const dragonSelected = isDragonTroop(selectedTroop);
    for (const button of dom.troopPicker.children) {
      button.setAttribute("aria-pressed", String(button.dataset.troop === selectedTroop));
    }
    for (const button of dom.ratioBtns) button.disabled = dragonSelected;
    dom.troopMatchup.innerHTML = `<strong>${strong || "なし"}に有利</strong> ・ ${weak || "なし"}に不利<br>${troop.detail}`;
    updateDragonStatus();
  }

  function renderCommanderModal() {
    dom.commanderList.innerHTML = "";
    const fantasy = save.campaign === "fantasy";
    dom.commanderModalGuide.textContent = fantasy
      ? "使いたい必殺技を選ぶと、その指揮官と技を編成します。出撃後は Space またはスキルボタンで発動できます。"
      : "指揮官ごとにパッシブ特性と必殺スキル（Space / タップ発動）が異なります。";
    COMMANDERS.forEach((cmd) => {
      const card = document.createElement(fantasy ? "article" : "button");
      card.className = "commander-option" + (cmd.id === save.commanderId ? " selected" : "");
      card.innerHTML = `
        <div class="commander-option-top">
          <img src="${cmd.portrait}" alt="${cmd.name}">
          <div>
            <strong>${cmd.name}</strong>
            <div class="role-tag" style="margin-top:2px;display:inline-block">${cmd.role}</div>
          </div>
        </div>
        <p><strong>特性：</strong>${fantasy ? cmd.passiveDesc.replaceAll("放送塔", "弓塔") : cmd.passiveDesc}</p>
      `;
      function choose(slot) {
        save.commanderId = cmd.id;
        if (fantasy) save.fantasySkills[cmd.id] = slot;
        persistSave();
        renderTitle();
        dom.commanderModal.hidden = true;
        dom.chooseCommander.focus();
        window.GameReactions?.preview(`hero-${cmd.id}`, document.body);
      }
      if (fantasy) {
        const skills = document.createElement("div");
        skills.className = "commander-skills";
        for (const slot of [0, 1]) {
          const skill = commanderSkill(cmd, true, slot);
          const button = document.createElement("button");
          button.type = "button";
          button.className = "button commander-skill-choice";
          button.setAttribute("aria-pressed", String(cmd.id === save.commanderId && slot === save.fantasySkills[cmd.id]));
          button.innerHTML = `<strong>${skill.name}</strong><small>${skill.description}</small>`;
          button.addEventListener("click", () => choose(slot));
          skills.append(button);
        }
        card.append(skills);
      } else {
        card.type = "button";
        card.insertAdjacentHTML("beforeend", `<p><span class="skill-tag">必殺：${cmd.skillName}</span><br>${cmd.skillDesc}</p>`);
        card.addEventListener("click", () => choose(0));
      }
      dom.commanderList.appendChild(card);
    });
  }

  function openTitle(leaveOnline = true) {
    paused = false;
    window.GameReactions?.clear();
    if (isLandscapeActive()) setLandscapeMode(false);
    if (document.documentElement.dataset.immersive === "true") setFullscreenMode(false);
    if (leaveOnline && game?.pvp && game.pvp.mode !== "local") {
      clearPvpSession();
      window.ConquestPvp?.cleanup(true);
      resetPvpLobbyUi();
    }
    game = null;
    activeDrags.clear();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    dom.shell.dataset.screen = "title";
    dom.titleScreen.hidden = false;
    dom.gameScreen.hidden = true;
    dom.titleBack.hidden = true;
    dom.resultModal.hidden = true;
    CQMusic.setState({ intensity: "calm", stageIndex: 0, skillActive: false });
    renderTitle();
  }

  // --- Stage Initialization (Solo & PvP) ---
  function startStage(stageIdx, pvpConfig = null) {
    const campaignKey = pvpConfig?.campaign || save.campaign;
    const campaign = CAMPAIGNS[campaignKey] || CAMPAIGNS.school;
    const fantasy = campaign === CAMPAIGNS.fantasy;
    currentStageIndex = Math.max(0, Math.min(campaign.stages.length - 1, stageIdx));
    const st = campaign.stages[currentStageIndex];
    const isPvp = Boolean(pvpConfig);
    const isHard = !isPvp && save.difficulty === "hard";

    let backdrop = stageBackdrops.get(st.theme);
    if (!backdrop || (backdrop.complete && !backdrop.naturalWidth)) {
      backdrop = new Image();
      backdrop.src = `assets/${st.theme}.webp`;
      stageBackdrops.set(st.theme, backdrop);
    }

    // Build player states
    const p1Cmd = getCommander(pvpConfig ? pvpConfig.p1CmdId : save.commanderId);
    const p1SkillSlot = pvpConfig ? (pvpConfig.p1SkillSlot || 0) : save.fantasySkills[p1Cmd.id];
    const p1Skill = commanderSkill(p1Cmd, fantasy, p1SkillSlot);
    const players = {
      1: {
        owner: 1,
        name: pvpConfig ? (pvpConfig.p1Name || "P1 蒼軍") : save.playerName,
        cmd: p1Cmd,
        skill: p1Skill,
        skillCooldown: p1Skill.cooldown * 0.45,
        skillActiveTimer: 0,
        captures: 0,
        combo: 0,
        maxCombo: 0,
        lostBases: 0,
        advantageHits: 0,
        dragonUsed: false,
        comboTimer: 0,
      },
    };
    if (isPvp) {
      const p2Cmd = getCommander(pvpConfig.p2CmdId ?? 1);
      const p2SkillSlot = pvpConfig.p2SkillSlot || 0;
      const p2Skill = commanderSkill(p2Cmd, fantasy, p2SkillSlot);
      players[2] = {
        owner: 2,
        name: pvpConfig.p2Name || "P2 紅軍",
        cmd: p2Cmd,
        skill: p2Skill,
        skillCooldown: p2Skill.cooldown * 0.45,
        skillActiveTimer: 0,
        captures: 0,
        combo: 0,
        maxCombo: 0,
        lostBases: 0,
        advantageHits: 0,
        dragonUsed: false,
        comboTimer: 0,
      };
    }

    const bases = st.bases.map((b) => {
      const t = campaign.types[b.type];
      let owner = b.owner;
      // In PvP without CPU Chaos, turn faction 3 & 4 into neutral strongholds for fair 1v1
      if (isPvp && !pvpConfig.cpuChaos && owner > 2) owner = 0;
      let startPop = b.pop;
      if (owner === 1) startPop = b.pop + players[1].cmd.bonuses.startBonus;
      else if (owner === 2 && players[2]) startPop = b.pop + players[2].cmd.bonuses.startBonus;
      else if (owner > 1 && isHard) startPop = Math.round(b.pop * 1.15);
      else if (isPvp && !pvpConfig.cpuChaos && b.owner > 2) startPop = Math.min(20, Math.round(b.pop * 0.5));
      return {
        id: b.id,
        x: b.x,
        y: b.y,
        owner,
        type: b.type,
        name: b.name,
        radius: t.radius,
        pop: startPop,
        garrison: b.garrison || FANTASY_GARRISONS[b.type],
        level: 1,
        training: 1,
        pulse: 0,
        hitFlash: 0,
        frozenTimer: 0,
        turretTimer: 0.4 + Math.random() * 0.4,
      };
    });

    // Ensure P2 has at least one base in PvP
    if (isPvp && !bases.some((b) => b.owner === 2)) {
      const farthest = [...bases].sort((a, b) => b.x - a.x)[0];
      if (farthest && farthest.owner !== 1) {
        farthest.owner = 2;
        farthest.pop = 36 + players[2].cmd.bonuses.startBonus;
      }
    }

    const aiTimers = {};
    for (let f = 2; f <= 4; f++) {
      aiTimers[f] = (st.aiInterval * (isHard ? 0.78 : 1)) * (0.65 + Math.random() * 0.5);
    }

    game = {
      stage: st,
      campaign,
      fantasy,
      pvp: pvpConfig,
      players,
      debug: debugMode && !isPvp,
      backdrop,
      stageIndex: currentStageIndex,
      isHard,
      elapsed: 0,
      over: false,
      victory: false,
      winnerOwner: 0,
      bases,
      squads: [],
      particles: [],
      rings: [],
      beams: [],
      popups: [],
      shake: 0,
      flashTimer: 0,
      flashColor: "#ffffff",
      aiTimers,
      hudTick: 0,
      syncTick: 0,
    };

    paused = false;
    if (isPvp && pvpConfig.mode !== "local") speedIndex = 0; // online PvP locked to 1x
    allAttackMode = false;
    selectedByOwner = { 1: null, 2: null };
    activeDrags.clear();
    hoverBaseId = null;
    lastTapByOwner = { 1: { id: null, time: 0 }, 2: { id: null, time: 0 } };
    if (selectedTroop === "dragon") selectedTroop = "fire_dragon";

    dom.shell.dataset.screen = "game";
    dom.shell.dataset.campaign = campaign.key;
    dom.titleScreen.hidden = true;
    dom.gameScreen.hidden = false;
    fitMapCanvas();
    dom.titleBack.hidden = false;
    dom.resultModal.hidden = true;
    dom.debugMenuBtn.hidden = !debugMode || isPvp;

    dom.stageNumber.textContent = st.code;
    dom.stageTitle.textContent = st.name;
    dom.diffBadge.hidden = !isHard;
    dom.pvpBadge.hidden = !isPvp;
    dom.pvpBadge.textContent = !isPvp ? "" : pvpConfig.mode === "local" ? "LOCAL 2P" : pvpConfig.localOwner === 1 ? "ONLINE P1(蒼)" : "ONLINE P2(紅)";
    dom.speedToggle.hidden = isPvp && pvpConfig.mode !== "local";
    dom.pauseToggle.hidden = isPvp && pvpConfig.mode !== "local";
    dom.restartStage.hidden = isPvp && pvpConfig.mode === "online-guest";

    dom.pvpBanner.hidden = !isPvp;
    if (isPvp) {
      dom.pvpP1Label.textContent = `🔵 ${players[1].name}（${players[1].cmd.name}）`;
      dom.pvpP2Label.textContent = `🔴 ${players[2].name}（${players[2].cmd.name}）`;
      dom.pvpModeLabel.textContent = pvpConfig.cpuChaos ? "乱戦 VS" : "1 vs 1";
    }
    dom.p2LocalBar.hidden = !(isPvp && pvpConfig.mode === "local");
    dom.p2TrainBtn.hidden = !fantasy;
    dom.p2TroopStrip.hidden = !fantasy;
    if (isPvp && pvpConfig.mode === "local" && fantasy) renderP2TroopStrip();

    dom.stageHint.textContent = isPvp
      ? (pvpConfig.mode === "local"
          ? "同じ端末で2人同時タッチ操作！P1は蒼拠点、P2は紅拠点をドラッグして奪い合おう。"
          : `オンライン対戦中！あなたは ${pvpConfig.localOwner === 1 ? "🔵 蒼軍（P1）" : "🔴 紅軍（P2）"} を操作します。`)
      : st.hint;

    dom.canvas.setAttribute("aria-label", `${campaign.title}のマップ。自拠点から敵・中立・味方拠点へドラッグして出撃できます。`);
    dom.trainSelectedBtn.hidden = !fantasy;
    dom.troopPanel.hidden = !fantasy;
    if (fantasy) {
      FantasyArt.preload();
      updateTroopPicker();
    } else {
      for (const button of dom.ratioBtns) button.disabled = false;
    }
    dom.inspectorHint.textContent = fantasy ? "自拠点を選んで強化" : "ダブルタップで強化";
    dom.pauseToggle.setAttribute("aria-pressed", "false");
    dom.pauseToggle.textContent = "一時停止";
    dom.allAttackBtn.classList.remove("active");
    dom.comboBadge.hidden = true;

    updateCommanderHud();
    updateSpeedButton();
    updateHud(true);

    CQMusic.setCampaign(fantasy);
    CQMusic.unlock();
    CQMusic.setState({ intensity: "skirmish", stageIndex: currentStageIndex, skillActive: false });
    window.GameReactions?.clear();
    const rxHost = dom.canvas.parentElement;
    const meState = getPlayerState(localOwner()) || players[1];
    if (meState) {
      window.GameReactions?.show({
        container: rxHost,
        speakerId: `hero-${meState.cmd.id}`,
        situation: "start",
        mood: "calm",
        slot: "player",
        fantasy,
      });
    }
    if (!isPvp) {
      const cpuOwners = [2, 3, 4].filter((o) => bases.some((b) => b.owner === o));
      if (cpuOwners.length) {
        const leadCpu = cpuOwners[0];
        setTimeout(() => {
          if (!game || game.over) return;
          window.GameReactions?.show({
            container: rxHost,
            speakerId: `cpu-${leadCpu}`,
            situation: "start",
            mood: "smug",
            slot: "enemy",
            fantasy,
          });
        }, 2300);
      }
    }

    lastFrame = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
    if (!game.debug && !isPvp) {
      window.MinigameAnalytics?.trackStage("stage_start", campaign.analyticsId, currentStageIndex + 1, {
        difficulty: game.isHard ? "hard" : "normal",
      });
      window.MinigameStats?.recordPlay("conquest");
    } else if (isPvp && pvpConfig.mode !== "online-guest") {
      window.MinigameStats?.recordPlay("conquest");
    }
  }

  function renderP2TroopStrip() {
    dom.p2TroopStrip.innerHTML = "";
    for (const [id, troop] of Object.entries(FANTASY_TROOPS)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "p2-troop-btn";
      btn.dataset.troop = id;
      btn.textContent = troop.short || troop.name.slice(0, 2);
      btn.setAttribute("aria-pressed", String(p2SelectedTroop === id));
      btn.addEventListener("click", () => {
        p2SelectedTroop = id;
        for (const el of dom.p2TroopStrip.children) {
          el.setAttribute("aria-pressed", String(el.dataset.troop === p2SelectedTroop));
        }
      });
      dom.p2TroopStrip.append(btn);
    }
  }

  function updateCommanderHud() {
    const me = getPlayerState(localOwner()) || getPlayerState(1);
    if (!me) return;
    dom.hudCommanderImg.src = me.cmd.portrait;
    dom.hudCommanderName.textContent = me.cmd.name;
    dom.hudCommanderRole.textContent = me.cmd.role;
    dom.hudCommanderPassive.textContent = game.fantasy ? me.cmd.passiveDesc.replaceAll("放送塔", "弓塔") : me.cmd.passiveDesc;
    dom.skillName.textContent = me.skill.name;
    dom.skillDesc.textContent = me.skill.description;
  }

  function updateSpeedButton() {
    dom.speedToggle.textContent = `${SPEEDS[speedIndex]}x`;
  }

  // --- Base Stats Helpers ---
  function getBaseLevelInfo(base) {
    return game.campaign.levels[base.level - 1];
  }

  function getBaseMaxPop(base) {
    const t = game.campaign.types[base.type];
    const lv = getBaseLevelInfo(base);
    return Math.round(t.maxPop * lv.maxMul);
  }

  function discountedCost(base, cost) {
    if (cost === null) return null;
    const p = getPlayerState(base.owner);
    const multiplier = p ? 1 - p.cmd.bonuses.upgradeDiscount : 1;
    return Math.max(10, Math.round(cost * multiplier));
  }

  function getBaseUpgradeCost(base) {
    return discountedCost(base, getBaseLevelInfo(base).upgradeCost);
  }

  function getTrainingCost(base) {
    return discountedCost(base, FANTASY_TRAINING[base.training - 1].upgradeCost);
  }

  function trainBase(base) {
    if (!game.fantasy || !base || base.owner === 0) return false;
    const cost = getTrainingCost(base);
    if (cost === null || base.pop < cost + 2) return false;
    base.pop -= cost;
    base.training += 1;
    base.pulse = 0.85;
    const faction = FACTIONS[base.owner];
    spawnRing(base.x, base.y, base.radius * 1.9, faction.light);
    if (getPlayerState(base.owner)) {
      SE.upgrade(base.training);
      spawnPopup(base.x, base.y - base.radius - 8, `⚔ ${FANTASY_TRAINING[base.training - 1].title}！`, faction.light, true);
      spawnParticles(base.x, base.y, faction.light, 16, true);
    }
    updateInspector();
    return true;
  }

  function getBaseProdRate(base) {
    if (base.owner === 0) return 0;
    if (base.frozenTimer > 0) return 0; // Frozen by Ice Dragon!
    const t = game.campaign.types[base.type];
    const lv = getBaseLevelInfo(base);
    let rate = t.prodRate * lv.prodMul;
    const p = getPlayerState(base.owner);
    if (enemyHasClassicSkill(base.owner, 3)) return 0; // Sou freeze!
    if (p) {
      rate *= p.cmd.bonuses.prodMul;
      if (classicSkillActive(base.owner, 0)) rate *= 1.5;
    } else {
      rate *= game.stage.aiProdMul * (game.isHard ? 1.14 : 1.0);
    }
    return rate;
  }

  function getBaseDefense(base) {
    const t = game.campaign.types[base.type];
    const lv = getBaseLevelInfo(base);
    let def = t.defense * lv.defMul;
    const p = getPlayerState(base.owner);
    if (p) {
      def *= p.cmd.bonuses.defMul;
      def *= classicSkillActive(base.owner, 2) ? 2 : alternateSkillActive(base.owner)?.defense ?? 1;
    }
    if (base.owner > 0 && enemyHasClassicSkill(base.owner, 4)) {
      def *= 0.62;
    }
    return def;
  }

  function canUpgradeBase(base, owner = localOwner()) {
    if (!base || base.owner !== owner || base.level >= 3) return false;
    const cost = getBaseUpgradeCost(base);
    return cost !== null && base.pop >= cost + 2;
  }

  function upgradeBase(base) {
    if (!base || base.level >= 3) return false;
    const cost = getBaseUpgradeCost(base);
    if (cost === null || base.pop < cost + 1) return false;
    base.pop -= cost;
    base.level += 1;
    base.pulse = 1.0;

    if (getPlayerState(base.owner)) {
      SE.upgrade(base.level);
      game.shake = Math.max(game.shake, base.level === 3 ? 6 : 3);
      const label = game.fantasy ? `♜ 城壁 Lv.${base.level}！` : base.level === 3 ? "👑 ★Lv.3 覚醒!" : `⬆ Lv.${base.level}!`;
      spawnPopup(base.x, base.y - base.radius - 8, label, "#ffd16b", true);
      spawnRing(base.x, base.y, base.radius * 2.4, "#ffd16b");
      spawnParticles(base.x, base.y, "#ffd16b", base.level === 3 ? 24 : 14, true);
      if (base.owner === localOwner() && base.level >= 3) {
        const p = getPlayerState(base.owner);
        if (p) {
          window.GameReactions?.show({
            container: dom.canvas.parentElement,
            speakerId: `hero-${p.cmd.id}`,
            situation: "upgrade",
            mood: "hyped",
            slot: "player",
            fantasy: game.fantasy,
          });
        }
      }
    } else {
      spawnRing(base.x, base.y, base.radius * 1.8, FACTIONS[base.owner].color);
    }
    updateInspector();
    return true;
  }

  // --- Squad Dispatch & Dragon Conditions ---
  function dragonBlock(base, target) {
    if (!base || base.owner === 0) return "自軍の城を選んでください。";
    if (target && target.owner === base.owner) return "ドラゴンは敵・中立拠点に出撃できます。";
    if (game.squads.some((s) => s.owner === base.owner && isDragonTroop(s.troop) && s.count > 0)) return "ドラゴンは現在出撃中です（同時に1体まで）。";
    if (base.type !== "fort") return "ドラゴンは城から出撃できます。";
    if (base.level < DRAGON_SORTIE.wall) return `城壁をLv.${DRAGON_SORTIE.wall}にしてください。`;
    if (base.training < DRAGON_SORTIE.training) return `訓練をLv.${DRAGON_SORTIE.training}以上にしてください。`;
    const shortfall = DRAGON_SORTIE.cost + 2 - Math.floor(base.pop);
    return shortfall > 0 ? `あと兵力${shortfall}で出撃できます。` : null;
  }

  function updateDragonStatus() {
    const show = Boolean(game?.fantasy && isDragonTroop(selectedTroop));
    dom.dragonStatus.hidden = !show;
    if (!show) return;
    const owner = localOwner();
    const selId = selectedByOwner[owner];
    const selected = selId !== null ? game.bases[selId] : null;
    const castle = selected?.owner === owner ? selected : game.bases.find((base) => base.owner === owner && !dragonBlock(base));
    const active = game.squads.some((s) => s.owner === owner && isDragonTroop(s.troop) && s.count > 0);
    const block = active ? "ドラゴンは現在出撃中です（同時に1体まで）。" : castle ? dragonBlock(castle) : "城を選んで出撃条件を確認できます。";
    const troopName = FANTASY_TROOPS[selectedTroop]?.name || "ドラゴン";
    const conditions = `城壁Lv.${DRAGON_SORTIE.wall}・訓練Lv.${DRAGON_SORTIE.training}以上・兵力${DRAGON_SORTIE.cost + 2}以上`;
    const text = block ? `${conditions}。${block}` : `${castle.name}から${troopName}出撃可能 · 兵力${DRAGON_SORTIE.cost}消費`;
    dom.dragonStatus.classList.toggle("ready", !block);
    if (dom.dragonStatus.textContent !== text) dom.dragonStatus.textContent = text;
  }

  function sendTroops(fromBase, toBase, ratio, troop) {
    if (!fromBase || !toBase || fromBase.id === toBase.id) return false;
    if (fromBase.owner === 0) return false;
    const chosenTroop = troop || (fromBase.owner === localOwner() ? selectedTroop : fromBase.owner === 2 && game.pvp?.mode === "local" ? p2SelectedTroop : fromBase.garrison);
    const available = Math.floor(fromBase.pop);
    if (available < 2) return false;
    let count = Math.floor(available * ratio);
    if (count < 1) count = 1;
    if (count >= available) count = available - 1;
    if (count <= 0) return false;

    const dragon = game.fantasy && isDragonTroop(chosenTroop);
    if (dragon && dragonBlock(fromBase, toBase)) return false;
    fromBase.pop -= dragon ? DRAGON_SORTIE.cost : count;
    if (dragon) count = DRAGON_SORTIE.health;
    fromBase.pulse = 0.55;

    const dx = toBase.x - fromBase.x;
    const dy = toBase.y - fromBase.y;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    const dots = [];
    if (!game.fantasy) {
      const dotCount = Math.min(18, Math.max(4, Math.ceil(count / 2.2)));
      for (let i = 0; i < dotCount; i++) {
        const ang = (Math.PI * 2 * i) / dotCount + Math.random() * 0.6;
        const rad = 3 + Math.random() * 11;
        dots.push({ ox: Math.cos(ang) * rad, oy: Math.sin(ang) * rad, phase: Math.random() * 6.28 });
      }
    }

    const training = FANTASY_TRAINING[fromBase.training - 1];
    const troopDef = FANTASY_TROOPS[chosenTroop] || FANTASY_TROOPS.infantry;
    game.squads.push({
      owner: fromBase.owner,
      fromId: fromBase.id,
      toId: toBase.id,
      x: fromBase.x + ux * (fromBase.radius + 4),
      y: fromBase.y + uy * (fromBase.radius + 4),
      tx: toBase.x,
      ty: toBase.y,
      count,
      dots,
      training: fromBase.training,
      troop: chosenTroop,
      attack: training.attack * (dragon ? DRAGON_SORTIE.attack : 1),
      heading: { x: ux, y: uy },
      baseSpeed: formationSpeed(fromBase, chosenTroop),
      hitFlash: 0,
      slowTimer: 0,
      clashCd: 0,
    });

    if (fromBase.owner === localOwner() || game.pvp?.mode === "local") {
      if (dragon) {
        if (getPlayerState(fromBase.owner)) getPlayerState(fromBase.owner).dragonUsed = true;
        SE.dragon(troopDef.element);
        showToast(`${troopDef.name} 出撃！`);
        spawnRing(fromBase.x, fromBase.y, fromBase.radius * 2.7, troopDef.color);
        spawnParticles(fromBase.x, fromBase.y, troopDef.color, 22, true);
      } else {
        SE.send();
        if (game.fantasy && count >= 24) {
          spawnRing(fromBase.x, fromBase.y, fromBase.radius * 2, FACTIONS[fromBase.owner].light);
          spawnParticles(fromBase.x + ux * 20, fromBase.y + uy * 20, "#d2b293", 12, false);
        }
      }
    }
    return true;
  }

  function squadAttack(squad) {
    const p = getPlayerState(squad.owner);
    const enemyAlt = enemyAlternateSkill(squad.owner);
    const enemyDebuff = enemyAlt?.enemyAttack ?? 1;
    if (!p) return squad.attack * enemyDebuff;
    const alt = alternateSkillActive(squad.owner);
    const skillMul = classicSkillActive(squad.owner, 1) ? 1.4 : alt?.troopAttack?.[squad.troop] ?? 1;
    return squad.attack * p.cmd.bonuses.atkMul * skillMul * enemyDebuff;
  }

  function fantasyHit(base, loss, advantage) {
    if (loss <= 0) return;
    base.hitFlash = 1;
    const isMine = base.owner === localOwner();
    const color = isMine ? "#ff777c" : "#ffb478";
    const note = advantage > 1.01 ? " 有利" : advantage < 0.99 ? " 不利" : "";
    spawnPopup(base.x + 12, base.y - 17, `−${Math.ceil(loss)}${note}`, color, true);
    spawnRing(base.x, base.y - 4, base.radius * 1.85, color);
    spawnParticles(base.x, base.y - 10, color, Math.min(16, 6 + Math.ceil(loss / 3)), false);
    if (isMine) game.shake = Math.max(game.shake, 3);
  }

  function fantasyShot(from, target, style) {
    if (style !== "archer" && style !== "mage" && !isDragonTroop(style)) return;
    const duration = isDragonTroop(style) ? 0.34 : 0.22;
    game.beams.push({ x1: from.x, y1: from.y - (isDragonTroop(style) ? 15 : 6), x2: target.x, y2: target.y - 6, style, life: duration, duration });
  }

  function dispatchFromMultiple(sourceIds, targetBase, owner = localOwner(), ratio = sendRatio, troopOverride = null) {
    if (!targetBase || !sourceIds.length) return;
    const troop = troopOverride || (owner === localOwner() ? selectedTroop : p2SelectedTroop);

    // Online Guest forwards command to Host
    if (game.pvp?.mode === "online-guest") {
      window.ConquestPvp?.send({ t: "cmd", kind: "dispatch", sources: sourceIds, targetId: targetBase.id, ratio, troop });
      SE.send();
      spawnRing(targetBase.x, targetBase.y, targetBase.radius * 1.45, targetBase.owner === owner ? "#86d6b2" : "#ffd16b");
      return;
    }

    let sentAny = false;
    let dragonFailure;
    for (const id of sourceIds) {
      const b = game.bases[id];
      if (b && b.owner === owner && b.id !== targetBase.id) {
        if (sendTroops(b, targetBase, ratio, troop)) {
          sentAny = true;
          if (game.fantasy && isDragonTroop(troop)) break;
        } else if (game.fantasy && isDragonTroop(troop)) {
          if (!dragonFailure || b.type === "fort") dragonFailure = dragonBlock(b, targetBase);
        }
      }
    }
    if (sentAny) {
      spawnRing(targetBase.x, targetBase.y, targetBase.radius * 1.45, targetBase.owner === owner ? "#86d6b2" : "#ffd16b");
    } else if (dragonFailure && owner === localOwner()) {
      showToast(dragonFailure);
    }
    updateDragonStatus();
  }

  // --- Commander Skill ---
  function triggerSkillForOwner(owner = localOwner()) {
    if (!game || game.over || paused) return;
    if (game.pvp?.mode === "online-guest" && owner === 2) {
      window.ConquestPvp?.send({ t: "cmd", kind: "skill" });
      return;
    }
    const p = getPlayerState(owner);
    if (!p || p.skillCooldown > 0) return;

    const cmd = p.cmd;
    const skill = p.skill;
    p.skillCooldown = skill.cooldown;
    SE.skill();
    game.shake = 7;
    game.flashTimer = 0.36;
    game.flashColor = cmd.skillColor || "#ffd16b";

    showSkillCutin(cmd, skill.name, owner);
    window.GameReactions?.show({
      container: dom.canvas.parentElement,
      speakerId: `hero-${cmd.id}`,
      situation: "skill",
      mood: "skill",
      slot: owner === localOwner() ? "player" : "enemy",
      priority: true,
      fantasy: game.fantasy,
    });
    if (!game.pvp && owner === 1) {
      const hitCpu = [2, 3, 4].find((o) => game.bases.some((b) => b.owner === o));
      if (hitCpu) {
        setTimeout(() => {
          if (!game || game.over) return;
          window.GameReactions?.show({
            container: dom.canvas.parentElement,
            speakerId: `cpu-${hitCpu}`,
            situation: "skillHit",
            mood: "panic",
            slot: "enemy",
            fantasy: game.fantasy,
          });
        }, 1400);
      }
    }
    if (game.pvp?.mode === "online-host") {
      window.ConquestPvp?.send({ t: "fx", kind: "skill", owner, cmdId: cmd.id, title: skill.name });
    }

    if (skill.alternate) {
      p.skillActiveTimer = skill.duration;
      if (skill.reinforcements) {
        for (const base of game.bases) {
          if (base.owner !== owner) continue;
          base.pop += skill.reinforcements;
          base.pulse = 1;
          spawnPopup(base.x, base.y - base.radius, `+${skill.reinforcements} 増援`, cmd.skillColor, true);
          spawnRing(base.x, base.y, base.radius * 2.2, cmd.skillColor);
        }
      }
      for (const squad of game.squads) {
        if (squad.owner !== owner && skill.squadDamage) {
          const damage = Math.min(squad.count, skill.squadDamage);
          if (damage <= 0) continue;
          squad.count -= damage;
          squad.hitFlash = 0.35;
          spawnPopup(squad.x, squad.y - 14, `−${Math.ceil(damage)}`, cmd.skillColor, true);
          spawnParticles(squad.x, squad.y, cmd.skillColor, 10, true);
        } else if (
          (squad.owner !== owner && skill.enemySpeed) ||
          (squad.owner === owner && (skill.speed || skill.troopSpeed?.[squad.troop] || skill.troopAttack?.[squad.troop]))
        ) {
          spawnRing(squad.x, squad.y, 25, cmd.skillColor);
        }
      }
      showToast(`${p.name}：${skill.name}！`);
      return;
    }

    if (cmd.id === 0) {
      p.skillActiveTimer = 8.0;
      game.bases.forEach((b) => {
        if (b.owner === owner) {
          spawnRing(b.x, b.y, b.radius * 2.5, "#c0adf3");
          spawnParticles(b.x, b.y, "#c0adf3", 10, true);
        }
      });
      showToast(`${skill.name}！行軍と生産が加速！`);
    } else if (cmd.id === 1) {
      p.skillActiveTimer = 6.5;
      game.bases.forEach((b) => {
        if (b.owner === owner) {
          b.pop += 10;
          b.pulse = 1;
          spawnPopup(b.x, b.y - b.radius, "+10 増援!", "#ffd16b", true);
          spawnParticles(b.x, b.y, "#ffd16b", 12, true);
        }
      });
      showToast(`${skill.name}！全自拠点に増援、攻撃力アップ！`);
    } else if (cmd.id === 2) {
      p.skillActiveTimer = 8.0;
      game.bases.forEach((b) => {
        if (b.owner === owner) spawnRing(b.x, b.y, b.radius * 2.2, "#59dace");
      });
      showToast(`${skill.name}！防御2倍、敵行軍が減速！`);
    } else if (cmd.id === 3) {
      p.skillActiveTimer = 6.0;
      game.bases.forEach((b) => {
        if (b.owner > 0 && b.owner !== owner) {
          const dmg = Math.min(Math.max(0, Math.floor(b.pop) - 1), 5);
          if (dmg > 0) {
            b.pop -= dmg;
            if (game.fantasy) fantasyHit(b, dmg, 1);
            else spawnPopup(b.x, b.y - b.radius, `-${dmg} 凍結`, "#7ad7f0", false);
          }
          spawnRing(b.x, b.y, b.radius * 2, "#7ad7f0");
        }
      });
      showToast(`${skill.name}！敵の生産と出撃を停止！`);
    } else if (cmd.id === 4) {
      p.skillActiveTimer = 7.0;
      game.bases.forEach((b) => {
        if (b.owner > 0 && b.owner !== owner) {
          const dmg = Math.min(Math.max(0, Math.floor(b.pop) - 1), 9);
          b.pop -= dmg;
          if (game.fantasy) fantasyHit(b, dmg, 1);
          else {
            b.hitFlash = 1;
            spawnPopup(b.x, b.y - b.radius, `-${dmg} 爆撃!`, "#ff946c", true);
          }
          spawnParticles(b.x, b.y, "#ff946c", 14, true);
        }
      });
      showToast(`${skill.name}！全敵拠点にダメージ、防御低下！`);
    }
  }

  function showSkillCutin(cmd, title, owner) {
    dom.cutinImg.src = cmd.portrait;
    dom.cutinLabel.textContent = game?.pvp ? (owner === 1 ? "P1 蒼軍 SKILL" : "P2 紅軍 SKILL") : "COMMANDER SKILL";
    dom.cutinTitle.textContent = title;
    dom.skillCutin.hidden = false;
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(() => { dom.skillCutin.hidden = true; }, 1900);
  }

  // --- Visual FX ---
  function spawnParticles(x, y, color, count = 10, stars = false) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 110;
      game.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: stars ? 3 + Math.random() * 2.5 : 2 + Math.random() * 2.5,
        color,
        star: stars,
      });
    }
  }

  function spawnRing(x, y, maxR, color) {
    game.rings.push({ x, y, r: 8, maxR, life: 0.45, maxLife: 0.45, color });
  }

  function spawnPopup(x, y, text, color, big = false) {
    game.popups.push({ x, y, text, color, big, life: 1.05, maxLife: 1.05 });
  }

  // --- CPU AI ---
  function pickAiDragon(target) {
    if (target.type === "tower" || target.garrison === "archer" || target.garrison === "mage") return "storm_dragon";
    if (target.garrison === "cavalry") return "ice_dragon";
    return "fire_dragon";
  }

  function runFactionAI(factionId) {
    if (getPlayerState(factionId)) return; // Human controlled!
    if (game.pvp && !game.pvp.cpuChaos) return; // Pure 1v1 PvP
    if (enemyHasClassicSkill(factionId, 3)) return; // Frozen by Sou

    const myBases = game.bases.filter((b) => b.owner === factionId);
    if (!myBases.length) return;

    // 1. Upgrade / Train
    for (const b of myBases) {
      const cost = getBaseUpgradeCost(b);
      if (cost && b.pop >= cost + 14 && Math.random() < (game.isHard ? 0.45 : 0.28)) {
        upgradeBase(b);
        return;
      }
      if (game.fantasy) {
        const trainingCost = getTrainingCost(b);
        if (trainingCost !== null && b.pop >= trainingCost + 18 && Math.random() < (game.isHard ? 0.34 : 0.16)) {
          trainBase(b);
          return;
        }
      }
    }

    // 2. Attack / Reinforce
    const candidates = myBases.filter((b) => b.pop >= 12);
    if (!candidates.length) return;
    candidates.sort((a, b) => b.pop - a.pop);
    const sender = candidates[0];
    const maxPop = getBaseMaxPop(sender);
    const ratio = sender.pop > maxPop * 0.8 ? 0.7 : 0.55;
    const sendCount = Math.floor(sender.pop * ratio);
    const sendPower = sendCount * FANTASY_TRAINING[sender.training - 1].attack;
    if (sendCount < 5) return;

    let bestTarget = null;
    let bestScore = -Infinity;
    let bestTroop = sender.garrison;
    const counterpick = game.fantasy && Math.random() < (game.isHard ? 0.78 : 0.48);
    const dragonReady = game.fantasy && game.stageIndex >= 2 && !dragonBlock(sender) && Math.random() < (game.isHard ? 0.65 : 0.32);

    for (const target of game.bases) {
      if (target.id === sender.id) continue;
      const dist = Math.hypot(target.x - sender.x, target.y - sender.y);

      if (target.owner === factionId) {
        const incomingEnemy = game.squads
          .filter((s) => s.toId === target.id && s.owner !== factionId)
          .reduce((sum, s) => sum + s.count, 0);
        if (incomingEnemy > target.pop * 0.7 && sender.pop > 22) {
          const score = 85 + incomingEnemy * 1.4 - dist * 0.14;
          if (score > bestScore) {
            bestScore = score;
            bestTarget = target;
            bestTroop = game.fantasy ? "cavalry" : sender.garrison;
          }
        }
        continue;
      }

      const effDef = target.pop * getBaseDefense(target);
      let troop = counterpick
        ? Object.keys(FANTASY_TROOPS).find((type) => FANTASY_TROOPS[type].counters === target.garrison) || sender.garrison
        : sender.garrison;
      if (dragonReady && (target.type === "fort" || target.type === "tower" || target.pop >= 24)) {
        troop = pickAiDragon(target);
      }
      const power = isDragonTroop(troop)
        ? DRAGON_SORTIE.health * DRAGON_SORTIE.attack * FANTASY_TRAINING[sender.training - 1].attack
        : sendPower;
      const effectivePower = power * (game.fantasy ? fantasySiegePower(troop, target) : 1);
      const canTake = effectivePower > effDef * (game.isHard ? 1.02 : 1.12);
      const typeBonus = target.type === "club" ? 32 : target.type === "tower" ? 26 : target.type === "fort" ? 22 : 10;
      const neutralBonus = target.owner === 0 ? 18 : 0;
      const playerBias = target.owner === 1 ? (game.isHard ? 14 : 6) : 0;
      let score = typeBonus + neutralBonus + playerBias - dist * 0.17 - effDef * 0.9;
      if (canTake) score += 55;
      else if (sender.pop > maxPop * 0.85) score += 15;
      else score -= 45;

      score += Math.random() * 14;
      if (score > bestScore) { bestScore = score; bestTarget = target; bestTroop = troop; }
    }

    if (bestTarget && bestScore > -10) {
      sendTroops(sender, bestTarget, ratio, bestTroop);
      if (candidates.length > 1 && Math.random() < (game.isHard ? 0.55 : 0.25)) {
        const second = candidates[1];
        if (second.id !== bestTarget.id && second.pop >= 16) {
          sendTroops(second, bestTarget, 0.5, isDragonTroop(bestTroop) ? second.garrison : bestTroop);
        }
      }
    }
  }

  // --- Update Loop ---
  function stepVisualFx(dt) {
    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 22);
    if (game.flashTimer > 0) game.flashTimer = Math.max(0, game.flashTimer - dt);
    for (const p of game.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
      p.life -= dt;
    }
    game.particles = game.particles.filter((p) => p.life > 0);
    for (const r of game.rings) {
      r.life -= dt;
      r.r = r.maxR * (1 - r.life / r.maxLife);
    }
    game.rings = game.rings.filter((r) => r.life > 0);
    for (const b of game.beams) b.life -= dt;
    game.beams = game.beams.filter((b) => b.life > 0);
    for (const pop of game.popups) {
      pop.y -= 28 * dt;
      pop.life -= dt;
    }
    game.popups = game.popups.filter((p) => p.life > 0);
  }

  function stepSimulation(dt) {
    if (!game || game.over || paused) return;

    // Online Guest doesn't simulate authority; it interpolates visuals & receives Host state
    if (game.pvp?.mode === "online-guest") {
      game.elapsed += dt;
      stepVisualFx(dt);
      for (const b of game.bases) {
        if (b.pulse > 0) b.pulse = Math.max(0, b.pulse - dt * 3);
        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4);
        if (b.frozenTimer > 0) b.frozenTimer = Math.max(0, b.frozenTimer - dt);
      }
      for (const s of game.squads) {
        const dx = s.tx - s.x;
        const dy = s.ty - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const sp = (s.baseSpeed || 88) * dt * 0.85;
          s.x += (dx / dist) * Math.min(dist, sp);
          s.y += (dy / dist) * Math.min(dist, sp);
        }
      }
      game.hudTick += dt;
      if (game.hudTick >= 0.16) {
        game.hudTick = 0;
        updateHud(false);
      }
      return;
    }

    game.elapsed += dt;
    for (const p of Object.values(game.players)) {
      if (p.comboTimer > 0) {
        p.comboTimer -= dt;
        if (p.comboTimer <= 0) {
          p.combo = 0;
          if (p.owner === localOwner()) dom.comboBadge.hidden = true;
        }
      }
      if (p.skillCooldown > 0) p.skillCooldown = Math.max(0, p.skillCooldown - dt);
      if (p.skillActiveTimer > 0) p.skillActiveTimer = Math.max(0, p.skillActiveTimer - dt);
    }

    // 1. Update bases (production, freeze decay, turret fire)
    for (const b of game.bases) {
      if (b.pulse > 0) b.pulse = Math.max(0, b.pulse - dt * 3);
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 4);
      if (b.frozenTimer > 0) b.frozenTimer = Math.max(0, b.frozenTimer - dt);

      if (b.owner > 0) {
        if (enemyHasClassicSkill(b.owner, 3) && b.pop > 1) {
          b.pop = Math.max(1, b.pop - 1.2 * dt);
        }
        const maxPop = getBaseMaxPop(b);
        const rate = getBaseProdRate(b);
        if (b.pop < maxPop) {
          b.pop = Math.min(maxPop, b.pop + rate * dt);
        } else if (b.pop > maxPop) {
          b.pop = Math.max(maxPop, b.pop - dt * 0.45);
        }
      }

      const t = game.campaign.types[b.type];
      if (t.turret && b.owner > 0 && b.frozenTimer <= 0) {
        b.turretTimer -= dt;
        if (b.turretTimer <= 0) {
          let nearest = null;
          let nearestDist = t.turretRange;
          for (const s of game.squads) {
            if (s.owner === b.owner || s.count <= 0) continue;
            const d = Math.hypot(s.x - b.x, s.y - b.y);
            if (d < nearestDist) { nearestDist = d; nearest = s; }
          }
          if (nearest) {
            const p = getPlayerState(b.owner);
            const cmdMul = p ? p.cmd.bonuses.turretMul : 1;
            const matchup = game.fantasy ? fantasyMatchup("archer", nearest.troop) : 1;
            const dmg = Math.max(1, Math.round((b.level >= 3 ? 2 : 1) * cmdMul * matchup));
            nearest.count -= dmg;
            const skillRate = alternateSkillActive(b.owner)?.turretRate ?? 1;
            b.turretTimer = t.turretCooldown / ((1 + (b.level - 1) * 0.2) * skillRate);
            if (game.fantasy) {
              nearest.hitFlash = 0.24;
              fantasyShot(b, nearest, "archer");
              spawnPopup(nearest.x + 8, nearest.y - 12, `−${dmg}`, "#ffb478", false);
            } else {
              game.beams.push({ x1: b.x, y1: b.y, x2: nearest.x, y2: nearest.y, color: FACTIONS[b.owner].light, life: 0.16 });
            }
            spawnParticles(nearest.x, nearest.y, FACTIONS[b.owner].light, 4, false);
          } else {
            b.turretTimer = 0.2;
          }
        }
      }
    }

    // 2. Squads movement & field clashes
    for (const s of game.squads) {
      if (s.count <= 0) continue;
      if (s.clashCd > 0) s.clashCd -= dt;
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
      if (s.slowTimer > 0) s.slowTimer = Math.max(0, s.slowTimer - dt);

      let speed = s.baseSpeed;
      const p = getPlayerState(s.owner);
      const alt = alternateSkillActive(s.owner);
      if (p) {
        speed *= p.cmd.bonuses.speedMul;
        speed *= classicSkillActive(s.owner, 0) ? 1.55 : (alt?.speed ?? 1) * (alt?.troopSpeed?.[s.troop] ?? 1);
      }
      if (enemyHasClassicSkill(s.owner, 2)) speed *= 0.45;
      const eAlt = enemyAlternateSkill(s.owner);
      if (eAlt?.enemySpeed) speed *= eAlt.enemySpeed;
      if (s.slowTimer > 0) speed *= 0.55; // Ice Dragon chill!

      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy);
      const step = speed * dt;

      if (dist <= step + game.bases[s.toId].radius * 0.7) {
        resolveArrival(s, game.bases[s.toId]);
        s.count = 0;
      } else {
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
      }
    }

    // Field clashes
    for (let i = 0; i < game.squads.length; i++) {
      const a = game.squads[i];
      if (a.count <= 0) continue;
      for (let j = i + 1; j < game.squads.length; j++) {
        const b = game.squads[j];
        if (b.count <= 0 || a.owner === b.owner) continue;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 22) {
          const loss = Math.min(a.count, b.count);
          const matchup = game.fantasy ? fantasyMatchup(a.troop, b.troop) : 1;
          const aAtk = squadAttack(a) * Math.sqrt(matchup);
          const bAtk = squadAttack(b) / Math.sqrt(matchup);
          const exchangedPower = Math.min(a.count * aAtk, b.count * bAtk);
          const aLoss = game.fantasy ? Math.round(exchangedPower / aAtk) : Math.ceil(loss * (bAtk / aAtk));
          const bLoss = game.fantasy ? Math.round(exchangedPower / bAtk) : Math.ceil(loss * (aAtk / bAtk));
          a.count -= aLoss;
          b.count -= bLoss;
          // Ice Dragon chills colliding enemy squad!
          if (game.fantasy && a.troop === "ice_dragon" && b.count > 0) b.slowTimer = Math.max(b.slowTimer, 3.5);
          if (game.fantasy && b.troop === "ice_dragon" && a.count > 0) a.slowTimer = Math.max(a.slowTimer, 3.5);
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          spawnParticles(mx, my, "#ffd16b", 10, false);
          if (game.fantasy) {
            a.hitFlash = b.hitFlash = 0.29;
            fantasyShot(a, b, a.troop);
            fantasyShot(b, a, b.troop);
            spawnPopup(a.x - 8, a.y - 13, `−${aLoss}`, "#ff8e8e", false);
            spawnPopup(b.x + 8, b.y - 13, `−${bLoss}`, "#ffb478", false);
            if (matchup !== 1) {
              const favored = FANTASY_TROOPS[matchup > 1 ? a.troop : b.troop];
              spawnPopup(mx, my - 28, `${favored.name} 有利`, favored.color, true);
            }
          } else {
            spawnPopup(mx, my - 10, `⚔ -${loss}`, "#ffd16b", false);
          }
          playClash(mx, loss, game.fantasy);
          if (a.count <= 0) break;
        }
      }
    }

    game.squads = game.squads.filter((s) => s.count > 0);

    // 3. CPU AI timers
    const baseInterval = game.stage.aiInterval * (game.isHard ? 0.78 : 1.0);
    for (let f = 2; f <= 4; f++) {
      if (getPlayerState(f)) continue;
      if (game.pvp && !game.pvp.cpuChaos) continue;
      game.aiTimers[f] -= dt;
      if (game.aiTimers[f] <= 0) {
        game.aiTimers[f] = baseInterval * (0.75 + Math.random() * 0.5);
        runFactionAI(f);
      }
    }

    // 4. FX
    stepVisualFx(dt);

    // 5. Win/lose check
    checkVictory();

    // 6. Online Host snapshot sync (~20Hz)
    if (game.pvp?.mode === "online-host") {
      game.syncTick += dt;
      if (game.syncTick >= 0.05) {
        game.syncTick = 0;
        broadcastPvpState();
      }
    }

    // 7. HUD update
    game.hudTick += dt;
    if (game.hudTick >= 0.16) {
      game.hudTick = 0;
      updateHud(false);
    }
  }

  function resolveArrival(squad, target) {
    const dragon = game.fantasy && isDragonTroop(squad.troop);
    const troopDef = FANTASY_TROOPS[squad.troop] || FANTASY_TROOPS.infantry;

    if (squad.owner === target.owner) {
      if (dragon) {
        if (squad.owner === localOwner()) showToast("味方が制圧済み。ドラゴンが帰還しました。");
        return;
      }
      target.pop += squad.count;
      target.pulse = 0.55;
      spawnParticles(target.x, target.y, FACTIONS[squad.owner].light, 7, false);
      if (squad.owner === localOwner() || game.pvp?.mode === "local") {
        spawnRing(target.x, target.y, target.radius * 1.5, "#86d6b2");
        spawnPopup(target.x, target.y - target.radius - 4, `+${Math.ceil(squad.count)}`, "#86d6b2", false);
        playTone(620, 0.06, "sine", 0.06, 760);
        if (selectedByOwner[squad.owner] === target.id) updateInspector();
      }
      return;
    }

    const pAtk = getPlayerState(squad.owner);
    const matchup = game.fantasy ? fantasyMatchup(squad.troop, target.garrison) : 1;
    if (pAtk && matchup > 1.05) pAtk.advantageHits = (pAtk.advantageHits || 0) + 1;
    const atkMul = squadAttack(squad) * (game.fantasy ? fantasySiegePower(squad.troop, target) : 1);
    const defMul = getBaseDefense(target);
    const effectivePower = squad.count * (atkMul / defMul);

    target.hitFlash = 1;
    if (game.fantasy) {
      fantasyShot(squad, target, squad.troop);
      fantasyHit(target, Math.min(target.pop, effectivePower), matchup);
      if (dragon) {
        spawnParticles(target.x, target.y - 10, troopDef.color, 22, true);
        if (squad.owner === localOwner() || target.owner === localOwner()) game.shake = Math.max(game.shake, 5.5);
        // Elemental dragon special arrival effects!
        if (squad.troop === "ice_dragon") {
          target.frozenTimer = Math.max(target.frozenTimer, 4.5);
          spawnRing(target.x, target.y, target.radius * 2.5, "#7ce8ff");
          spawnPopup(target.x, target.y - target.radius - 16, "❄ 凍結！", "#7ce8ff", true);
        } else if (squad.troop === "storm_dragon") {
          let zapped = 0;
          for (const other of game.squads) {
            if (other.owner === squad.owner || other.count <= 0) continue;
            if (Math.hypot(other.x - target.x, other.y - target.y) <= 135) {
              other.count -= 3;
              other.hitFlash = 0.3;
              fantasyShot(target, other, "storm_dragon");
              spawnPopup(other.x, other.y - 14, "⚡-3", "#ffd966", false);
              if (++zapped >= 2) break;
            }
          }
        }
      }
    }

    if (effectivePower > target.pop) {
      const prevOwner = target.owner;
      const remaining = Math.max(1, Math.round((effectivePower - target.pop) * (defMul / atkMul)));
      target.owner = squad.owner;
      if (game.fantasy) target.garrison = dragon ? "infantry" : squad.troop;
      target.pop = dragon ? Math.min(DRAGON_SORTIE.occupiesWith, remaining) : remaining;
      target.level = Math.max(1, target.level - 1);
      target.training = 1;
      target.frozenTimer = 0;
      target.pulse = 1.0;

      if (pAtk) {
        if (prevOwner === 0 && pAtk.cmd.bonuses.neutralBonus > 0) {
          target.pop += pAtk.cmd.bonuses.neutralBonus;
        }
        pAtk.captures += 1;
        pAtk.combo += 1;
        pAtk.maxCombo = Math.max(pAtk.maxCombo || 0, pAtk.combo);
        pAtk.comboTimer = 4.2;
        pAtk.skillCooldown = Math.max(0, pAtk.skillCooldown - 1.8);
      }

      if (squad.owner === localOwner()) {
        game.shake = Math.max(game.shake, 6.0);
        game.flashTimer = Math.max(game.flashTimer, 0.24);
        game.flashColor = FACTIONS[squad.owner].color;
        SE.capture(pAtk?.combo || 1);
        if (pAtk && pAtk.combo >= 2) {
          dom.comboNum.textContent = String(pAtk.combo);
          dom.comboBadge.hidden = false;
        }
        spawnPopup(target.x, target.y - target.radius - 6, "制圧!", FACTIONS[squad.owner].color, true);
        spawnRing(target.x, target.y, target.radius * 2.5, FACTIONS[squad.owner].color);
        spawnParticles(target.x, target.y, FACTIONS[squad.owner].color, 18, true);
        if (pAtk && (pAtk.combo >= 2 || prevOwner > 1)) {
          window.GameReactions?.show({
            container: dom.canvas.parentElement,
            speakerId: `hero-${pAtk.cmd.id}`,
            situation: "capture",
            mood: "hyped",
            slot: "player",
            fantasy: game.fantasy,
          });
        }
        if (prevOwner >= 2 && prevOwner <= 4 && !game.pvp) {
          const prevStillAlive = game.bases.some((b) => b.owner === prevOwner);
          window.GameReactions?.show({
            container: dom.canvas.parentElement,
            speakerId: `cpu-${prevOwner}`,
            situation: prevStillAlive ? "panic" : "defeated",
            mood: prevStillAlive ? "panic" : "lose",
            slot: "enemy",
            priority: !prevStillAlive,
            fantasy: game.fantasy,
          });
        }
      } else {
        if (prevOwner === localOwner()) {
          if (getPlayerState(prevOwner)) getPlayerState(prevOwner).lostBases = (getPlayerState(prevOwner).lostBases || 0) + 1;
          SE.lost();
          game.shake = Math.max(game.shake, 5.5);
          game.flashTimer = Math.max(game.flashTimer, 0.28);
          game.flashColor = "#ff5d73";
          spawnPopup(target.x, target.y - target.radius - 6, "陥落!", "#ff5d73", true);
          const meP = getPlayerState(localOwner());
          if (meP) {
            window.GameReactions?.show({
              container: dom.canvas.parentElement,
              speakerId: `hero-${meP.cmd.id}`,
              situation: "pinch",
              mood: "pinch",
              slot: "player",
              fantasy: game.fantasy,
            });
          }
          if (squad.owner >= 2 && squad.owner <= 4 && !game.pvp) {
            window.GameReactions?.show({
              container: dom.canvas.parentElement,
              speakerId: `cpu-${squad.owner}`,
              situation: "taunt",
              mood: "smug",
              slot: "enemy",
              fantasy: game.fantasy,
            });
          }
        }
        spawnRing(target.x, target.y, target.radius * 2.0, FACTIONS[squad.owner].color);
        spawnParticles(target.x, target.y, FACTIONS[squad.owner].color, 12, false);
      }
      if (selectedByOwner[1] === target.id || selectedByOwner[2] === target.id) updateInspector();
    } else {
      const dmgVal = Math.max(1, Math.round(effectivePower));
      target.pop = Math.max(0, target.pop - effectivePower);
      spawnParticles(target.x, target.y, FACTIONS[squad.owner].color, 8, false);
      spawnRing(target.x, target.y, target.radius * 1.45, target.owner === localOwner() ? "#ff6b85" : "#ffd16b");
      if (squad.owner === localOwner() || target.owner === localOwner() || game.pvp?.mode === "local") {
        playClash(target.x, dmgVal, game.fantasy || target.type === "fort");
        if (!game.fantasy) {
          spawnPopup(
            target.x + (Math.random() - 0.5) * 14,
            target.y - target.radius - 2,
            `-${dmgVal}`,
            target.owner === localOwner() ? "#ff7a96" : "#ffe680",
            dmgVal >= 12
          );
        }
        if (target.owner === localOwner()) {
          game.shake = Math.max(game.shake, 2.8);
          game.flashTimer = Math.max(game.flashTimer, 0.14);
          game.flashColor = "#ff5d73";
        }
      }
    }
  }

  function checkVictory() {
    const alive = (owner) =>
      game.bases.some((b) => b.owner === owner) || game.squads.some((s) => s.owner === owner && s.count > 0);

    if (game.pvp) {
      const p1Alive = alive(1);
      const p2Alive = alive(2);
      const cpuAlive = game.pvp.cpuChaos && (alive(3) || alive(4));
      if (p1Alive && !p2Alive && !cpuAlive) finishPvp(1);
      else if (p2Alive && !p1Alive && !cpuAlive) finishPvp(2);
      else if (!p1Alive && !p2Alive) finishPvp(0);
      return;
    }

    const p1Alive = alive(1);
    const enemyAlive = alive(2) || alive(3) || alive(4);
    if (!enemyAlive) finishSolo(true);
    else if (!p1Alive) finishSolo(false);
  }

  // --- Scoring & National Ranking ---
  function computeSoloScore() {
    const p1 = game.players[1];
    const remainingTroops =
      game.bases.filter((b) => b.owner === 1).reduce((s, b) => s + Math.floor(b.pop), 0) +
      game.squads.filter((s) => s.owner === 1).reduce((s, q) => s + Math.floor(q.count), 0);
    const base = 1200 + game.stageIndex * 220;
    const timeBonus = Math.max(0, Math.round((240 - game.elapsed) * 14));
    const captureBonus = p1.captures * 80;
    const comboBonus = Math.min(1680, (p1.maxCombo || 0) * 240);
    const noLossBonus = (p1.lostBases || 0) === 0 ? 900 : 0;
    const troopBonus = Math.min(1200, remainingTroops * 4);
    const techBonus = game.fantasy
      ? Math.min(900, (p1.advantageHits || 0) * 45) + (p1.dragonUsed ? 350 : 0)
      : game.bases.filter((b) => b.owner === 1 && b.level >= 3).length * 180;
    const total = Math.round((base + timeBonus + captureBonus + comboBonus + noLossBonus + troopBonus + techBonus) * (game.isHard ? 1.35 : 1));
    const rank = total >= 4600 ? "S" : total >= 3500 ? "A" : total >= 2400 ? "B" : "C";
    const tags = [`速攻 +${timeBonus}`];
    if (noLossBonus) tags.push(`無陥落 +${noLossBonus}`);
    if (comboBonus) tags.push(`最大${p1.maxCombo}連制圧 +${comboBonus}`);
    if (techBonus) tags.push(game.fantasy ? `戦術・竜 +${techBonus}` : `覚醒拠点 +${techBonus}`);
    return { total, rank, tags };
  }

  function recordLocalBoard(boardKey, entry) {
    const list = Array.isArray(save.localBoards[boardKey]) ? [...save.localBoards[boardKey]] : [];
    list.push({ ...entry, createdAt: new Date().toISOString() });
    list.sort((a, b) => b.total - a.total || a.seconds - b.seconds);
    save.localBoards[boardKey] = list.slice(0, 20);
    persistSave();
  }

  async function submitSoloRanking(scoreInfo) {
    const diff = game.isHard ? "hard" : "normal";
    const campKey = game.campaign.key;
    const stageBoard = `cq-${campKey}-s-${game.stageIndex}-${diff}`;
    const payload = {
      name: save.playerName || "ゲスト",
      hero: game.players[1].cmd.id,
      total: scoreInfo.total,
      seconds: Math.max(1, Math.round(game.elapsed * 10) / 10),
      trophies: RANK_META[scoreInfo.rank]?.order || 1,
      undetected: scoreInfo.rank === "S",
    };
    recordLocalBoard(stageBoard, payload);

    // Always update overall cumulative score board across cleared stages (per difficulty)
    const progress = campaignProgress(game.campaign);
    const scoreField = game.isHard ? "bestScoreHard" : "bestScoreNormal";
    const rankField = game.isHard ? "rankHard" : "rankNormal";
    const stageScoreForDiff = (rec) => {
      if (!rec) return 0;
      if (typeof rec[scoreField] === "number") return rec[scoreField];
      return Boolean(rec.hard) === Boolean(game.isHard) ? (rec.bestScore || 0) : 0;
    };
    const stageRankForDiff = (rec) => {
      if (!rec) return null;
      if (rec[rankField]) return rec[rankField];
      return Boolean(rec.hard) === Boolean(game.isHard) ? rec.rank : null;
    };
    const sumTotal = game.campaign.stages.reduce((acc, st) => acc + stageScoreForDiff(progress.cleared[st.id]), 0);
    const sCount = game.campaign.stages.filter((st) => stageRankForDiff(progress.cleared[st.id]) === "S").length;
    const clearedCount = game.campaign.stages.filter((st) => stageScoreForDiff(progress.cleared[st.id]) > 0).length;
    if (sumTotal > 0) {
      const allBoard = `cq-${campKey}-all-${diff}`;
      const allPayload = { ...payload, total: sumTotal, trophies: sCount, undetected: clearedCount === game.campaign.stages.length && sCount === game.campaign.stages.length };
      recordLocalBoard(allBoard, allPayload);
      window.AfterClassSocial?.submitScore(allBoard, allPayload).catch(() => {});
    }

    dom.resultRankStatus.hidden = false;
    const social = window.AfterClassSocial;
    if (!social || !social.isOnlineConfigured()) {
      dom.resultRankStatus.textContent = `端末内ランキングに記録しました（${save.playerName}）`;
      return;
    }
    dom.resultRankStatus.textContent = "全国ランキングへ登録中...";
    const res = await social.submitScore(stageBoard, payload);
    if (res.online) {
      const rankLabel = res.rank ? (social.formatRank ? social.formatRank(res.rank) : `${res.rank}位`) : "";
      const totalTxt = res.totalCount ? ` / 全${res.totalCount.toLocaleString()}件` : "";
      dom.resultRankStatus.textContent = rankLabel
        ? `🏆 全国 ${rankLabel}${totalTxt} にランクイン！（${save.playerName}）`
        : `🏆 全国ランキングに登録完了！（${save.playerName}）`;
    } else {
      dom.resultRankStatus.textContent = `端末内ランキングに記録しました（${save.playerName}）`;
    }
  }

  function finishSolo(victory) {
    if (game.over) return;
    game.over = true;
    game.victory = victory;
    game.shake = 0;
    game.flashTimer = 0;
    if (!game.debug) {
      window.MinigameAnalytics?.trackStage(victory ? "stage_clear" : "game_over", game.campaign.analyticsId, game.stageIndex + 1, {
        difficulty: game.isHard ? "hard" : "normal",
        elapsed: game.elapsed,
      });
    }
    CQMusic.setState({ intensity: "calm", stageIndex: game.stageIndex, skillActive: false });
    dom.resultRankingBtn.hidden = false;
    dom.resultRankStatus.hidden = true;
    dom.resultRetry.hidden = false;
    dom.resultRetry.textContent = "もう一度遊ぶ";

    let scoreHtml = "";
    const meSolo = getPlayerState(1);
    if (meSolo) {
      window.GameReactions?.show({
        container: dom.canvas.parentElement,
        speakerId: `hero-${meSolo.cmd.id}`,
        situation: victory ? "win" : "lose",
        mood: victory ? "win" : "lose",
        slot: "player",
        priority: true,
        fantasy: game.fantasy,
      });
    }
    if (victory) {
      SE.win();
      const st = game.stage;
      const scoreInfo = computeSoloScore();
      scoreHtml = `<div class="result-stat"><span>スコア / ランク</span><strong>${scoreInfo.total.toLocaleString()} (${scoreInfo.rank})</strong></div>`;
      if (!game.debug) {
        const progress = campaignProgress(game.campaign);
        progress.unlocked = Math.max(progress.unlocked, Math.min(game.campaign.stages.length, st.id + 1));
        const prev = progress.cleared[st.id];
        const bestTime = prev ? Math.min(prev.bestTime, game.elapsed) : game.elapsed;
        const bestScore = Math.max(prev?.bestScore || 0, scoreInfo.total);
        const bestRank = (RANK_META[scoreInfo.rank].order >= (RANK_META[prev?.rank]?.order || 0)) ? scoreInfo.rank : prev.rank;
        const prevNormalScore = typeof prev?.bestScoreNormal === "number" ? prev.bestScoreNormal : (prev && !prev.hard ? (prev.bestScore || 0) : 0);
        const prevHardScore = typeof prev?.bestScoreHard === "number" ? prev.bestScoreHard : (prev && prev.hard ? (prev.bestScore || 0) : 0);
        const prevNormalRank = prev?.rankNormal || (prev && !prev.hard ? prev.rank : null);
        const prevHardRank = prev?.rankHard || (prev && prev.hard ? prev.rank : null);
        const bestScoreNormal = game.isHard ? prevNormalScore : Math.max(prevNormalScore, scoreInfo.total);
        const bestScoreHard = game.isHard ? Math.max(prevHardScore, scoreInfo.total) : prevHardScore;
        const rankNormal = game.isHard ? prevNormalRank : ((RANK_META[scoreInfo.rank].order >= (RANK_META[prevNormalRank]?.order || 0)) ? scoreInfo.rank : prevNormalRank);
        const rankHard = game.isHard ? ((RANK_META[scoreInfo.rank].order >= (RANK_META[prevHardRank]?.order || 0)) ? scoreInfo.rank : prevHardRank) : prevHardRank;
        progress.cleared[st.id] = {
          bestTime,
          bestScore,
          rank: bestRank,
          hard: (prev && prev.hard) || game.isHard,
          bestScoreNormal,
          bestScoreHard,
          rankNormal,
          rankHard,
        };
        persistSave();
        submitSoloRanking(scoreInfo);
      }
      dom.resultBadge.textContent = `VICTORY! RANK ${scoreInfo.rank}`;
      dom.resultBadge.className = "result-badge";
      dom.resultTitle.textContent = `STAGE ${st.code} ${game.fantasy ? "領地制圧完了！" : "校舎制圧完了！"}`;
      dom.resultSummary.textContent = `${st.name}の全敵勢力を撃破！${scoreInfo.tags?.length ? `（${scoreInfo.tags.join(" · ")}）` : ""}`;
      dom.resultNext.hidden = currentStageIndex >= game.campaign.stages.length - 1;
      dom.resultNext.textContent = "次のステージへ ▶";
    } else {
      SE.lose();
      dom.resultBadge.textContent = "DEFEAT";
      dom.resultBadge.className = "result-badge defeat";
      dom.resultTitle.textContent = "全拠点が陥落しました…";
      dom.resultSummary.textContent = game.fantasy
        ? "兵舎を確保して補充を速め、3属性ドラゴンと兵種相性を活用しましょう。"
        : "序盤に⚡部室を確保し、複数拠点をなぞって一斉攻撃するのがコツ！";
      dom.resultNext.hidden = true;
    }

    dom.resultStats.innerHTML = `
      <div class="result-stat"><span>クリア時間</span><strong>${formatTime(game.elapsed)}</strong></div>
      <div class="result-stat"><span>拠点制圧数</span><strong>${game.players[1].captures}</strong></div>
      ${scoreHtml || `<div class="result-stat"><span>難易度</span><strong>${game.isHard ? "HARD" : "NORMAL"}</strong></div>`}
    `;
    dom.resultModal.hidden = false;
  }

  function finishPvp(winnerOwner) {
    if (game.over) return;
    game.over = true;
    game.winnerOwner = winnerOwner;
    game.shake = 0;
    game.flashTimer = 0;
    if (game.pvp?.mode === "online-host") {
      broadcastPvpState();
      window.ConquestPvp?.send({ t: "fx", kind: "over", winnerOwner });
    }
    CQMusic.setState({ intensity: "calm", stageIndex: game.stageIndex, skillActive: false });
    const meWon = winnerOwner === localOwner();
    const mePvp = getPlayerState(localOwner());
    if (mePvp) {
      window.GameReactions?.show({
        container: dom.canvas.parentElement,
        speakerId: `hero-${mePvp.cmd.id}`,
        situation: meWon ? "win" : "lose",
        mood: meWon ? "win" : "lose",
        slot: "player",
        priority: true,
        fantasy: game.fantasy,
      });
    }
    if (game.pvp?.mode === "local" || meWon) SE.win();
    else SE.lose();

    dom.resultRankStatus.hidden = true;
    dom.resultRankingBtn.hidden = true;
    dom.resultNext.hidden = true;
    dom.resultRetry.hidden = game.pvp?.mode === "online-guest";
    dom.resultRetry.textContent = "もう一度対戦（リマッチ）";

    if (winnerOwner === 1 || winnerOwner === 2) {
      const winner = game.players[winnerOwner];
      dom.resultBadge.textContent = game.pvp.mode === "local" ? (winnerOwner === 1 ? "P1 WIN!" : "P2 WIN!") : (meWon ? "VICTORY!" : "DEFEAT");
      dom.resultBadge.className = "result-badge" + (game.pvp.mode !== "local" && !meWon ? " defeat" : "");
      dom.resultTitle.textContent = `${winnerOwner === 1 ? "🔵" : "🔴"} ${winner.name} の勝利！`;
      dom.resultSummary.textContent = `${game.stage.name}（${game.campaign.title}）の対人戦が決着しました！`;
    } else {
      dom.resultBadge.textContent = "DRAW";
      dom.resultBadge.className = "result-badge";
      dom.resultTitle.textContent = "引き分け！";
      dom.resultSummary.textContent = "両軍同時に全滅しました。";
    }

    dom.resultStats.innerHTML = `
      <div class="result-stat"><span>対戦時間</span><strong>${formatTime(game.elapsed)}</strong></div>
      <div class="result-stat"><span>P1 制圧数</span><strong>${game.players[1].captures}</strong></div>
      <div class="result-stat"><span>P2 制圧数</span><strong>${game.players[2].captures}</strong></div>
    `;
    dom.resultModal.hidden = false;
  }

  // --- Online PvP Networking Sync ---
  function broadcastPvpState() {
    if (!game || game.pvp?.mode !== "online-host") return;
    window.ConquestPvp?.send({
      t: "state",
      e: Math.round(game.elapsed * 100) / 100,
      b: game.bases.map((b) => [b.owner, Math.round(b.pop * 10) / 10, b.level, b.training, b.garrison, Math.round(b.frozenTimer * 10) / 10]),
      s: game.squads.map((s) => [s.owner, Math.round(s.x), Math.round(s.y), s.tx, s.ty, Math.round(s.count * 10) / 10, s.troop, s.training, Math.round(s.heading.x * 100) / 100, Math.round(s.heading.y * 100) / 100, s.slowTimer > 0 ? 1 : 0]),
      p: {
        1: [Math.round(game.players[1].skillCooldown * 10) / 10, Math.round(game.players[1].skillActiveTimer * 10) / 10, game.players[1].captures],
        2: [Math.round(game.players[2].skillCooldown * 10) / 10, Math.round(game.players[2].skillActiveTimer * 10) / 10, game.players[2].captures],
      },
    });
  }

  function applyPvpState(msg) {
    if (!game || game.pvp?.mode !== "online-guest") return;
    game.elapsed = msg.e || game.elapsed;
    if (Array.isArray(msg.b)) {
      msg.b.forEach((row, idx) => {
        const b = game.bases[idx];
        if (!b) return;
        const prevOwner = b.owner;
        b.owner = row[0];
        b.pop = row[1];
        b.level = row[2];
        b.training = row[3];
        b.garrison = row[4];
        b.frozenTimer = row[5];
        if (prevOwner !== b.owner) {
          b.pulse = 1;
          spawnRing(b.x, b.y, b.radius * 2.2, FACTIONS[b.owner].color);
          spawnParticles(b.x, b.y, FACTIONS[b.owner].color, 14, true);
          if (b.owner === 2) SE.capture(1);
          else if (prevOwner === 2) SE.lost();
        }
      });
    }
    if (Array.isArray(msg.s)) {
      game.squads = msg.s.map((row) => {
        const troop = row[6];
        const count = row[5];
        const dots = [];
        if (!game.fantasy) {
          const dc = Math.min(14, Math.max(4, Math.ceil(count / 2.5)));
          for (let i = 0; i < dc; i++) {
            const ang = (Math.PI * 2 * i) / dc;
            dots.push({ ox: Math.cos(ang) * 7, oy: Math.sin(ang) * 7, phase: i });
          }
        }
        return {
          owner: row[0],
          x: row[1],
          y: row[2],
          tx: row[3],
          ty: row[4],
          count,
          troop,
          training: row[7],
          heading: { x: row[8], y: row[9] },
          slowTimer: row[10] ? 1 : 0,
          hitFlash: 0,
          baseSpeed: 88,
          dots,
        };
      });
    }
    if (msg.p) {
      for (const k of [1, 2]) {
        if (msg.p[k] && game.players[k]) {
          game.players[k].skillCooldown = msg.p[k][0];
          game.players[k].skillActiveTimer = msg.p[k][1];
          game.players[k].captures = msg.p[k][2];
        }
      }
    }
  }

  function handlePvpMessage(msg) {
    if (!msg || !msg.t) return;
    const activeRole = pvpLobby.role || window.ConquestPvp?.getRole();
    if (msg.t === "hello" && activeRole === "host") {
      pvpLobby.role = "host";
      pvpLobby.guestInfo = { name: cleanName(msg.name) || "友人(P2)", commanderId: msg.commanderId ?? 1, skillSlot: msg.skillSlot ?? 0 };

      // If host is already mid-match, immediately resync & resume the match for the reconnecting guest!
      if (game?.pvp?.mode === "online-host" && !game.over) {
        const cfg = game.pvp;
        window.ConquestPvp?.send({
          t: "start",
          campaign: cfg.campaign,
          stageIndex: game.stageIndex,
          cpuChaos: !!cfg.cpuChaos,
          p1Name: cfg.p1Name,
          p2Name: pvpLobby.guestInfo.name,
          p1CmdId: cfg.p1CmdId,
          p2CmdId: cfg.p2CmdId,
          p1SkillSlot: cfg.p1SkillSlot,
          p2SkillSlot: cfg.p2SkillSlot,
        });
        setTimeout(() => broadcastPvpState(), 120);
        showToast(`✅ ${pvpLobby.guestInfo.name} が再接続しました！`);
        return;
      }

      dom.pvpHostStatus.textContent = `✅ ${pvpLobby.guestInfo.name}（${getCommander(pvpLobby.guestInfo.commanderId).name}）が参加しました！`;
      dom.pvpStartOnlineBtn.disabled = false;
      sendLobbyConfigToGuest();
    } else if (msg.t === "lobby" && activeRole === "guest") {
      pvpLobby.role = "guest";
      if (pvpLobby.helloRetryTimer) { clearTimeout(pvpLobby.helloRetryTimer); pvpLobby.helloRetryTimer = null; }
      pvpLobby.hostInfo = msg;
      const camp = CAMPAIGNS[msg.campaign] || CAMPAIGNS.fantasy;
      const st = camp.stages[msg.stageIndex] || camp.stages[0];
      dom.pvpGuestStatus.textContent = `✅ 接続済み！ホスト「${msg.hostName}」の設定：${camp.title} / STAGE ${st.code} ${st.name}${msg.cpuChaos ? "（CPU乱戦）" : "（1v1）"} — 開始待ち...`;
    } else if (msg.t === "start" && activeRole === "guest") {
      pvpLobby.role = "guest";
      if (pvpLobby.helloRetryTimer) { clearTimeout(pvpLobby.helloRetryTimer); pvpLobby.helloRetryTimer = null; }
      dom.pvpModal.hidden = true;
      startStage(msg.stageIndex, {
        mode: "online-guest",
        localOwner: 2,
        campaign: msg.campaign,
        cpuChaos: !!msg.cpuChaos,
        p1Name: msg.p1Name,
        p2Name: msg.p2Name,
        p1CmdId: msg.p1CmdId,
        p2CmdId: msg.p2CmdId,
        p1SkillSlot: msg.p1SkillSlot,
        p2SkillSlot: msg.p2SkillSlot,
      });
    } else if (msg.t === "cmd" && game?.pvp?.mode === "online-host") {
      if (msg.kind === "dispatch") {
        const target = game.bases[msg.targetId];
        if (target && Array.isArray(msg.sources)) {
          dispatchFromMultiple(msg.sources, target, 2, Math.max(0.25, Math.min(1, Number(msg.ratio) || 0.5)), msg.troop);
        }
      } else if (msg.kind === "upgrade") {
        const b = game.bases[msg.baseId];
        if (b && b.owner === 2 && canUpgradeBase(b, 2)) upgradeBase(b);
      } else if (msg.kind === "train") {
        const b = game.bases[msg.baseId];
        if (b && b.owner === 2) trainBase(b);
      } else if (msg.kind === "skill") {
        triggerSkillForOwner(2);
      }
    } else if (msg.t === "state") {
      applyPvpState(msg);
    } else if (msg.t === "fx") {
      if (msg.kind === "skill") {
        SE.skill();
        showSkillCutin(getCommander(msg.cmdId), msg.title, msg.owner);
      } else if (msg.kind === "over") {
        finishPvp(msg.winnerOwner);
      }
    }
  }

  // --- HUD Updates ---
  function updateHud(forceInspector) {
    if (!game) return;
    const totals = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const baseCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };

    for (const b of game.bases) {
      if (b.owner > 0) {
        totals[b.owner] += Math.floor(b.pop);
        baseCounts[b.owner] += 1;
      }
    }
    for (const s of game.squads) {
      if (s.owner > 0 && s.count > 0) totals[s.owner] += game.fantasy && isDragonTroop(s.troop) ? 1 : Math.floor(s.count);
    }

    const activeFactions = [1, 2, 3, 4].filter((f) => totals[f] > 0 || baseCounts[f] > 0);
    const grandTotal = activeFactions.reduce((sum, f) => sum + totals[f], 0) || 1;

    // Reuse persistent .power-seg nodes so CSS width transitions stay smooth
    if (dom.powerBar.children.length !== 4) {
      dom.powerBar.innerHTML = [1, 2, 3, 4]
        .map((f) => `<div class="power-seg" data-faction="${f}" style="width:0%;background:${FACTIONS[f].color}"></div>`)
        .join("");
    }
    for (let idx = 0; idx < 4; idx++) {
      const f = idx + 1;
      const seg = dom.powerBar.children[idx];
      const pct = totals[f] > 0 ? (totals[f] / grandTotal) * 100 : 0;
      seg.style.width = `${pct.toFixed(1)}%`;
    }

    const legendSig = activeFactions.map((f) => `${f}:${totals[f]}`).join("|");
    if (dom.powerLegend.dataset.sig !== legendSig) {
      dom.powerLegend.dataset.sig = legendSig;
      dom.powerLegend.innerHTML = activeFactions.map((f) => {
        const label = game.pvp && game.players[f]
          ? (f === 1 ? `P1 ${game.players[1].name}` : `P2 ${game.players[2].name}`)
          : (game.fantasy ? FANTASY_FACTION_NAMES[f].replace("（あなた）", "") : FACTIONS[f].short);
        return `<span class="power-legend-item"><span class="power-dot" style="background:${FACTIONS[f].color}"></span>${escapeHtml(label)} ${totals[f]}</span>`;
      }).join("");
    }

    const meOwner = localOwner();
    const me = getPlayerState(meOwner) || game.players[1];
    const enemyBases = [1, 2, 3, 4].filter((f) => f !== meOwner).reduce((sum, f) => sum + baseCounts[f], 0);
    dom.statTime.textContent = formatTime(game.elapsed);
    dom.statBases.textContent = `${baseCounts[meOwner]} / ${game.bases.length}`;
    dom.statTroops.textContent = String(totals[meOwner]);
    dom.statCaptures.textContent = String(me.captures);
    dom.statEnemies.textContent = String(enemyBases);

    // Local player skill button
    const ready = me.skillCooldown <= 0;
    dom.commanderSkillBtn.disabled = !ready;
    dom.commanderSkillBtn.classList.toggle("ready", ready);
    dom.skillCd.textContent = ready ? "READY!" : `${Math.ceil(me.skillCooldown)}s`;

    // Local 2P P2 controls
    if (game.pvp?.mode === "local" && game.players[2]) {
      const p2 = game.players[2];
      const p2Ready = p2.skillCooldown <= 0;
      dom.p2SkillBtn.disabled = !p2Ready;
      dom.p2SkillBtn.classList.toggle("ready", p2Ready);
      dom.p2SkillCd.textContent = p2Ready ? "READY!" : `${Math.ceil(p2.skillCooldown)}s`;
      const p2Sel = selectedByOwner[2] !== null ? game.bases[selectedByOwner[2]] : null;
      const p2CanUp = canUpgradeBase(p2Sel, 2);
      dom.p2UpgradeBtn.disabled = !p2CanUp;
      dom.p2UpgradeBtn.textContent = p2Sel?.owner === 2 && p2Sel.level < 3 ? `⬆ Lv.${p2Sel.level + 1} (-${getBaseUpgradeCost(p2Sel)})` : "⬆ 強化";
      if (game.fantasy) {
        const tc = p2Sel?.owner === 2 ? getTrainingCost(p2Sel) : null;
        dom.p2TrainBtn.disabled = !(tc !== null && p2Sel.pop >= tc + 2);
        dom.p2TrainBtn.textContent = tc !== null ? `⚔ 訓練 (-${tc})` : "⚔ 訓練";
      }
    }

    const selBase = selectedByOwner[meOwner] !== null ? game.bases[selectedByOwner[meOwner]] : null;
    updateDragonStatus();

    // Dynamic BGM
    const playerShare = totals[meOwner] / grandTotal;
    const totalSquads = game.squads.length;
    let musicInt = "skirmish";
    if (playerShare < 0.24 || enemyBases <= 2) musicInt = "climax";
    else if (totalSquads >= 5 || game.elapsed > 45) musicInt = "intense";
    const anySkillActive = Object.values(game.players).some((p) => p.skillActiveTimer > 0);
    CQMusic.setState({ intensity: musicInt, stageIndex: game.stageIndex, skillActive: anySkillActive });

    if (forceInspector || (game.fantasy && selBase)) updateInspector();
    else updateUpgradeButtons(selBase);
  }

  function updateUpgradeButtons(selBase) {
    const owner = localOwner();
    const upgradeLabel = game.fantasy ? "♜ 城壁" : "⬆";
    if (selBase && selBase.owner === owner && selBase.level < 3) {
      const cost = getBaseUpgradeCost(selBase);
      const ok = canUpgradeBase(selBase, owner);
      dom.upgradeSelectedBtn.disabled = !ok;
      dom.upgradeSelectedBtn.classList.toggle("can-upgrade", ok);
      dom.upgradeSelectedBtn.textContent = `${upgradeLabel} Lv.${selBase.level + 1} (−${cost})`;
    } else {
      dom.upgradeSelectedBtn.disabled = true;
      dom.upgradeSelectedBtn.classList.remove("can-upgrade");
      dom.upgradeSelectedBtn.textContent = game.fantasy ? "♜ 城壁を強化" : "⬆ 拠点強化";
    }
    if (game.fantasy) {
      const trainingCost = selBase?.owner === owner ? getTrainingCost(selBase) : null;
      const canTrain = trainingCost !== null && selBase.pop >= trainingCost + 2;
      dom.trainSelectedBtn.disabled = !canTrain;
      dom.trainSelectedBtn.classList.toggle("can-upgrade", canTrain);
      dom.trainSelectedBtn.textContent = trainingCost !== null
        ? `⚔ ${FANTASY_TRAINING[selBase.training].title}へ (−${trainingCost})`
        : selBase?.owner === owner ? "⚔ 精鋭兵まで訓練済み" : "⚔ 兵を訓練";
    }
  }

  function updateInspector() {
    const owner = localOwner();
    const selId = selectedByOwner[owner];
    if (game) updateUpgradeButtons(selId === null ? null : game.bases[selId]);
    updateDragonStatus();
    if (!game || selId === null) {
      dom.inspectorPortrait.hidden = true;
      dom.inspectorTitle.textContent = "拠点ガイド";
      if (game?.fantasy) {
        dom.inspectorBody.innerHTML = `
          <div class="type-legend">${Object.values(FANTASY_BASE_TYPES).map((type) =>
            `<div><strong>${type.icon} ${type.name}</strong><span>${type.desc}</span></div>`).join("")}</div>
          <p class="muted">城壁Lv.3＋訓練Lv.2以上の城から炎竜・氷竜・雷竜を出撃できます！</p>`;
        return;
      }
      dom.inspectorBody.innerHTML = `
        <div class="type-legend">
          <div><strong>🏫 教室</strong><span>標準拠点（バランス型）</span></div>
          <div><strong>⚡ 部室</strong><span>生産速度 1.5倍！最優先で確保</span></div>
          <div><strong>🛡️ 要塞</strong><span>防御力 1.45倍・上限大</span></div>
          <div><strong>📡 放送塔</strong><span>周囲の敵行軍隊を自動迎撃</span></div>
        </div>`;
      return;
    }
    const b = game.bases[selId];
    const t = game.campaign.types[b.type];
    const lv = getBaseLevelInfo(b);
    const fac = FACTIONS[b.owner];
    const maxPop = getBaseMaxPop(b);
    const cost = getBaseUpgradeCost(b);
    const training = FANTASY_TRAINING[b.training - 1];
    dom.inspectorPortrait.hidden = !game.fantasy;
    if (game.fantasy) {
      const portrait = FantasyArt.buildingPath(b.type);
      if (dom.inspectorPortrait.getAttribute("src") !== portrait) dom.inspectorPortrait.src = portrait;
    }
    const matchup = game.fantasy ? fantasyMatchup(selectedTroop, b.garrison) : 1;
    const matchupLabel = matchup > 1.01 ? "有利" : matchup < 0.99 ? "不利" : "互角";
    const trainingInfo = game.fantasy
      ? `<div><strong>守備兵</strong><span>${FANTASY_TROOPS[b.garrison].name}${b.owner === owner ? "" : ` ・ ${FANTASY_TROOPS[selectedTroop].name}は${matchupLabel}`}</span></div>
         <div><strong>訓練 Lv.${b.training} · ${training.title}</strong><span>攻撃 ${Math.round(training.attack * 100)}% / 行軍 ${Math.round(training.speed * 100)}%</span></div>`
      : "";

    dom.inspectorTitle.textContent = `${t.icon} ${b.name} (${lv.label})`;
    dom.inspectorBody.innerHTML = `
      <div class="type-legend">
        <div><strong>勢力</strong><span style="color:${fac.color};font-weight:700">${game.fantasy ? FANTASY_FACTION_NAMES[b.owner] : fac.name}</span></div>
        <div><strong>駐留兵力</strong><span>${Math.floor(b.pop)} / ${maxPop}${b.frozenTimer > 0 ? " ❄凍結中" : ""}</span></div>
        <div><strong>生産速度</strong><span>${getBaseProdRate(b).toFixed(2)} /秒</span></div>
        <div><strong>防御倍率</strong><span>${Math.round(getBaseDefense(b) * 100)}%</span></div>
        ${trainingInfo}
      </div>
      <p class="muted" style="margin:8px 0 0;font-size:.76rem">${t.desc}${b.owner === owner && cost ? `（ダブルタップで −${cost} 兵力、${game.fantasy ? "城壁 " : ""}Lv.${b.level + 1}）` : ""}</p>
    `;
  }

  // --- Rendering ---
  const mapLightByTheme = new Map();
  const stillScenery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fordWater = [
    [144, 152], [152, 171], [139, 188], [158, 205], [181, 220],
    [219, 234], [250, 242], [277, 249], [310, 276], [339, 290],
    [377, 291], [402, 301], [454, 310], [479, 325], [504, 332],
  ];
  const lightPalettes = {
    classroom: ["#ffd39225", "#29204454"],
    science: ["#c6f8ff21", "#14254462"],
    pool: ["#a5eaff24", "#1325445c"],
    rooftop: ["#ffd19723", "#2a20475e"],
    ford: ["#ffe6a328", "#2a32465e"],
    glacier: ["#c2e5ff25", "#182b585e"],
    volcano: ["#f78b512c", "#240e2766"],
    stormpeak: ["#becaff21", "#18193362"],
    dragonkeep: ["#ffbb6e29", "#1d103066"],
  };

  function mapLight(theme) {
    if (!mapLightByTheme.has(theme)) {
      const [key, shade] = lightPalettes[theme] || ["#f5dda51a", "#17152b58"];
      const light = ctx.createLinearGradient(0, 0, CQ_WIDTH * .8, CQ_HEIGHT);
      light.addColorStop(0, key);
      light.addColorStop(.46, "#14112124");
      light.addColorStop(1, shade);
      mapLightByTheme.set(theme, light);
    }
    return mapLightByTheme.get(theme);
  }

  function drawBackground() {
    const hasBackdrop = game.backdrop.complete && game.backdrop.naturalWidth;
    if (hasBackdrop) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(game.backdrop, 0, 0, CQ_WIDTH, CQ_HEIGHT);
      ctx.restore();
      ctx.fillStyle = mapLight(game.stage.theme);
    } else {
      ctx.fillStyle = "#1c1928";
    }
    ctx.fillRect(0, 0, CQ_WIDTH, CQ_HEIGHT);

    if (hasBackdrop && game.stage.theme === "ford" && !stillScenery.matches) {
      ctx.save();
      ctx.fillStyle = "#ddedf079";
      for (let i = 0; i < fordWater.length; i++) {
        const [x, y] = fordWater[i];
        const phase = game.elapsed * (1.9 + i % 3 * .3) + i * 2.4;
        const shimmer = Math.max(0, Math.sin(phase));
        ctx.globalAlpha = shimmer * .65;
        ctx.fillRect(x + Math.cos(phase) * 3, y, 3 + shimmer * 7, .85);
      }
      ctx.restore();
    }

    // Active skill screen aura
    for (const p of Object.values(game.players)) {
      if (p.skillActiveTimer > 0) {
        ctx.save();
        ctx.strokeStyle = p.cmd.skillColor || "#ffd16b";
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(game.elapsed * 8);
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, CQ_WIDTH - 8, CQ_HEIGHT - 8);
        ctx.restore();
      }
    }
  }

  function isBaseDragSelected(baseId) {
    for (const d of activeDrags.values()) {
      if (d.selectedIds.includes(baseId)) return true;
    }
    return false;
  }

  const baseGroundShadow = document.createElement("canvas");
  baseGroundShadow.width = baseGroundShadow.height = 96;
  const shadowContext = baseGroundShadow.getContext("2d");
  const shadowGradient = shadowContext.createRadialGradient(47, 46, 10, 48, 48, 47);
  shadowGradient.addColorStop(0, "#110d1cb0");
  shadowGradient.addColorStop(.52, "#110d1c82");
  shadowGradient.addColorStop(1, "#110d1c00");
  shadowContext.fillStyle = shadowGradient;
  shadowContext.fillRect(0, 0, 96, 96);

  const schoolBaseSprites = new Map();

  function schoolBaseSprite(type) {
    if (schoolBaseSprites.has(type)) return schoolBaseSprites.get(type);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const art = canvas.getContext("2d");
    const colors = {
      class: ["#d5cbb5", "#918676", "#6b554c"],
      club: ["#b3c4aa", "#647e73", "#454e48"],
      fort: ["#b3b5c0", "#777989", "#505362"],
      tower: ["#d5c5a8", "#887c68", "#564f59"],
    };
    const [lit, mid, dark] = colors[type];
    function face(points, color) {
      art.beginPath();
      for (const [x, y] of points) art.lineTo(x, y);
      art.closePath();
      art.fillStyle = color;
      art.fill();
    }
    const tall = type === "fort" ? 22 : 32;
    face([[13, tall+14], [62, tall+9], [82, tall], [32, tall+4]], lit);
    face([[13, tall+14], [62, tall+9], [62, 69], [13, 74]], mid);
    face([[62, tall+9], [82, tall], [82, 58], [62, 69]], dark);
    for (let x = 18; x < 58; x += 12) {
      const y = tall + 18 - (x - 18) / 10;
      art.fillStyle = dark;
      art.fillRect(x, y, 8, 11);
      art.fillStyle = type === "fort" ? "#a5a2a0" : "#a4c5cc";
      art.fillRect(x + 1, y + 1, 5, 5);
    }
    if (type === "tower") {
      face([[45, 36], [54, 36], [51, 7]], "#555c66");
      art.strokeStyle = "#d8d7d3";
      art.lineWidth = 2;
      for (const height of [11, 17, 23]) {
        art.beginPath();
        art.moveTo(38, height + 3);
        art.lineTo(63, height);
        art.stroke();
      }
    } else {
      art.fillStyle = dark;
      art.fillRect(type === "club" ? 44 : 27, tall + 34, 9, 10);
    }
    schoolBaseSprites.set(type, canvas);
    return canvas;
  }

  function drawBase(b) {
    const fac = FACTIONS[b.owner];
    const t = game.campaign.types[b.type];
    const maxPop = getBaseMaxPop(b);
    const ratio = Math.min(1, b.pop / maxPop);
    const scale = 1 + b.pulse * 0.14;
    const r = b.radius * scale;
    const meOwner = localOwner();

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.drawImage(baseGroundShadow, -r * 1.34, r * .02, r * 3.25, r * 1.45);

    if (t.turret && (b.owner === meOwner || selectedByOwner[meOwner] === b.id || hoverBaseId === b.id)) {
      ctx.beginPath();
      ctx.arc(0, 0, t.turretRange, 0, Math.PI * 2);
      ctx.strokeStyle = b.owner === 1 ? "rgba(76, 201, 240, 0.14)" : "rgba(255, 93, 115, 0.14)";
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const isDragSelected = isBaseDragSelected(b.id);
    const isHovered = hoverBaseId === b.id;
    const isSelected = selectedByOwner[1] === b.id || selectedByOwner[2] === b.id;
    if (isDragSelected || isSelected || isHovered) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
      ctx.strokeStyle = isDragSelected ? "#ffd16b" : isSelected ? "#ffffff" : "rgba(255,255,255,0.5)";
      ctx.lineWidth = isDragSelected ? 3 : 2;
      ctx.stroke();
    }

    if (b.level >= 3 && b.owner > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 209, 107, 0.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const ang = game.elapsed * 2.2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = "#ffd16b";
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * (r + 5), Math.sin(ang) * (r + 5), 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (b.hitFlash > 0) {
      const wobX = Math.sin(game.elapsed * 95 + b.id) * 3.2 * b.hitFlash;
      const wobY = Math.cos(game.elapsed * 82 + b.id) * 1.8 * b.hitFlash;
      ctx.translate(wobX, wobY);
    }
    ctx.beginPath();
    ctx.arc(0, 4, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.fill();

    if (game.fantasy) {
      FantasyArt.drawBase(ctx, b, fac, game.stage.theme, stillScenery.matches ? null : game.elapsed);
      ctx.beginPath();
      ctx.roundRect(-14, 8, 28, 18, 4);
      ctx.fillStyle = "#191625f2";
      ctx.fill();
      ctx.strokeStyle = b.frozenTimer > 0 ? "#7ce8ff" : fac.color;
      ctx.lineWidth = b.owner === meOwner ? 2.2 : 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(13, 17, 14, 13, 3);
      ctx.fillStyle = "#191625f2";
      ctx.fill();
      const gTroop = FANTASY_TROOPS[b.garrison] || FANTASY_TROOPS.infantry;
      ctx.fillStyle = gTroop.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 10px sans-serif";
      ctx.fillText(gTroop.name[0], 20, 24);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = fac.dark;
      ctx.fill();
      ctx.lineWidth = b.level === 3 ? 3.2 : b.level === 2 ? 2.5 : 1.8;
      ctx.strokeStyle = b.hitFlash > 0 ? "#fff0b4" : fac.color;
      ctx.stroke();
      const size = r * 2;
      ctx.drawImage(schoolBaseSprite(b.type), -r, -r - 3, size, size);
      ctx.beginPath();
      ctx.roundRect(-13, 3, 26, 17, 4);
      ctx.fillStyle = "#191625f2";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = fac.light;
      ctx.stroke();
    }

    if (b.owner > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.strokeStyle = b.frozenTimer > 0 ? "#7ce8ff" : fac.light;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.font = "12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (b.frozenTimer > 0) ctx.fillText("❄", -r * 0.68, -r * 0.68);

    if (canUpgradeBase(b, meOwner) || (game.pvp?.mode === "local" && canUpgradeBase(b, 2))) {
      const bob = Math.sin(game.elapsed * 7) * 2.2;
      ctx.fillStyle = "#ffd16b";
      ctx.beginPath();
      ctx.arc(r * 0.72, -r * 0.72 + bob, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#241914";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText("⬆", r * 0.72, -r * 0.72 + bob + 0.5);
    }

    ctx.font = `800 ${r > 27 ? 17 : 15}px "Barlow Condensed", sans-serif`;
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(15, 11, 24, 0.9)";
    ctx.strokeText(String(Math.floor(b.pop)), 0, game.fantasy ? 17 : 11);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(Math.floor(b.pop)), 0, game.fantasy ? 17 : 11);

    if (game.fantasy && b.owner > 0) {
      // Crisp Wall Lv (gold pips left) & Training Lv (cyan pips right) rendered above the badge
      for (let wl = 1; wl < b.level; wl++) {
        ctx.fillStyle = "#ffd16b";
        ctx.fillRect(-13 + (wl - 1) * 5, 25, 4, 2.5);
      }
      for (let tl = 1; tl < (b.training || 1); tl++) {
        ctx.fillStyle = "#7ce8ff";
        ctx.fillRect(5 + (tl - 1) * 5, 25, 4, 2.5);
      }
      // Subtle pulsing dragon-ready halo when castle meets dragon sortie conditions
      if (b.owner === meOwner && b.type === "fort" && b.level >= DRAGON_SORTIE.wall && (b.training || 1) >= DRAGON_SORTIE.training && b.pop >= DRAGON_SORTIE.cost + 2) {
        const pulseA = 0.45 + Math.sin(game.elapsed * 6) * 0.28;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 214, 102, ${pulseA.toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 6.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (!game.fantasy && b.level > 1 && b.owner > 0) {
      ctx.fillStyle = "#ffd16b";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText("★".repeat(b.level), 0, 23);
    }

    ctx.fillStyle = "#f6f1fc";
    ctx.font = "700 10px -apple-system, sans-serif";
    ctx.strokeStyle = "#181323";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeText(b.name, 0, r + 13);
    ctx.fillText(b.name, 0, r + 13);

    ctx.restore();
  }

  const marcherFrames = new Map();

  function marcherSprite(owner, facing, stride) {
    const key = owner * 8 + (facing > 0 ? 4 : 0) + stride;
    if (marcherFrames.has(key)) return marcherFrames.get(key);
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const art = sprite.getContext("2d");
    const fac = FACTIONS[owner];
    const swing = [0, 2, 0, -2][stride];
    art.fillStyle = "#17142178";
    art.beginPath();
    art.ellipse(16, 26, 11, 4, 0, 0, Math.PI * 2);
    art.fill();
    art.translate(16, 0);
    art.scale(facing, 1);
    art.fillStyle = "#1f2130";
    art.fillRect(-5 + swing, 19, 4, 8);
    art.fillRect(1 - swing, 19, 4, 8);
    art.fillStyle = fac.dark;
    art.fillRect(-7, 10, 13, 11);
    art.fillStyle = fac.color;
    art.fillRect(-6, 10, 10, 9);
    art.fillStyle = fac.light;
    art.fillRect(-4, 11, 3, 7);
    art.fillStyle = "#e7c6aa";
    art.fillRect(-2, 5, 7, 6);
    art.fillStyle = "#321f29";
    art.fillRect(-3, 3, 9, 4);
    art.fillStyle = "#171421";
    art.fillRect(3, 7, 1, 1);
    marcherFrames.set(key, sprite);
    return sprite;
  }

  function drawSquad(s) {
    const fac = FACTIONS[s.owner];
    ctx.save();
    ctx.translate(s.x, s.y);

    const badgeY = game.fantasy ? -FantasyArt.drawFormation(ctx, s, fac, game.elapsed) : -13;
    const dragon = game.fantasy && isDragonTroop(s.troop);
    const troopDef = FANTASY_TROOPS[s.troop] || FANTASY_TROOPS.fire_dragon;

    if (!game.fantasy) {
      const facing = s.heading.x < 0 ? -1 : 1;
      const marcherCount = Math.min(s.dots.length, 7, Math.max(2, Math.ceil(s.count / 3)));
      for (let i = 0; i < marcherCount; i++) {
        const d = s.dots[i];
        const stride = Math.floor(game.elapsed * (s.slowTimer > 0 ? 7 : 14) + d.phase) % 4;
        ctx.drawImage(marcherSprite(s.owner, facing, stride), d.ox - 7, d.oy - 7, 14, 14);
      }
    }

    ctx.fillStyle = "rgba(18, 16, 28, 0.88)";
    ctx.strokeStyle = dragon ? troopDef.color : fac.light;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(dragon ? -28 : -13, badgeY - 10, dragon ? 56 : 26, 17, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = '800 11px "Barlow Condensed", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(dragon ? `${troopDef.short || "竜"} ${Math.ceil(s.count)}` : String(Math.ceil(s.count)), 0, badgeY - 1);

    ctx.restore();
  }

  function formationSpeed(base, troop) {
    const training = FANTASY_TRAINING[base.training - 1];
    const troopDef = FANTASY_TROOPS[troop] || FANTASY_TROOPS.infantry;
    return 88 * training.speed * (game.fantasy ? troopDef.speed : 1);
  }

  function estimateArrival(base, target, troop) {
    if (base.pop < 2 || (game.fantasy && isDragonTroop(troop) && dragonBlock(base, target))) return Infinity;
    const distance = Math.max(0, Math.hypot(target.x - base.x, target.y - base.y)
      - base.radius - 4 - target.radius * .7);
    const modifier = getPlayerState(base.owner)?.cmd.bonuses.speedMul ?? 1;
    const speed = game.pvp && game.pvp.mode !== "local" ? 1 : SPEEDS[speedIndex];
    return distance / (formationSpeed(base, troop) * modifier * speed);
  }

  function drawDragLines() {
    for (const drag of activeDrags.values()) {
      if (!drag.selectedIds.length) continue;
      const targetBase = drag.hoverBaseId !== null ? game.bases[drag.hoverBaseId] : null;
      const tx = targetBase ? targetBase.x : drag.pointer.x;
      const ty = targetBase ? targetBase.y : drag.pointer.y;
      const isReinforce = Boolean(targetBase && targetBase.owner === drag.owner && drag.selectedIds.some((id) => id !== targetBase.id));
      const troop = drag.owner === localOwner() ? selectedTroop : p2SelectedTroop;
      const isDragon = game.fantasy && isDragonTroop(troop);
      let firstArrival = Infinity;
      let totalSend = 0;

      ctx.save();
      for (const id of drag.selectedIds) {
        const b = game.bases[id];
        if (!b || b.owner !== drag.owner || (targetBase && targetBase.id === b.id)) continue;
        if (isDragon) {
          if (!totalSend && b.type === "fort" && b.level >= DRAGON_SORTIE.wall && (b.training || 1) >= DRAGON_SORTIE.training && b.pop >= DRAGON_SORTIE.cost + 2) {
            totalSend = DRAGON_SORTIE.health;
          }
        } else {
          const cnt = Math.floor(b.pop * sendRatio);
          if (cnt >= 1 && b.pop - cnt >= 1) totalSend += cnt;
        }
        if (targetBase && (!isDragon || !Number.isFinite(firstArrival))) {
          firstArrival = Math.min(firstArrival, estimateArrival(b, targetBase, troop));
        }

        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(tx, ty);
        ctx.strokeStyle = isReinforce ? "rgba(134, 214, 178, 0.92)" : (drag.owner === 2 ? "rgba(255, 118, 138, 0.9)" : "rgba(255, 209, 107, 0.9)");
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -game.elapsed * 45;
        ctx.stroke();
        ctx.setLineDash([]);

        const ang = Math.atan2(ty - b.y, tx - b.x);
        const ax = tx - Math.cos(ang) * (targetBase ? targetBase.radius + 6 : 4);
        const ay = ty - Math.sin(ang) * (targetBase ? targetBase.radius + 6 : 4);
        ctx.fillStyle = isReinforce ? "#86d6b2" : (drag.owner === 2 ? "#ff768a" : "#ffd16b");
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - Math.cos(ang - 0.45) * 11, ay - Math.sin(ang - 0.45) * 11);
        ctx.lineTo(ax - Math.cos(ang + 0.45) * 11, ay - Math.sin(ang + 0.45) * 11);
        ctx.closePath();
        ctx.fill();
      }

      if (targetBase && targetBase.id !== drag.startBaseId && drag.snapped) {
        ctx.beginPath();
        ctx.arc(targetBase.x, targetBase.y, targetBase.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = isReinforce ? "#86d6b2" : "#ffd16b";
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }

      if (isReinforce && targetBase) {
        ctx.beginPath();
        ctx.arc(targetBase.x, targetBase.y, targetBase.radius + 8, 0, Math.PI * 2);
        ctx.strokeStyle = "#86d6b2";
        ctx.lineWidth = 3;
        ctx.stroke();

        const label = totalSend > 0 ? `+${totalSend} 増援` : "+増援";
        ctx.fillStyle = "rgba(22, 46, 40, 0.92)";
        ctx.strokeStyle = "#86d6b2";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(targetBase.x - 32, targetBase.y - targetBase.radius - 26, 64, 18, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#86d6b2";
        ctx.font = "bold 11px -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, targetBase.x, targetBase.y - targetBase.radius - 17);
      } else if (targetBase && targetBase.owner !== drag.owner) {
        const defPop = Math.floor(targetBase.pop);
        const x = Math.max(54, Math.min(CQ_WIDTH - 54, targetBase.x));
        const y = Math.max(6, targetBase.y - targetBase.radius - 26);
        let pillText = isDragon ? `🐉 出撃 vs ${defPop}` : `⚔ ${totalSend} vs ${defPop}`;
        let color = totalSend > defPop * 1.1 ? "#9ef0be" : totalSend >= defPop * 0.85 ? "#ffe394" : "#ffa0a6";
        if (game.fantasy) {
          const advantage = fantasyMatchup(troop, targetBase.garrison);
          const tag = advantage > 1.01 ? "有利" : advantage < 0.99 ? "不利" : "互角";
          pillText = isDragon ? `🐉 出撃 · ${tag}` : `⚔ ${totalSend} vs ${defPop} · ${tag}`;
          color = advantage > 1.01 ? "#a4e8b3" : advantage < 0.99 ? "#ffa0a6" : color;
        }
        const pw = Math.max(82, pillText.length * 7.2 + 16);
        ctx.beginPath();
        ctx.roundRect(x - pw / 2, y, pw, 19, 5);
        ctx.fillStyle = "#191625f5";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.font = "800 11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pillText, x, y + 10);
      }
      if (targetBase && Number.isFinite(firstArrival)) {
        const x = Math.max(34, Math.min(CQ_WIDTH - 34, targetBase.x));
        const y = Math.min(CQ_HEIGHT - 18, targetBase.y + targetBase.radius + 19);
        ctx.beginPath();
        ctx.roundRect(x - 33, y, 66, 16, 4);
        ctx.fillStyle = "#171523ee";
        ctx.fill();
        ctx.fillStyle = "#fff3d3";
        ctx.font = '800 11px "Barlow Condensed", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`先着 約${Math.max(.1, firstArrival).toFixed(1)}秒`, x, y + 8);
      }
      ctx.restore();
    }
  }

  function render() {
    if (!game) return;
    ctx.save();
    drawBackground();
    if (game.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }

    for (const r of game.rings) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    for (const b of game.beams) {
      ctx.save();
      ctx.beginPath();
      if (b.style) {
        const isFire = b.style === "fire_dragon" || b.style === "dragon";
        const isIce = b.style === "ice_dragon";
        const isStorm = b.style === "storm_dragon";
        const isDrag = isFire || isIce || isStorm;
        const progress = 1 - b.life / b.duration;
        const tail = Math.max(0, progress - (isDrag ? 0.65 : 0.33));
        const dx = b.x2 - b.x1;
        const dy = b.y2 - b.y1;
        if (isStorm) {
          // Jagged lightning bolt (2-pass glow without software shadowBlur)
          ctx.moveTo(b.x1, b.y1);
          for (let k = 1; k <= 4; k++) {
            const t = k / 5;
            const jx = (Math.random() - 0.5) * 16;
            const jy = (Math.random() - 0.5) * 16;
            ctx.lineTo(b.x1 + dx * t + jx, b.y1 + dy * t + jy);
          }
          ctx.lineTo(b.x2, b.y2);
          ctx.strokeStyle = "rgba(200, 140, 255, 0.35)";
          ctx.lineWidth = 11;
          ctx.stroke();
          ctx.strokeStyle = "#ffe066";
          ctx.lineWidth = 4;
        } else {
          ctx.moveTo(b.x1 + dx * tail, b.y1 + dy * tail);
          ctx.lineTo(b.x1 + dx * progress, b.y1 + dy * progress);
          const col = isFire ? "#ff9248" : isIce ? "#7ce8ff" : b.style === "mage" ? "#d8bcff" : "#f9dfa6";
          if (isDrag || b.style === "mage") {
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = isDrag ? 16 : 9;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = isDrag ? 8 : b.style === "mage" ? 3.8 : 2;
        }
      } else {
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = b.life / 0.16;
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const b of game.bases) drawBase(b);
    drawDragLines();
    for (const s of game.squads) drawSquad(s);

    for (const p of game.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.star) {
        const s = p.size * 1.45;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.36, p.y - s * 0.36);
        ctx.lineTo(p.x + s, p.y);
        ctx.lineTo(p.x + s * 0.36, p.y + s * 0.36);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.36, p.y + s * 0.36);
        ctx.lineTo(p.x - s, p.y);
        ctx.lineTo(p.x - s * 0.36, p.y - s * 0.36);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pop of game.popups) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.font = pop.big ? '800 16px "Barlow Condensed", sans-serif' : '700 12px sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#000000";
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    if (game.flashTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.24, game.flashTimer * 0.75);
      ctx.fillStyle = game.flashColor || "#ffffff";
      ctx.fillRect(0, 0, CQ_WIDTH, CQ_HEIGHT);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const speed = (game?.pvp && game.pvp.mode !== "local") ? 1 : SPEEDS[speedIndex];
    const totalDt = rawDt * speed;
    const substeps = speed > 1.5 ? 2 : 1;
    for (let i = 0; i < substeps; i++) stepSimulation(totalDt / substeps);
    render();
    rafId = requestAnimationFrame(loop);
  }

  // --- Pointer / Multi-Touch Handling ---
  function getCanvasCoords(e) {
    const rect = dom.canvas.getBoundingClientRect();
    if (document.documentElement.dataset.forceLandscape === "true") {
      return {
        x: ((e.clientY - rect.top) / rect.height) * CQ_WIDTH,
        y: (1 - (e.clientX - rect.left) / rect.width) * CQ_HEIGHT,
      };
    }
    return {
      x: ((e.clientX - rect.left) / rect.width) * CQ_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CQ_HEIGHT,
    };
  }

  function hitTestBase(x, y, pad = 10) {
    if (!game) return null;
    let nearest = null;
    let priority = Infinity;
    for (const base of game.bases) {
      const dx = x - base.x;
      const dy = y - base.y;
      const distanceSquared = dx * dx + dy * dy;
      if (distanceSquared > (base.radius + pad) ** 2) continue;
      const inside = distanceSquared <= base.radius ** 2;
      // Prefer the visible footprint, then whichever center is closest.
      const score = (inside ? 0 : 1) + distanceSquared / (CQ_WIDTH ** 2 + CQ_HEIGHT ** 2);
      if (score < priority) {
        priority = score;
        nearest = base;
      }
    }
    return nearest;
  }

  function isControllableOwner(owner) {
    if (!game) return false;
    if (game.pvp?.mode === "local") return owner === 1 || owner === 2;
    return owner === localOwner();
  }

  dom.canvas.addEventListener("pointerdown", (e) => {
    if (!game || game.over) return;
    e.preventDefault();
    CQMusic.unlock();
    const pt = getCanvasCoords(e);
    const hit = hitTestBase(pt.x, pt.y, 12);
    const meOwner = localOwner();

    if (allAttackMode && hit) {
      const allIds = game.bases.filter((b) => b.owner === meOwner && b.id !== hit.id).map((b) => b.id);
      if (allIds.length) {
        dispatchFromMultiple(allIds, hit, meOwner);
        allAttackMode = false;
        dom.allAttackBtn.classList.remove("active");
        return;
      }
    }

    if (hit && isControllableOwner(hit.owner)) {
      const owner = hit.owner;
      const now = performance.now();
      const lt = lastTapByOwner[owner];
      if (lt.id === hit.id && now - lt.time < 340) {
        lastTapByOwner[owner] = { id: null, time: 0 };
        if (canUpgradeBase(hit, owner)) {
          if (game.pvp?.mode === "online-guest") {
            window.ConquestPvp?.send({ t: "cmd", kind: "upgrade", baseId: hit.id });
          } else {
            upgradeBase(hit);
          }
          return;
        }
      }
      lastTapByOwner[owner] = { id: hit.id, time: now };

      const prevSel = selectedByOwner[owner];
      activeDrags.set(e.pointerId, {
        owner,
        selectedIds: [hit.id],
        startBaseId: hit.id,
        startPt: { x: pt.x, y: pt.y },
        moved: false,
        prevSelected: prevSel,
        pointer: pt,
        hoverBaseId: hit.id,
      });
      selectedByOwner[owner] = hit.id;
      hoverBaseId = hit.id;
      try { dom.canvas.setPointerCapture(e.pointerId); } catch {}
      updateInspector();
    } else if (hit) {
      if (game.pvp?.mode === "local") return;
      const selId = selectedByOwner[meOwner];
      if (selId !== null && game.bases[selId] && game.bases[selId].owner === meOwner) {
        dispatchFromMultiple([selId], hit, meOwner);
      } else {
        selectedByOwner[meOwner] = hit.id;
        updateInspector();
      }
    } else if (game.pvp?.mode !== "local") {
      selectedByOwner[meOwner] = null;
      updateInspector();
    }
  });

  function findFlickSnapTarget(drag, pt) {
    const fdx = pt.x - drag.startPt.x;
    const fdy = pt.y - drag.startPt.y;
    const fLen = Math.hypot(fdx, fdy);
    if (fLen < 24) return null;
    const fx = fdx / fLen;
    const fy = fdy / fLen;
    let best = null;
    let bestScore = Infinity;
    for (const b of game.bases) {
      if (drag.selectedIds.includes(b.id)) continue;
      const bdx = b.x - drag.startPt.x;
      const bdy = b.y - drag.startPt.y;
      const bDist = Math.hypot(bdx, bdy);
      if (bDist < 10) continue;
      const dot = (bdx * fx + bdy * fy) / bDist;
      if (dot >= 0.82) {
        const score = bDist * (1.25 - dot);
        if (score < bestScore) { bestScore = score; best = b; }
      }
    }
    return best;
  }

  dom.canvas.addEventListener("pointermove", (e) => {
    if (!game) return;
    const pt = getCanvasCoords(e);
    const hit = hitTestBase(pt.x, pt.y, 12);
    hoverBaseId = hit ? hit.id : null;

    const drag = activeDrags.get(e.pointerId);
    if (!drag) return;
    drag.pointer = pt;
    if (Math.hypot(pt.x - drag.startPt.x, pt.y - drag.startPt.y) > 10) drag.moved = true;

    if (hit && hit.owner === drag.owner && !drag.selectedIds.includes(hit.id)) {
      drag.moved = true;
      drag.selectedIds.push(hit.id);
      playTone(520 + drag.selectedIds.length * 40, 0.05, "sine", 0.06);
    }
    const snapped = !hit && drag.moved ? findFlickSnapTarget(drag, pt) : null;
    drag.snapped = Boolean(snapped);
    drag.hoverBaseId = hit ? hit.id : (snapped ? snapped.id : null);
  });

  function endDrag(e) {
    const drag = activeDrags.get(e.pointerId);
    if (!drag || !game) return;
    activeDrags.delete(e.pointerId);
    const pt = getCanvasCoords(e);
    let hit = hitTestBase(pt.x, pt.y, 18);
    // Directional flick snap: fast flick from friendly base snaps to nearest base along flick vector!
    if (!hit && drag.moved) {
      hit = findFlickSnapTarget(drag, pt);
    }
    const troop = drag.owner === localOwner() ? selectedTroop : p2SelectedTroop;

    if (hit) {
      const sources = drag.selectedIds.filter((id) => id !== hit.id);
      if (sources.length) {
        dispatchFromMultiple(sources, hit, drag.owner);
        if (hit.owner === drag.owner) {
          selectedByOwner[drag.owner] = hit.id;
          updateInspector();
        }
      } else if (!drag.moved && hit.id === drag.startBaseId && hit.owner === drag.owner && !(game.fantasy && isDragonTroop(troop))) {
        if (
          drag.prevSelected !== null &&
          drag.prevSelected !== hit.id &&
          game.bases[drag.prevSelected] &&
          game.bases[drag.prevSelected].owner === drag.owner
        ) {
          dispatchFromMultiple([drag.prevSelected], hit, drag.owner);
          selectedByOwner[drag.owner] = null;
          updateInspector();
        }
      }
    }
    if (!activeDrags.size) hoverBaseId = null;
  }

  dom.canvas.addEventListener("pointerup", endDrag);
  dom.canvas.addEventListener("pointercancel", (e) => { activeDrags.delete(e.pointerId); });

  // --- National Ranking Modal ---
  function renderRankingBoardTabs() {
    const camp = CAMPAIGNS[rankingFilter.campaign] || CAMPAIGNS.school;
    const tabs = [{ key: "all", label: "総合" }, ...camp.stages.map((st, i) => ({ key: `s-${i}`, label: `ST${st.code}` }))];
    dom.rankingBoardTabs.innerHTML = "";
    for (const t of tabs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn" + (rankingFilter.board === t.key ? " active" : "");
      btn.textContent = t.label;
      btn.addEventListener("click", () => {
        rankingFilter.board = t.key;
        loadRankingBoard();
      });
      dom.rankingBoardTabs.append(btn);
    }
  }

  async function loadRankingBoard() {
    renderRankingBoardTabs();
    dom.rankingCampaignTabs.querySelectorAll("[data-rcamp]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rcamp === rankingFilter.campaign);
    });
    dom.rankingDiffTabs.querySelectorAll("[data-rdiff]").forEach((b) => {
      b.classList.toggle("active", b.dataset.rdiff === rankingFilter.diff);
    });

    const boardKey = `cq-${rankingFilter.campaign}-${rankingFilter.board}-${rankingFilter.diff}`;
    dom.rankingStatus.textContent = "全国ランキング取得中...";
    dom.rankingList.innerHTML = `<p class="muted" style="padding:12px 4px">読み込み中...</p>`;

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
      entries = save.localBoards[boardKey] || [];
      dom.rankingStatus.textContent = "端末内ランキング（ローカル記録）";
    } else {
      let myRankTxt = "";
      const myLocal = (save.localBoards[boardKey] || []).find((e) => e.name === save.playerName);
      if (myLocal) {
        const idx = entries.findIndex((e) => e.name === save.playerName && e.total === myLocal.total);
        let r = idx >= 0 ? idx + 1 : null;
        if (r === null && social.fetchRankForScore) r = await social.fetchRankForScore(boardKey, myLocal.total);
        if (r) myRankTxt = ` ／ あなたの順位：${social.formatRank ? social.formatRank(r) : `${r}位`}${r > 500 ? "（500位圏外）" : ""}`;
      }
      dom.rankingStatus.textContent = `全国オンライン TOP ${Math.min(500, entries.length)}（全 ${totalCount.toLocaleString()}件）${myRankTxt}`;
    }

    dom.rankingList.innerHTML = "";
    if (!entries.length) {
      dom.rankingList.innerHTML = `<p class="muted" style="padding:14px 4px">まだ記録がありません。クリアして最初の1位を目指そう！</p>`;
      return;
    }

    entries.forEach((e, idx) => {
      const row = document.createElement("div");
      row.className = "ranking-row" + (e.name === save.playerName ? " me" : "") + (idx < 3 ? ` rank-${idx + 1}` : "");
      const cmd = COMMANDERS[e.hero] || COMMANDERS[0];
      const rankChip = rankingFilter.board === "all"
        ? `★S×${e.trophies || 0}`
        : (RANK_BY_NUM[e.trophies] || (e.undetected ? "S" : "B"));
      const chipColor = RANK_META[rankChip]?.color || "#ffd16b";
      const secText = e.seconds ? `${Number(e.seconds).toFixed(1)}s` : formatTime(0);
      row.innerHTML = `
        <span class="ranking-pos">#${idx + 1}</span>
        <img class="ranking-avatar" src="${cmd.portrait}" alt="${cmd.name}" loading="lazy" width="34" height="34">
        <div class="ranking-name">${escapeHtml(e.name)}<small>${cmd.name}（${cmd.role}）</small></div>
        <span class="ranking-rank-chip" style="color:${chipColor};border-color:${chipColor}">${rankChip}</span>
        <span class="ranking-score">${Number(e.total || 0).toLocaleString()} pt<small>${secText}</small></span>
      `;
      dom.rankingList.append(row);
    });
  }

  function openRankingModal(campKey = save.campaign, diff = save.difficulty, board = "all") {
    rankingFilter = { campaign: campKey, diff, board };
    dom.rankingModal.hidden = false;
    loadRankingBoard();
  }

  // --- PvP Modal & Lobby ---
  function populatePvpStageOptions() {
    const camp = CAMPAIGNS[dom.pvpCampaignSelect.value] || CAMPAIGNS.fantasy;
    dom.pvpStageSelect.innerHTML = "";
    camp.stages.forEach((st, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `STAGE ${st.code}：${st.name}（${st.bases.length}拠点 / 最大${st.enemyCount + 1}勢力）`;
      dom.pvpStageSelect.append(opt);
    });
    if (pvpLobby.role === "host" && window.ConquestPvp?.isConnected()) sendLobbyConfigToGuest();
  }

  function populateLocalCommanderOptions() {
    for (const sel of [dom.pvpP1Cmd, dom.pvpP2Cmd]) {
      sel.innerHTML = "";
      COMMANDERS.forEach((cmd) => {
        const opt = document.createElement("option");
        opt.value = String(cmd.id);
        opt.textContent = `${cmd.name}（${cmd.role}）`;
        sel.append(opt);
      });
    }
    dom.pvpP1Cmd.value = String(save.commanderId);
    dom.pvpP2Cmd.value = String((save.commanderId + 1) % COMMANDERS.length);
  }

  function resetPvpLobbyUi() {
    if (pvpLobby.reconnectTimer) { clearTimeout(pvpLobby.reconnectTimer); pvpLobby.reconnectTimer = null; }
    if (pvpLobby.helloRetryTimer) { clearTimeout(pvpLobby.helloRetryTimer); pvpLobby.helloRetryTimer = null; }
    pvpLobby.role = null;
    pvpLobby.roomCode = "";
    pvpLobby.guestInfo = null;
    pvpLobby.hostInfo = null;
    dom.pvpHostBtn.hidden = false;
    dom.pvpHostLobby.hidden = true;
    dom.pvpStartOnlineBtn.disabled = true;
    dom.pvpHostStatus.textContent = "友人の参加を待っています...";
    dom.pvpGuestStatus.textContent = "";
    dom.pvpJoinBtn.disabled = false;
  }

  function persistCurrentHostSession() {
    if (pvpLobby.role === "host" && pvpLobby.roomCode) {
      savePvpSession({
        role: "host",
        roomCode: pvpLobby.roomCode,
        campaign: dom.pvpCampaignSelect.value,
        stageIndex: Number(dom.pvpStageSelect.value) || 0,
        cpuChaos: dom.pvpCpuChaos.checked,
      });
    }
  }

  function sendLobbyConfigToGuest() {
    persistCurrentHostSession();
    window.ConquestPvp?.send({
      t: "lobby",
      campaign: dom.pvpCampaignSelect.value,
      stageIndex: Number(dom.pvpStageSelect.value) || 0,
      cpuChaos: dom.pvpCpuChaos.checked,
      hostName: save.playerName,
      hostCmdId: save.commanderId,
      hostSkillSlot: save.fantasySkills[save.commanderId] || 0,
    });
  }

  async function hostOnlineRoom(preferredCode = "") {
    if (pvpLobby.reconnectTimer) { clearTimeout(pvpLobby.reconnectTimer); pvpLobby.reconnectTimer = null; }
    dom.pvpHostBtn.disabled = true;
    dom.pvpHostStatus.textContent = preferredCode
      ? `部屋 ${preferredCode} を復元中...`
      : "ルームを作成中...";
    try {
      const { roomCode } = await window.ConquestPvp.hostRoom({
        connected: () => {
          pvpLobby.role = "host";
          if (!game?.pvp) {
            dom.pvpHostStatus.textContent = "友人が接続しました！データ確認中...";
          }
        },
        message: handlePvpMessage,
        disconnected: () => {
          // Keep the room alive so the guest can reload and rejoin cleanly!
          pvpLobby.guestInfo = null;
          if (game?.pvp?.mode === "online-host" && !game.over) {
            showToast("友人の接続が一時切断されました。同じコードでの再接続を待っています...");
          } else {
            dom.pvpStartOnlineBtn.disabled = true;
            dom.pvpHostStatus.textContent = "友人がリロードまたは一時切断しました。同じコードでの再参加を待っています...";
          }
        },
        error: ({ message }) => { dom.pvpHostStatus.textContent = `⚠ ${message}`; },
      }, preferredCode);
      pvpLobby.role = "host";
      pvpLobby.roomCode = roomCode;
      pvpLobby.guestInfo = null;
      dom.pvpRoomCode.textContent = roomCode;
      dom.pvpHostBtn.hidden = true;
      dom.pvpHostLobby.hidden = false;
      dom.pvpStartOnlineBtn.disabled = true;
      dom.pvpHostStatus.textContent = preferredCode
        ? `✅ 部屋 ${roomCode} を復元しました！友人の再参加を待っています...`
        : "友人の参加を待っています...（コードまたはURLを送ってください）";
      persistCurrentHostSession();
    } catch (err) {
      dom.pvpHostStatus.textContent = `⚠ ${err.message}`;
      if (preferredCode) clearPvpSession();
    } finally {
      dom.pvpHostBtn.disabled = false;
    }
  }

  async function joinOnlineRoom(code, retryLeft = 0) {
    if (pvpLobby.reconnectTimer) { clearTimeout(pvpLobby.reconnectTimer); pvpLobby.reconnectTimer = null; }
    if (pvpLobby.helloRetryTimer) { clearTimeout(pvpLobby.helloRetryTimer); pvpLobby.helloRetryTimer = null; }
    const clean = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (clean.length < 4) {
      dom.pvpGuestStatus.textContent = "⚠ ルームコード（6文字）を入力してください。";
      return;
    }
    dom.pvpJoinCode.value = clean;
    dom.pvpJoinBtn.disabled = true;
    pvpLobby.role = "guest";
    pvpLobby.roomCode = clean;
    pvpLobby.hostInfo = null;
    dom.pvpGuestStatus.textContent = retryLeft > 0
      ? `部屋 ${clean} へ再接続中...`
      : `部屋 ${clean} のホストへ接続中...`;

    const sendHello = () => {
      window.ConquestPvp.send({
        t: "hello",
        name: save.playerName,
        commanderId: save.commanderId,
        skillSlot: save.fantasySkills[save.commanderId] || 0,
      });
    };

    try {
      await window.ConquestPvp.joinRoom(clean, {
        connected: () => {
          pvpLobby.role = "guest";
          pvpLobby.roomCode = clean;
          savePvpSession({ role: "guest", roomCode: clean });
          sendHello();
          // Safety retry in case the very first hello raced with host setup
          pvpLobby.helloRetryTimer = setTimeout(() => {
            if (pvpLobby.role === "guest" && !pvpLobby.hostInfo && !game?.pvp && window.ConquestPvp.isConnected()) {
              sendHello();
            }
          }, 1200);
          dom.pvpGuestStatus.textContent = "✅ 接続成功！ホストが対戦を開始するのを待っています...";
        },
        message: handlePvpMessage,
        disconnected: () => {
          if (pvpLobby.role !== "guest" || !pvpLobby.roomCode) return;
          const targetCode = pvpLobby.roomCode;
          if (game?.pvp?.mode === "online-guest" && !game.over) {
            showToast("ホストとの接続が切れました。自動再接続を試みています...");
          } else {
            dom.pvpGuestStatus.textContent = "ホストとの接続が切れました。自動再接続を試みています...";
          }
          pvpLobby.reconnectTimer = setTimeout(() => {
            if (pvpLobby.role === "guest" && pvpLobby.roomCode === targetCode && !window.ConquestPvp.isConnected()) {
              joinOnlineRoom(targetCode, 4);
            }
          }, 1800);
        },
        error: ({ message }) => { dom.pvpGuestStatus.textContent = `⚠ ${message}`; },
      });
    } catch (err) {
      if (retryLeft > 0) {
        dom.pvpGuestStatus.textContent = `部屋 ${clean} へ再接続を試みています...（残り${retryLeft}回）`;
        pvpLobby.reconnectTimer = setTimeout(() => {
          joinOnlineRoom(clean, retryLeft - 1);
        }, 2000);
        return;
      }
      dom.pvpGuestStatus.textContent = `⚠ ${err.message}（もう一度「参加する」を押すと再試行できます）`;
      dom.pvpJoinBtn.disabled = false;
    }
  }

  function openPvpModal(prefillCode = "") {
    if (pvpLobby.role !== "host") {
      dom.pvpCampaignSelect.value = save.campaign;
      populatePvpStageOptions();
    }
    populateLocalCommanderOptions();
    if (prefillCode) {
      dom.pvpJoinCode.value = prefillCode.toUpperCase();
      pvpLobby.mode = "online";
      updatePvpModeTabs();
    }
    dom.pvpModal.hidden = false;
  }

  function updatePvpModeTabs() {
    dom.pvpModeTabs.querySelectorAll("[data-pvpmode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.pvpmode === pvpLobby.mode);
    });
    dom.pvpOnlinePanel.hidden = pvpLobby.mode !== "online";
    dom.pvpLocalPanel.hidden = pvpLobby.mode !== "local";
  }

  // --- UI Event Wiring ---
  for (const [id, troop] of Object.entries(FANTASY_TROOPS)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button troop-btn";
    button.dataset.troop = id;
    if (troop.dragon) button.dataset.dragon = "true";
    button.innerHTML = `<img src="${FantasyArt.assetPath(id)}" alt="" loading="lazy"><span>${troop.name}</span>`;
    button.addEventListener("click", () => {
      selectedTroop = id;
      updateTroopPicker();
      updateInspector();
    });
    dom.troopPicker.append(button);
  }

  for (const button of dom.campaignButtons) {
    button.addEventListener("click", () => {
      save.campaign = button.dataset.campaign;
      persistSave();
      renderTitle();
    });
  }

  dom.diffNormal.addEventListener("click", () => { save.difficulty = "normal"; persistSave(); renderTitle(); });
  dom.diffHard.addEventListener("click", () => { save.difficulty = "hard"; persistSave(); renderTitle(); });

  dom.startGame.addEventListener("click", () => {
    const campaign = CAMPAIGNS[save.campaign];
    const nextIdx = Math.min(campaign.stages.length - 1, campaignProgress(campaign).unlocked - 1);
    startStage(nextIdx);
  });

  dom.choosePlayer.addEventListener("click", () => {
    dom.playerNameInput.value = save.playerName === "ゲスト" ? "" : save.playerName;
    dom.nameModal.hidden = false;
    dom.playerNameInput.focus();
  });
  dom.closeNameModal.addEventListener("click", () => { dom.nameModal.hidden = true; });
  dom.nameForm.addEventListener("submit", (e) => {
    e.preventDefault();
    save.playerName = cleanName(dom.playerNameInput.value) || "ゲスト";
    persistSave();
    dom.nameModal.hidden = true;
    renderTitle();
  });

  dom.openRanking.addEventListener("click", () => openRankingModal(save.campaign, save.difficulty, "all"));
  dom.closeRankingModal.addEventListener("click", () => { dom.rankingModal.hidden = true; });
  dom.rankingEditName.addEventListener("click", () => {
    dom.rankingModal.hidden = true;
    dom.choosePlayer.click();
  });
  dom.rankingCampaignTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rcamp]");
    if (!btn) return;
    rankingFilter.campaign = btn.dataset.rcamp;
    rankingFilter.board = "all";
    loadRankingBoard();
  });
  dom.rankingDiffTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rdiff]");
    if (!btn) return;
    rankingFilter.diff = btn.dataset.rdiff;
    loadRankingBoard();
  });

  // PvP modal wiring
  dom.openPvp.addEventListener("click", () => openPvpModal());
  dom.closePvpModal.addEventListener("click", () => { dom.pvpModal.hidden = true; });
  dom.pvpModeTabs.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pvpmode]");
    if (!btn) return;
    pvpLobby.mode = btn.dataset.pvpmode;
    updatePvpModeTabs();
  });
  dom.pvpCampaignSelect.addEventListener("change", populatePvpStageOptions);
  dom.pvpStageSelect.addEventListener("change", () => {
    if (pvpLobby.role === "host" && window.ConquestPvp?.isConnected()) sendLobbyConfigToGuest();
  });
  dom.pvpCpuChaos.addEventListener("change", () => {
    if (pvpLobby.role === "host" && window.ConquestPvp?.isConnected()) sendLobbyConfigToGuest();
  });

  dom.pvpHostBtn.addEventListener("click", () => hostOnlineRoom(""));

  dom.pvpCopyUrl.addEventListener("click", async () => {
    const code = dom.pvpRoomCode.textContent.trim();
    const url = `${location.origin}${location.pathname}?pvp=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      dom.pvpCopyUrl.textContent = "✅ コピー完了！";
      setTimeout(() => { dom.pvpCopyUrl.textContent = "🔗 招待URLをコピー"; }, 1800);
    } catch {
      prompt("このURLを友人に送ってください：", url);
    }
  });
  dom.pvpCopyCode.addEventListener("click", async () => {
    const code = dom.pvpRoomCode.textContent.trim();
    try {
      await navigator.clipboard.writeText(code);
      dom.pvpCopyCode.textContent = "✅ コピー完了";
      setTimeout(() => { dom.pvpCopyCode.textContent = "📋 コードコピー"; }, 1500);
    } catch {}
  });
  dom.pvpLeaveBtn.addEventListener("click", () => {
    clearPvpSession();
    window.ConquestPvp?.cleanup(true);
    resetPvpLobbyUi();
  });

  dom.pvpStartOnlineBtn.addEventListener("click", () => {
    if (pvpLobby.role !== "host" || !pvpLobby.guestInfo) return;
    const campKey = dom.pvpCampaignSelect.value;
    const stIdx = Number(dom.pvpStageSelect.value) || 0;
    const cpuChaos = dom.pvpCpuChaos.checked;
    const startPayload = {
      t: "start",
      campaign: campKey,
      stageIndex: stIdx,
      cpuChaos,
      p1Name: save.playerName,
      p2Name: pvpLobby.guestInfo.name,
      p1CmdId: save.commanderId,
      p2CmdId: pvpLobby.guestInfo.commanderId,
      p1SkillSlot: save.fantasySkills[save.commanderId] || 0,
      p2SkillSlot: pvpLobby.guestInfo.skillSlot || 0,
    };
    window.ConquestPvp.send(startPayload);
    dom.pvpModal.hidden = true;
    startStage(stIdx, { ...startPayload, mode: "online-host", localOwner: 1 });
  });

  dom.pvpJoinBtn.addEventListener("click", () => joinOnlineRoom(dom.pvpJoinCode.value.trim(), 1));

  dom.pvpStartLocalBtn.addEventListener("click", () => {
    const campKey = dom.pvpCampaignSelect.value;
    const stIdx = Number(dom.pvpStageSelect.value) || 0;
    const p1CmdId = Number(dom.pvpP1Cmd.value) || 0;
    const p2CmdId = Number(dom.pvpP2Cmd.value) || 1;
    dom.pvpModal.hidden = true;
    startStage(stIdx, {
      mode: "local",
      localOwner: 1,
      campaign: campKey,
      cpuChaos: dom.pvpCpuChaos.checked,
      p1Name: `${save.playerName}(蒼)`,
      p2Name: "プレイヤー2(紅)",
      p1CmdId,
      p2CmdId,
      p1SkillSlot: save.fantasySkills[p1CmdId] || 0,
      p2SkillSlot: save.fantasySkills[p2CmdId] || 0,
    });
  });

  dom.chooseCommander.addEventListener("click", () => { renderCommanderModal(); dom.commanderModal.hidden = false; });
  dom.titleCommanderCard.addEventListener("click", () => { renderCommanderModal(); dom.commanderModal.hidden = false; });
  dom.closeCommanderModal.addEventListener("click", () => { dom.commanderModal.hidden = true; });
  dom.helpBtn.addEventListener("click", () => { dom.helpModal.hidden = false; });
  dom.closeHelpModal.addEventListener("click", () => { dom.helpModal.hidden = true; });
  dom.titleBack.addEventListener("click", () => openTitle(true));

  dom.bgmBtn.addEventListener("click", () => {
    const next = !CQMusic.isEnabled();
    CQMusic.setEnabled(next);
    dom.bgmBtn.setAttribute("aria-pressed", String(next));
    dom.bgmBtn.textContent = next ? "BGM ON" : "BGM OFF";
  });

  dom.soundBtn.addEventListener("click", () => {
    seEnabled = !seEnabled;
    dom.soundBtn.setAttribute("aria-pressed", String(seEnabled));
    dom.soundBtn.textContent = seEnabled ? "SE ON" : "SE OFF";
  });

  dom.speedToggle.addEventListener("click", () => {
    if (game?.pvp && game.pvp.mode !== "local") return;
    speedIndex = (speedIndex + 1) % SPEEDS.length;
    updateSpeedButton();
  });

  dom.pauseToggle.addEventListener("click", () => {
    if (game?.pvp && game.pvp.mode !== "local") return;
    paused = !paused;
    dom.pauseToggle.setAttribute("aria-pressed", String(paused));
    dom.pauseToggle.textContent = paused ? "再開" : "一時停止";
  });

  dom.restartStage.addEventListener("click", () => {
    if (!game) return;
    if (game.pvp?.mode === "online-host") {
      const cfg = game.pvp;
      window.ConquestPvp?.send({ t: "start", ...cfg, stageIndex: game.stageIndex });
      startStage(game.stageIndex, cfg);
    } else if (game.pvp?.mode === "local") {
      startStage(game.stageIndex, game.pvp);
    } else {
      startStage(currentStageIndex);
    }
  });

  const landscapeBtn = document.getElementById("landscape-toggle");
  const fullscreenBtn = document.getElementById("fullscreen-toggle");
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

  dom.commanderSkillBtn.addEventListener("click", () => triggerSkillForOwner(localOwner()));
  dom.p2SkillBtn.addEventListener("click", () => triggerSkillForOwner(2));
  dom.p2UpgradeBtn.addEventListener("click", () => {
    if (!game || game.over || selectedByOwner[2] === null) return;
    const b = game.bases[selectedByOwner[2]];
    if (canUpgradeBase(b, 2)) upgradeBase(b);
  });
  dom.p2TrainBtn.addEventListener("click", () => {
    if (!game?.fantasy || game.over || selectedByOwner[2] === null) return;
    const b = game.bases[selectedByOwner[2]];
    if (b && b.owner === 2) trainBase(b);
  });

  dom.ratioBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sendRatio = Number(btn.dataset.ratio);
      dom.ratioBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  dom.allAttackBtn.addEventListener("click", () => {
    allAttackMode = !allAttackMode;
    dom.allAttackBtn.classList.toggle("active", allAttackMode);
    if (allAttackMode) showToast("敵拠点なら総攻撃、味方拠点なら全拠点から増援集合！");
  });

  dom.upgradeSelectedBtn.addEventListener("click", () => {
    const owner = localOwner();
    if (!game || game.over || selectedByOwner[owner] === null) return;
    const b = game.bases[selectedByOwner[owner]];
    if (!canUpgradeBase(b, owner)) return;
    if (game.pvp?.mode === "online-guest") {
      window.ConquestPvp?.send({ t: "cmd", kind: "upgrade", baseId: b.id });
    } else {
      upgradeBase(b);
    }
  });

  dom.trainSelectedBtn.addEventListener("click", () => {
    const owner = localOwner();
    if (!game?.fantasy || game.over || selectedByOwner[owner] === null) return;
    const b = game.bases[selectedByOwner[owner]];
    if (!b || b.owner !== owner) return;
    if (game.pvp?.mode === "online-guest") {
      window.ConquestPvp?.send({ t: "cmd", kind: "train", baseId: b.id });
    } else {
      trainBase(b);
    }
  });

  dom.resultNext.addEventListener("click", () => {
    const finished = game;
    if (dom.resultModal.inert || !finished?.victory || finished.pvp ||
        finished.stageIndex + 1 >= finished.campaign.stages.length) return;
    const nextIndex = finished.stageIndex + 1;
    if (finished.debug || !window.GameAds) {
      startStage(nextIndex);
      return;
    }
    const musicEnabled = CQMusic.isEnabled();
    dom.resultModal.inert = true;
    dom.shell.inert = true;
    window.GameAds.sound(seEnabled || musicEnabled);
    window.GameAds.nextStage(() => {
      dom.resultModal.inert = false;
      dom.shell.inert = false;
      CQMusic.setEnabled(musicEnabled);
      if (game === finished) startStage(nextIndex);
    }, () => CQMusic.setEnabled(false));
  });
  dom.resultRetry.addEventListener("click", () => dom.restartStage.click());
  dom.resultRankingBtn.addEventListener("click", () => {
    dom.resultModal.hidden = true;
    openRankingModal(game?.campaign?.key || save.campaign, game?.isHard ? "hard" : "normal", `s-${currentStageIndex}`);
  });
  dom.resultTitleBtn.addEventListener("click", () => openTitle(true));

  // --- Debug Mode ---
  function enableDebugMode() {
    debugMode = true;
    if (game && !game.pvp) game.debug = true;
    dom.debugMenuBtn.hidden = Boolean(game?.pvp);
    renderTitle();
    renderDebugModal();
    showToast("DEBUGモードを有効化しました！");
  }

  function renderDebugModal() {
    dom.debugStageList.innerHTML = "";
    CAMPAIGNS[save.campaign].stages.forEach((st, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stage-card";
      btn.innerHTML = `<div class="stage-card-top"><span>STAGE ${st.code}</span></div><strong>${st.name}</strong>`;
      btn.addEventListener("click", () => {
        dom.debugModal.hidden = true;
        startStage(idx);
      });
      dom.debugStageList.appendChild(btn);
    });
  }

  dom.brand.addEventListener("click", () => {
    brandTapCount++;
    clearTimeout(brandTapTimer);
    brandTapTimer = setTimeout(() => { brandTapCount = 0; }, 1200);
    if (brandTapCount >= 5) {
      brandTapCount = 0;
      enableDebugMode();
      dom.debugModal.hidden = false;
    }
  });

  dom.debugMenuBtn.addEventListener("click", () => { renderDebugModal(); dom.debugModal.hidden = false; });
  dom.closeDebugModal.addEventListener("click", () => { dom.debugModal.hidden = true; });
  dom.debugAddTroops.addEventListener("click", () => {
    if (!game || game.pvp) return;
    game.bases.forEach((b) => { if (b.owner === 1) b.pop += 30; });
    dom.debugModal.hidden = true;
  });
  dom.debugFillSkill.addEventListener("click", () => {
    if (!game || game.pvp) return;
    game.players[1].skillCooldown = 0;
    dom.debugModal.hidden = true;
  });
  dom.debugUnlockAll.addEventListener("click", () => { renderTitle(); dom.debugModal.hidden = true; });
  dom.debugExit.addEventListener("click", () => {
    debugMode = false;
    dom.debugMenuBtn.hidden = true;
    dom.debugModal.hidden = true;
    renderTitle();
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA")) return;
    if (dom.shell.dataset.screen === "title" && e.key.length === 1) {
      debugBuffer = (debugBuffer + e.key.toUpperCase()).slice(-5);
      if (debugBuffer === "DEBUG") {
        debugBuffer = "";
        enableDebugMode();
        dom.debugModal.hidden = false;
      }
      return;
    }
    if (!game || game.over) return;
    if (e.code === "Space") { e.preventDefault(); triggerSkillForOwner(localOwner()); }
    else if (e.key === "1") dom.ratioBtns[0].click();
    else if (e.key === "2") dom.ratioBtns[1].click();
    else if (e.key === "3") dom.ratioBtns[2].click();
    else if (e.key.toLowerCase() === "a") dom.allAttackBtn.click();
    else if (e.key.toLowerCase() === "f") dom.speedToggle.click();
    else if (e.key.toLowerCase() === "p") dom.pauseToggle.click();
  });

  // Init: BGM ON by default (unlocks on first user gesture)
  CQMusic.setEnabled(true);
  dom.bgmBtn.setAttribute("aria-pressed", "true");
  dom.bgmBtn.textContent = "BGM ON";
  window.GameReactions?.bindVoiceButton(document.getElementById("voice-toggle"));
  window.addEventListener("pointerdown", () => CQMusic.unlock(), { passive: true });
  window.addEventListener("keydown", () => CQMusic.unlock(), { passive: true });
  renderTitle();

  // Restore previous online room after browser reload, or auto-join invite link ?pvp=XXXXXX
  const prevSession = loadPvpSession();
  const urlPvp = new URLSearchParams(location.search).get("pvp");
  const cleanUrlPvp = urlPvp && /^[A-Za-z0-9]{4,6}$/.test(urlPvp.trim()) ? urlPvp.trim().toUpperCase() : "";

  if (prevSession && prevSession.role === "host" && (!cleanUrlPvp || cleanUrlPvp === prevSession.roomCode)) {
    openPvpModal();
    if (prevSession.campaign && CAMPAIGNS[prevSession.campaign]) {
      dom.pvpCampaignSelect.value = prevSession.campaign;
      populatePvpStageOptions();
    }
    if (Number.isInteger(prevSession.stageIndex)) dom.pvpStageSelect.value = String(prevSession.stageIndex);
    dom.pvpCpuChaos.checked = Boolean(prevSession.cpuChaos);
    hostOnlineRoom(prevSession.roomCode);
  } else if (cleanUrlPvp) {
    openPvpModal(cleanUrlPvp);
    joinOnlineRoom(cleanUrlPvp, 3);
  } else if (prevSession && prevSession.role === "guest") {
    openPvpModal(prevSession.roomCode);
    joinOnlineRoom(prevSession.roomCode, 4);
  }
})();
