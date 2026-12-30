"use strict";

(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const map = $("#map");
  const ctx = Art.mapContext(map);
  const shell = $(".shell");
  const gameScreen = $("#game-screen");
  const titleScreen = $("#title-screen");
  const titleBack = $("#title-back");
  const startButton = $("#start-game");
  const playerPin = $("#player-pin");
  const overlay = $("#overlay");

  function fitMapToDisplay() {
    const cssWidth = map.clientWidth;
    const cssHeight = map.clientHeight;
    if (!cssWidth || !cssHeight) return;
    const density = window.devicePixelRatio || 1;
    const required = Math.max(cssWidth / MAP_WIDTH, cssHeight / MAP_HEIGHT) * density;
    const scale = Math.min(3, Math.max(1, Math.ceil(required * 4) / 4));
    const width = Math.round(MAP_WIDTH * scale);
    const height = Math.round(MAP_HEIGHT * scale);
    if (map.width === width && map.height === height) return;
    map.width = width;
    map.height = height;
    ctx.setTransform(width / MAP_WIDTH, 0, 0, height / MAP_HEIGHT, 0, 0);
  }
  if (typeof ResizeObserver === "function") new ResizeObserver(fitMapToDisplay).observe(map);

  ITEMS.slice(3).forEach((item, offset) => {
    const button = $(".item").cloneNode(true);
    button.dataset.item = offset + 3;
    button.setAttribute("aria-label", item.name + "を使う");
    button.firstElementChild.dataset.art = item.art;
    button.querySelector("strong").textContent = item.name;
    button.querySelector("small").textContent = item.hint;
    button.querySelector("kbd").textContent = offset + 4;
    $(".inventory-list").append(button);
  });
  const itemButtons = $$("[data-item]");
  const stageButtons = $$("[data-stage]");
  const titleStages = $$("[data-title-stage]");
  const meter = $("#alert-meter");
  const touchInteract = $("#touch-interact");
  const heldKeys = new Set();
  const pad = $(".dpad");
  let stickPointer;
  const stick = {x:0,y:0};
  const itemHints = ["音で誘導","周囲を眠らせる","消音 9秒","巡回減速 6秒","加速 6秒","追跡を解除"];
  const descriptions = [
    "向いている方向に投げ、落ちた音で近くの巡回を誘導。追跡中は無効。",
    "前方の近くにいる相手を6.5秒眠らせる。壁越しには届かない。",
    "9秒間、走っても足音が出ない。視界には注意。",
    "6秒間、巡回と追跡がスローになる。",
    "6秒間、走る速度が上がる。忍び足と箱の移動は通常速度。",
    "全員の警戒度をゼロにし、追跡を解除。視界からすぐ離れよう。"
  ];
  $("#item-guide").onclick = () => {
    const details = document.createElement("dl");
    details.className = "help-grid";
    ITEMS.forEach((item,i) => {
      const row = document.createElement("div");
      row.innerHTML = `<dt>${item.name}　×${state.inventory[i]}</dt><dd>${descriptions[i]}</dd>`;
      details.append(row);
    });
    showOverlay("help","もちものの効果","確認中は時間が止まります。箱から出て道具をタップすると使えます。",[["プレイに戻る",closeOverlay]],details);
  };
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touchLayout = matchMedia("(pointer: coarse), (max-width: 760px), (orientation: landscape) and (max-width: 960px) and (max-height: 540px)");
  const MOVE_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"]);
  const SAVE_KEY = "after-class-city-v1";

  let state;
  Art.quayConcreteReady.then(loaded => {
    if (loaded && state?.level.theme === "port") state.mapArt = Art.makeMap(state.level);
  });
  let previousFrame = 0;
  let decorationTime = 0;
  let dialogKind = "";
  let touchSneak = false;
  let toastUntil = 0;
  let audioContext;
  let lastAlert = "";
  let nextSaveAt = 0;
  let debugSession;
  let adPending = false;
  let screenShake = 0;
  let screenFlash = 0;
  let screenFlashColor = "#ffd16b";
  let hitstopTimer = 0;
  let cutinUntil = 0;
  let afterimageClock = 0;
  let zzzClock = 0;
  let editingControls = false;
  const hitPopups = [];
  const particles = [];
  const rings = [];
  const beams = [];
  const afterimages = [];

  function playerProfile(saved = {}) {
    const rounds = {};
    for (let index = 0; index < LEVELS.length; index++) {
      const count = saved.rounds?.[index];
      if (Number.isInteger(count) && count > 0) rounds[index] = Math.min(count, ROUNDS.length);
    }
    const cleared = Array.isArray(saved.cleared)
      ? saved.cleared.filter(index => Number.isInteger(index) && LEVELS[index])
      : [];
    if (!Object.keys(rounds).length) cleared.forEach(index => { rounds[index] = 1; });

    const snapshot = saved.checkpoint?.play;
    const checkpoint = saved.checkpoint?.version === 1 && LEVELS[snapshot?.index] &&
      ROUNDS[snapshot.round] && HEROES[snapshot.player?.hero] && Array.isArray(snapshot.boxes)
      ? saved.checkpoint : null;
    return {
      name: typeof saved.name === "string" ? saved.name.trim() || "ゲスト" : "ゲスト",
      hero: Number.isInteger(saved.hero) && HEROES[saved.hero] ? saved.hero : 0,
      unlocked: Math.max(0, ...Object.keys(rounds).map(Number), Number.isInteger(saved.unlocked)
        ? Math.min(LEVELS.length - 1, saved.unlocked) : 0),
      cleared: cleared.filter(index => rounds[index] === ROUNDS.length),
      rounds,
      trophies: saved.trophies || {},
      bestRounds: saved.bestRounds || {},
      checkpoint,
    };
  }

  function readSave() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved) return saved;
      const old = JSON.parse(localStorage.getItem("after-class-v1"));
      if (old) {
        const count = old.rounds?.[0] ?? (old.cleared?.includes(0) ? 1 : 0);
        const records = Object.fromEntries(Object.entries(old.records || {}).filter(([key]) => key.split("-")[0] === "0"));
        return { ...old, records, rounds:{0:count}, cleared:count === 4 ? [0] : [], unlocked:count === 4 ? 1 : 0 };
      }
    } catch {
      // Play remains available when browser storage is disabled.
    }
    return {};
  }

  const saved = readSave();
  const profiles = Array.isArray(saved.players) && saved.players.length
    ? saved.players.map(player => playerProfile(player)) : [playerProfile(saved)];
  const settings = { sound: saved.sound !== false, music: saved.music !== false };
  const records = saved.records || {};
  let progress = profiles.find(profile => profile.name === saved.activePlayer) || profiles[0];

  const roster = $("#roster");
  const preview = $("#hero-preview").getContext("2d");
  let selectedHero;
  let onHeroConfirmed;

  function selectHero(index, speak = false) {
    selectedHero = index;
    const hero = HEROES[index];
    [...$("#heroes").children].forEach((button,i) => button.setAttribute("aria-pressed", String(i === index)));
    $("#confirm-hero").textContent = hero.name + (onHeroConfirmed ? "で出発" : "に決定");
    preview.clearRect(0,0,150,180);
    preview.save();
    preview.scale(5,5);
    Art.person(preview,{x:15,y:34,facing:Math.PI/2,hero:index},1,true);
    preview.restore();
    if (speak) {
      window.GameReactions?.preview(`hero-${index}`, roster);
    }
  }

  HEROES.forEach(({name,role},index) => {
    const button = document.createElement("button");
    button.innerHTML = `<span class="portrait"><img src="assets/hero-${index}.webp" alt=""></span><strong>${name}</strong><small>${role}</small>`;
    button.onclick = () => selectHero(index, true);
    $("#heroes").append(button);
  });

  function chooseHero(next) {
    onHeroConfirmed = next;
    selectHero(progress.hero);
    roster.showModal();
    $("#heroes").children[selectedHero].focus();
  }

  function refreshHero() {
    const name = HEROES[progress.hero].name;
    $("#choose-hero").textContent = "キャラ選択　" + name;
    playerPin.textContent = "自分";
    playerPin.title = name;
  }

  $("#choose-hero").onclick = () => chooseHero();
  $("#cancel-hero").onclick = () => {
    window.GameReactions?.clear();
    roster.close();
  };
  $("#confirm-hero").onclick = () => {
    progress.hero = selectedHero;
    if (state) state.player.hero = selectedHero;
    if (progress.checkpoint) progress.checkpoint.play.player.hero = selectedHero;
    saveProgress();
    refreshHero();
    roster.close();
    onHeroConfirmed?.();
  };
  refreshHero();

  function addTrophy(parent) {
    const trophy = document.createElement("span");
    trophy.className = "trophy";
    trophy.textContent = "🏆";
    trophy.title = "未発見クリア";
    trophy.setAttribute("role", "img");
    trophy.setAttribute("aria-label", "未発見クリア");
    parent.append(" ", trophy);
  }

  function roundKey(index, round) {
    return round ? index + "-" + round : index;
  }

  function chooseRound(index) {
    const actions = ROUNDS.map((name, round) => [
      (round+1) + "面　" + name, () => gameScreen.hidden ? chooseHero(() => loadLevel(index,round)) : loadLevel(index,round)
    ]);
    actions.push(["戻る", closeOverlay]);
    showOverlay("rounds", LEVELS[index].name, ROOMS[index].hint, actions);
    [...$("#overlay-actions").children].slice(0,4).forEach((button, round) => {
      button.disabled = round > (progress.rounds[index] || 0);
      if (progress.trophies[roundKey(index, round)]) addTrophy(button);
      else if (round < progress.rounds[index]) button.textContent += "　済";
    });
  }

  function saveProgress() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        players: profiles, activePlayer: progress.name, records, ...settings,
      }));
    } catch {
      // Progress is still kept for the open session.
    }
  }

  const music = new Audio("assets/hallway.mp3");
  music.loop = true;
  music.volume = .34;
  function updateDynamicMusic() {
    if (!settings.music || music.paused) return;
    if (!state || gameScreen.hidden || state.outcome) {
      music.volume = .3;
      music.playbackRate = 1.0;
      return;
    }
    const maxSusp = Math.max(0, ...state.guards.map(g => g.suspicion || 0));
    const chasing = state.guards.some(g => g.mode === "chase");
    music.volume = chasing ? .48 : .32 + maxSusp * .12;
    music.playbackRate = chasing ? 1.08 : 1.0 + maxSusp * .04;
  }
  function syncMusic() {
    const enabled = settings.music === true;
    $("#bgm").textContent = enabled ? "BGM ON" : "BGM OFF";
    $("#bgm").setAttribute("aria-pressed", String(enabled));
    if (!enabled || document.hidden || adPending) music.pause();
    else music.play().then(updateDynamicMusic).catch(error => {
      if (error.name === "AbortError" || error.name === "NotAllowedError") return;
      settings.music = false;
      syncMusic();
      toast("BGMを再生できませんでした");
    });
  }
  const unlockAfterClassMusic = () => {
    if (settings.music && music.paused && !document.hidden && !adPending) syncMusic();
  };
  window.addEventListener("pointerdown", unlockAfterClassMusic, { passive: true });
  window.addEventListener("keydown", unlockAfterClassMusic, { passive: true });

  $("#bgm").onclick = () => {
    settings.music = !settings.music;
    GameAds.sound(settings.music || settings.sound);
    saveProgress();
    syncMusic();
  };

  $("#choose-player").onclick = () => {
    const form = document.createElement("div");
    const list = document.createElement("div");
    list.className = "profile-list";
    for (const profile of profiles) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button";
      button.textContent = profile.name;
      button.setAttribute("aria-current", profile === progress ? "true" : "false");
      button.onclick = () => switchPlayer(profile);
      list.append(button);
    }
    const label = document.createElement("label");
    label.textContent = "プレイヤー名";
    const name = document.createElement("input");
    name.id = "nickname";
    name.maxLength = 12;
    name.autocomplete = "off";
    name.placeholder = "名前を入力";
    label.append(name);
    form.append(list, label);
    function confirmName() {
      const playerName = name.value.trim();
      if (!playerName) return name.focus();
      const profile = profiles.find(entry => entry.name === playerName) || playerProfile({ name: playerName });
      if (!profiles.includes(profile)) profiles.push(profile);
      switchPlayer(profile);
    }
    name.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      confirmName();
    });
    showOverlay("players", "プレイヤー選択", "名前ごとに、続きから遊べます。", [
      ["この名前で遊ぶ", confirmName],
      ["戻る", closeOverlay],
    ], form);
  };

  function switchPlayer(profile) {
    saveCheckpoint();
    if (profile !== progress) {
      state = undefined;
      touchSneak = false;
      progress = profile;
    }
    saveProgress();
    refreshHero();
    showTitle();
  }

  function scores(index, round = state?.round || 0) {
    return records?.[roundKey(index,round)] || [];
  }

  function boardRecords(board) {
    if (board.startsWith("r-")) {
      const [, stage, round] = board.split("-");
      return records?.[`${stage}-${round}`] || [];
    }
    return records?.[board] || [];
  }

  function saveLocalBoard(board, entry) {
    const key = board.startsWith("r-") ? board.slice(2) : board;
    records[key] = [...(records[key] || []), entry]
      .sort((a, b) => b.total - a.total || a.seconds - b.seconds)
      .slice(0, 10);
  }

  function stageSummary(stageIndex) {
    let total = 0, seconds = 0, trophies = 0;
    for (let round = 0; round < ROUNDS.length; round++) {
      const best = progress.bestRounds?.[roundKey(stageIndex, round)];
      if (!best) return null;
      total += best.total;
      seconds += best.seconds;
      if (best.undetected) trophies++;
    }
    return { total, seconds, trophies, maxTrophies: ROUNDS.length };
  }

  function allClearSummary() {
    let total = 0, seconds = 0, trophies = 0;
    for (let stage = 0; stage < LEVELS.length; stage++) {
      const summary = stageSummary(stage);
      if (!summary) return null;
      total += summary.total;
      seconds += summary.seconds;
      trophies += summary.trophies;
    }
    return { total, seconds, trophies, maxTrophies: LEVELS.length * ROUNDS.length };
  }

  function points() {
    const budget = [45, 60, 75][state.index];
    const tech = state.tech || {};
    const time = Math.max(0, Math.round((budget - state.elapsed) * 125));
    const speedrun = state.elapsed <= budget * 0.5 ? 600 : 0;
    const stealth = state.alerts ? 0 : 1500;
    const itemsUsed = tech.itemsUsed || 0;
    const remainingItems = (state.inventory || []).reduce((s, n) => s + (n || 0), 0);
    const noItem = itemsUsed === 0 ? 900 : 0;
    const eco = itemsUsed > 0 ? Math.min(480, remainingItems * 60) : 0;
    const closeCallPts = Math.min(880, (tech.closeCalls || 0) * 220);
    const boxEvadePts = Math.min(700, (tech.boxEvades || 0) * 140);
    const skillPts = Math.min(900, (tech.sleepHits || 0) * 180 + (tech.meleeHits || 0) * 160 + (tech.chalkThrows || 0) * 140);
    const technique = speedrun + noItem + eco + closeCallPts + boxEvadePts + skillPts;
    const tags = [];
    if (speedrun) tags.push(`超速 +${speedrun}`);
    if (noItem) tags.push(`ノーアイテム +${noItem}`);
    else if (eco) tags.push(`節約 +${eco}`);
    if (closeCallPts) tags.push(`神回避 +${closeCallPts}`);
    if (boxEvadePts) tags.push(`箱隠密 +${boxEvadePts}`);
    if (skillPts) tags.push(`技巧 +${skillPts}`);
    return { time, stealth, technique, speedrun, noItem, eco, tags, total: 3000 + time + stealth + technique };
  }

  function formatPreciseTime(time) {
    const sec = Math.max(0, Number(time) || 0);
    const mins = Math.floor(sec / 60);
    const rem = (sec - mins * 60).toFixed(1).padStart(4, "0");
    return `${String(mins).padStart(2, "0")}:${rem}`;
  }

  function leaderboardList(entries, current, emptyText = "まだ記録がありません") {
    const list = document.createElement("ol");
    list.className = "records";
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "records-empty";
      empty.textContent = emptyText;
      return empty;
    }
    const social = window.AfterClassSocial;
    entries.forEach((entry, idx) => {
      const row = document.createElement("li");
      if (idx === 0) row.classList.add("rank-1");
      else if (idx === 1) row.classList.add("rank-2");
      else if (idx === 2) row.classList.add("rank-3");
      if (current && (entry === current || (current.id && entry.id === current.id))) row.classList.add("mine");

      const heroMeta = social?.getHeroMeta ? social.getHeroMeta(entry.hero, "") : {
        name: (HEROES[entry.hero] || HEROES[0]).name,
        role: (HEROES[entry.hero] || HEROES[0]).role,
        src: `assets/hero-${Math.max(0, Math.min(4, Number(entry.hero) || 0))}.webp`,
      };

      const posEl = document.createElement("span");
      posEl.className = "rec-pos";
      posEl.textContent = `#${idx + 1}`;

      const avatarEl = document.createElement("img");
      avatarEl.className = "rec-avatar";
      avatarEl.src = heroMeta.src;
      avatarEl.alt = heroMeta.name;
      avatarEl.loading = "lazy";
      avatarEl.width = 34;
      avatarEl.height = 34;

      const userEl = document.createElement("div");
      userEl.className = "rec-user";
      const badge = entry.undetected || entry.trophies > 0 ? " 🏆" : "";
      const nameStrong = document.createElement("strong");
      nameStrong.textContent = entry.name + badge;
      const heroSmall = document.createElement("small");
      heroSmall.textContent = `${heroMeta.name}（${heroMeta.role}）`;
      userEl.append(nameStrong, heroSmall);

      const timeEl = document.createElement("span");
      timeEl.className = "rec-time";
      timeEl.textContent = formatPreciseTime(entry.seconds);

      const scoreEl = document.createElement("span");
      scoreEl.className = "rec-score";
      scoreEl.textContent = Number(entry.total || 0).toLocaleString() + " pt";

      row.append(posEl, avatarEl, userEl, timeEl, scoreEl);
      list.append(row);
    });
    return list;
  }

  function openCertificateModal(info) {
    const social = window.AfterClassSocial;
    if (!social) return;
    const { element } = social.createSharePanel(info);
    showOverlay("clear", "クリア証明書", "画像を保存・コピーして X などにシェアできます。", [["閉じる", closeOverlay]], element);
  }

  $("#ranking").onclick = () => {
    const social = window.AfterClassSocial;
    const panel = document.createElement("div");
    panel.className = "ranking-panel";

    const tabs = document.createElement("div");
    tabs.className = "ranking-tabs";
    const modes = [
      ["all", "全クリア総合"],
      ["stage", "ステージ別"],
      ["round", "面別"],
    ];
    let currentMode = "all";

    const select = document.createElement("select");
    select.setAttribute("aria-label", "ランキング対象");
    const statusLine = document.createElement("div");
    statusLine.className = "ranking-status";
    const body = document.createElement("div");
    const certAction = document.createElement("div");
    certAction.className = "ranking-cert-action";

    function currentBoard() {
      if (currentMode === "all") return "all";
      if (currentMode === "stage") return `s-${select.selectedIndex}`;
      return `r-${Math.floor(select.selectedIndex / 4)}-${select.selectedIndex % 4}`;
    }

    function updateCertButton() {
      certAction.replaceChildren();
      if (!social) return;
      const { name: heroName, role: heroRole } = HEROES[progress.hero] || HEROES[0];
      let certInfo = null;
      if (currentMode === "all") {
        const all = allClearSummary();
        if (all) {
          certInfo = {
            kind: "all",
            title: "全12面 完全制覇！",
            subtitle: "教室・商店街・貨物港 オールクリア",
            playerName: progress.name,
            heroIndex: progress.hero,
            heroName, heroRole,
            total: all.total,
            seconds: all.seconds,
            timeText: formatTime(all.seconds),
            trophies: all.trophies,
            maxTrophies: all.maxTrophies,
          };
        }
      } else if (currentMode === "stage") {
        const stageIndex = select.selectedIndex;
        const summary = stageSummary(stageIndex);
        if (summary) {
          certInfo = {
            kind: "stage",
            title: `STAGE 0${stageIndex + 1} ${LEVELS[stageIndex].name} 制覇！`,
            subtitle: "全4面クリア記録",
            playerName: progress.name,
            heroIndex: progress.hero,
            heroName, heroRole,
            total: summary.total,
            seconds: summary.seconds,
            timeText: formatTime(summary.seconds),
            trophies: summary.trophies,
            maxTrophies: summary.maxTrophies,
          };
        }
      } else {
        const stageIndex = Math.floor(select.selectedIndex / 4);
        const roundIndex = select.selectedIndex % 4;
        const best = progress.bestRounds?.[roundKey(stageIndex, roundIndex)];
        if (best) {
          certInfo = {
            kind: "round",
            title: `${LEVELS[stageIndex].name} ${roundIndex + 1}面 クリア！`,
            subtitle: ROUNDS[roundIndex],
            playerName: progress.name,
            heroIndex: progress.hero,
            heroName, heroRole,
            total: best.total,
            seconds: best.seconds,
            timeText: formatTime(best.seconds),
            undetected: best.undetected,
          };
        }
      }
      if (certInfo) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "button primary";
        btn.textContent = "この記録のクリア証明書を作ってシェア";
        btn.onclick = () => openCertificateModal(certInfo);
        certAction.append(btn);
      }
    }

    let requestSeq = 0;
    async function renderBoard() {
      const seq = ++requestSeq;
      const board = currentBoard();
      const localEntries = boardRecords(board);
      updateCertButton();

      if (social?.isOnlineConfigured()) {
        statusLine.textContent = "全国ランキング（TOP 500）を読み込み中…";
        body.replaceChildren(leaderboardList(localEntries));
        const res = await social.fetchBoard(board, 500);
        if (seq !== requestSeq) return;
        if (res.online) {
          const entries = res.entries || [];
          const totalCount = res.totalCount ?? entries.length;
          let myBannerText = "";
          const myLocalBest = localEntries.find(e => e.name === progress.name);
          if (myLocalBest) {
            const foundIdx = entries.findIndex(e => e.name === progress.name && e.total === myLocalBest.total);
            let myRank = foundIdx >= 0 ? foundIdx + 1 : null;
            if (myRank === null && social.fetchRankForScore) {
              myRank = await social.fetchRankForScore(board, myLocalBest.total);
              if (seq !== requestSeq) return;
            }
            if (myRank) {
              const rankText = social.formatRank ? social.formatRank(myRank) : `${myRank}位`;
              myBannerText = ` ／ あなたの全国順位：${rankText}${myRank > 500 ? "（500位圏外）" : ""}`;
            }
          }
          statusLine.textContent = `全国オンライン TOP ${Math.min(500, entries.length)}（全 ${totalCount.toLocaleString()}件・同点は0.1秒タイム順）${myBannerText}`;
          body.replaceChildren(leaderboardList(entries, null, "まだオンライン記録がありません"));
          return;
        }
        statusLine.textContent = "オフラインのためローカル記録を表示中";
      } else {
        statusLine.textContent = "このブラウザの記録（オンライン接続後に自動で全国ランキング化）";
      }
      body.replaceChildren(leaderboardList(localEntries));
    }

    function setMode(mode) {
      currentMode = mode;
      tabs.querySelectorAll("button").forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode)));
      select.replaceChildren();
      if (mode === "all") {
        select.hidden = true;
      } else if (mode === "stage") {
        select.hidden = false;
        LEVELS.forEach((level, idx) => select.add(new Option(`STAGE 0${idx + 1} ${level.name}（4面合計）`)));
      } else {
        select.hidden = false;
        LEVELS.forEach(level => ROUNDS.forEach((name, i) => select.add(new Option(`${level.name} ${i + 1}面 ${name}`))));
      }
      renderBoard();
    }

    for (const [mode, label] of modes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "button";
      btn.dataset.mode = mode;
      btn.textContent = label;
      btn.onclick = () => setMode(mode);
      tabs.append(btn);
    }
    select.onchange = renderBoard;
    panel.append(tabs, select, statusLine, body, certAction);
    setMode("all");
    showOverlay("ranking", "ランキング", "全クリア総合・ステージ別・面別のスコアを競えます。", [["閉じる", closeOverlay]], panel);
  };

  function clearResults() {
    const social = window.AfterClassSocial;
    const stageIndex = state.index;
    const scoreDetail = points();
    const { time, stealth, total } = scoreDetail;
    const undetected = !state.alerts;
    const rKey = roundKey(state.index, state.round);
    const prevBest = progress.bestRounds?.[rKey];
    if (!prevBest || total > prevBest.total || (total === prevBest.total && state.elapsed < prevBest.seconds)) {
      progress.bestRounds[rKey] = {
        total,
        seconds: state.elapsed,
        undetected: undetected || Boolean(prevBest?.undetected),
      };
    } else if (undetected && !prevBest.undetected) {
      prevBest.undetected = true;
    }

    const roundBoard = `r-${state.index}-${state.round}`;
    const entry = {
      name: progress.name,
      hero: progress.hero,
      seconds: state.elapsed,
      total,
      undetected,
      trophies: undetected ? 1 : 0,
    };
    saveLocalBoard(roundBoard, entry);

    const complete = state.round === ROUNDS.length - 1;
    const stageTotal = complete ? stageSummary(state.index) : null;
    const allTotal = allClearSummary();
    const isAllClear = complete && state.index === LEVELS.length - 1 && Boolean(allTotal);

    if (stageTotal) {
      saveLocalBoard(`s-${state.index}`, {
        name: progress.name,
        hero: progress.hero,
        seconds: stageTotal.seconds,
        total: stageTotal.total,
        trophies: stageTotal.trophies,
        undetected: stageTotal.trophies === stageTotal.maxTrophies,
      });
    }
    if (allTotal) {
      saveLocalBoard("all", {
        name: progress.name,
        hero: progress.hero,
        seconds: allTotal.seconds,
        total: allTotal.total,
        trophies: allTotal.trophies,
        undetected: allTotal.trophies === allTotal.maxTrophies,
      });
    }
    saveProgress();

    const panel = document.createElement("div");
    panel.className = "clear-results";
    panel.innerHTML = '<strong class="total"></strong><p class="score-breakdown"></p>';
    panel.querySelector(".total").textContent = total.toLocaleString() + " pt";
    const techText = scoreDetail.tags.length ? "　" + scoreDetail.tags.join("　") : "";
    panel.querySelector(".score-breakdown").textContent = `クリア 3,000　精密時間 +${time.toLocaleString()}　未発見 +${stealth.toLocaleString()}${techText}`;
    if (undetected) addTrophy(panel.querySelector(".total"));

    // Certificate & SNS share panel
    const { name: heroName, role: heroRole } = HEROES[entry.hero] || HEROES[0];
    const certInfo = isAllClear
      ? {
          kind: "all",
          title: "全12面 完全制覇！",
          subtitle: "教室・商店街・貨物港 オールクリア",
          playerName: progress.name,
          heroIndex: progress.hero,
          heroName, heroRole,
          total: allTotal.total,
          seconds: allTotal.seconds,
          timeText: formatTime(allTotal.seconds),
          trophies: allTotal.trophies,
          maxTrophies: allTotal.maxTrophies,
        }
      : stageTotal
        ? {
            kind: "stage",
            title: `STAGE 0${state.index + 1} ${LEVELS[state.index].name} 制覇！`,
            subtitle: "全4面クリア記録",
            playerName: progress.name,
            heroIndex: progress.hero,
            heroName, heroRole,
            total: stageTotal.total,
            seconds: stageTotal.seconds,
            timeText: formatTime(stageTotal.seconds),
            trophies: stageTotal.trophies,
            maxTrophies: stageTotal.maxTrophies,
          }
        : {
            kind: "round",
            title: `${LEVELS[state.index].name} ${state.round + 1}面 クリア！`,
            subtitle: ROUNDS[state.round],
            playerName: progress.name,
            heroIndex: progress.hero,
            heroName, heroRole,
            total,
            seconds: state.elapsed,
            timeText: formatTime(state.elapsed),
            undetected,
          };

    let sharePanel = null;
    if (social) {
      sharePanel = social.createSharePanel(certInfo);
      panel.append(sharePanel.element);
    }

    const heading = document.createElement("h3");
    const targetBoard = isAllClear ? "all" : stageTotal ? `s-${state.index}` : roundBoard;
    heading.textContent = isAllClear
      ? "全クリア総合 TOP 5"
      : stageTotal
        ? `STAGE 0${state.index + 1} 総合 TOP 5`
        : "この面の TOP 5";
    const listWrap = document.createElement("div");
    listWrap.append(leaderboardList(boardRecords(targetBoard).slice(0, 5), entry));
    panel.append(heading, listWrap);

    if (social?.isOnlineConfigured()) {
      heading.textContent += "（オンライン送信中…）";
      (async () => {
        const roundRes = await social.submitScore(roundBoard, entry);
        let stageRes = null;
        let allRes = null;
        if (stageTotal) {
          stageRes = await social.submitScore(`s-${stageIndex}`, {
            name: entry.name,
            hero: entry.hero,
            seconds: stageTotal.seconds,
            total: stageTotal.total,
            trophies: stageTotal.trophies,
            undetected: stageTotal.trophies === stageTotal.maxTrophies,
          });
        }
        if (allTotal) {
          allRes = await social.submitScore("all", {
            name: entry.name,
            hero: entry.hero,
            seconds: allTotal.seconds,
            total: allTotal.total,
            trophies: allTotal.trophies,
            undetected: allTotal.trophies === allTotal.maxTrophies,
          });
        }
        const primary = isAllClear ? allRes : stageTotal ? stageRes : roundRes;
        if (primary?.online) {
          const rankLabel = primary.rank ? (social.formatRank ? social.formatRank(primary.rank) : `${primary.rank}位`) : "";
          heading.textContent = (isAllClear ? "全国全クリア総合" : stageTotal ? `全国 STAGE 0${stageIndex + 1} 総合` : "全国 この面のランキング")
            + (rankLabel ? `（あなたの順位: ${rankLabel} / 全${(primary.totalCount || 1).toLocaleString()}件）` : "");
          listWrap.replaceChildren(leaderboardList((primary.entries || []).slice(0, 5), primary.entry));
          if (sharePanel && primary.rank) {
            certInfo.onlineRank = primary.rank;
            sharePanel.update(certInfo);
          }
        } else {
          heading.textContent = isAllClear ? "全クリア総合 TOP 5（ローカル）" : stageTotal ? `STAGE 0${stageIndex + 1} 総合 TOP 5（ローカル）` : "この面の TOP 5（ローカル）";
        }
      })();
    }

    return panel;
  }

  function triggerFX(shake, flash, color) {
    if (reducedMotion) return;
    screenShake = Math.max(screenShake, shake);
    screenFlash = Math.max(screenFlash, flash);
    if (color) screenFlashColor = color;
  }

  function addHitPopup(x, y, text, color = "#ffe88a", size = 9) {
    hitPopups.push({ x, y, text, color, size, life: .95, maxLife: .95 });
  }

  function spawnBurst(x, y, count, colors, speed = 42, size = 2.6, gravity = 32, kind = "star") {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - .5) * .45;
      const spd = speed * (.55 + Math.random() * .75);
      particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (gravity > 0 ? 12 : 0),
        size: size * (.7 + Math.random() * .6),
        color: colors[i % colors.length],
        gravity,
        kind,
        life: .48 + Math.random() * .28,
        maxLife: .76,
      });
    }
  }

  function spawnRing(x, y, maxR, color = "#ffe88a", duration = .45, width = 1.8) {
    if (reducedMotion) return;
    rings.push({ x, y, maxR, color, age: 0, duration, width });
  }

  function spawnBeam(x, y, width = 16, color = "#ffe88a", duration = .55) {
    if (reducedMotion) return;
    beams.push({ x, y, width, color, age: 0, duration });
  }

  function showCutin(kicker, title, color = "#ffd16b", imgSrc = null) {
    const el = $("#ac-cutin");
    if (!el || reducedMotion) return;
    $("#ac-cutin-kicker").textContent = kicker;
    $("#ac-cutin-title").textContent = title;
    $("#ac-cutin-img").src = imgSrc || `assets/hero-${state?.player?.hero ?? progress.hero}.webp`;
    el.style.setProperty("--cutin-color", color);
    el.hidden = false;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    cutinUntil = performance.now() + 1180;
  }

  function guardSpeaker(guard) {
    if (!guard) return "guard-teacher";
    if (guard.district === "port") return "guard-security";
    return guard.role === "teacher" ? "guard-teacher" : "guard-student";
  }

  function guardPortrait(guard) {
    const sp = guardSpeaker(guard);
    return sp === "guard-security" ? "assets/cpu-purple.webp" : sp === "guard-student" ? "assets/cpu-orange.webp" : "assets/cpu-red.webp";
  }

  function heroSpeak(situation, mood = "hyped", priority = false) {
    if (!state || gameScreen.hidden) return;
    window.GameReactions?.show({
      container: map.parentElement,
      speakerId: `hero-${state.player.hero}`,
      situation,
      mood,
      slot: "player",
      priority,
    });
  }

  function guardSpeak(guard, situation, mood = "smug", priority = false) {
    if (!state || gameScreen.hidden) return;
    window.GameReactions?.show({
      container: map.parentElement,
      speakerId: guardSpeaker(guard),
      situation,
      mood,
      slot: "enemy",
      priority,
    });
  }

  function playToneSoft(start, end, length, type, peak, cutoff = 3000, delay = 0) {
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const now = audioContext.currentTime + delay;
    const signal = audioContext.createOscillator();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    signal.type = type;
    signal.frequency.setValueAtTime(start, now);
    signal.frequency.exponentialRampToValueAtTime(Math.max(40, end), now + length);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(.014, length * .2));
    gain.gain.exponentialRampToValueAtTime(.0001, now + length);
    signal.connect(filter).connect(gain).connect(audioContext.destination);
    signal.start(now);
    signal.stop(now + length + .02);
  }

  let footstepNoise;
  const footstepRooms = new Map();
  const roomReflections = {
    classroom: [[.021, .14, -.55], [.039, .10, .6], [.065, .055, -.25], [.102, .035, .4]],
    street: [[.045, .07, -.5], [.083, .035, .58]],
    port: [[.037, .06, .6], [.079, .026, -.45], [.14, .016, .3]],
  };

  function footstepRoom(theme) {
    if (footstepRooms.has(theme)) return footstepRooms.get(theme);
    const input = audioContext.createBiquadFilter();
    input.type = "lowpass";
    input.frequency.value = theme === "classroom" ? 1200 : 850;
    for (const [seconds, level, side] of roomReflections[theme] || roomReflections.street) {
      const delay = audioContext.createDelay(.2);
      delay.delayTime.value = seconds;
      const attenuation = audioContext.createGain();
      attenuation.gain.value = level;
      const reflectionPan = audioContext.createStereoPanner();
      reflectionPan.pan.value = side;
      input.connect(delay).connect(attenuation).connect(reflectionPan).connect(audioContext.destination);
    }
    footstepRooms.set(theme, input);
    return input;
  }

  function unlockFootstepAudio() {
    if (!settings.sound || !window.AudioContext) return;
    audioContext ||= new AudioContext();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  }
  window.addEventListener("pointerdown", unlockFootstepAudio, { passive: true });
  window.addEventListener("keydown", unlockFootstepAudio, { passive: true });

  function playFootstep(actor, gain, transmission = 1) {
    if (!settings.sound || !window.AudioContext) return;
    audioContext ||= new AudioContext();
    if (audioContext.state !== "running") return;
    if (!footstepNoise) {
      footstepNoise = audioContext.createBuffer(1, Math.round(audioContext.sampleRate * .14), audioContext.sampleRate);
      const samples = footstepNoise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    const now = audioContext.currentTime;
    const theme = state.level.theme;
    const wood = theme === "classroom" && Math.abs(actor.y - state.level.corridor) > 20;
    const noise = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const envelope = audioContext.createGain();
    const pan = audioContext.createStereoPanner();
    noise.buffer = footstepNoise;
    noise.playbackRate.value = .9 + Math.random() * .24;
    filter.type = "lowpass";
    const surfaceCutoff = wood ? 730 : theme === "port" ? 1650 : 1050;
    filter.frequency.value = surfaceCutoff * transmission;
    pan.pan.value = Math.max(-.85, Math.min(.85, (actor.x - state.player.x) / 100));
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.linearRampToValueAtTime(gain, now + .009);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + (wood ? .105 : .077));
    noise.connect(filter).connect(envelope);
    envelope.connect(pan).connect(audioContext.destination);
    envelope.connect(footstepRoom(theme));
    noise.start(now);
  }

  function playSound(kind) {
    if (kind === "alarm") {
      triggerFX(3.4, .28, "#ff5e7e");
    }
    if (!settings.sound || !window.AudioContext) return;
    try {
      if (kind === "pick") {
        playToneSoft(587, 784, .11, "sine", .08, 3600, 0);
        playToneSoft(880, 1175, .14, "triangle", .07, 4000, .055);
        return;
      }
      if (kind === "win") {
        [523, 659, 784, 1046, 1318].forEach((f, i) => playToneSoft(f, f * 1.01, .22, "triangle", .09, 3800, i * .075));
        return;
      }
      if (kind === "alarm") {
        playToneSoft(390, 240, .18, "triangle", .1, 1400, 0);
        playToneSoft(310, 180, .2, "sawtooth", .055, 1100, .07);
        return;
      }
      if (kind === "hit") {
        playToneSoft(190, 72, .12, "triangle", .12, 1200, 0);
        playToneSoft(680, 980, .08, "sine", .065, 3600, .02);
        return;
      }
      const sounds = {
        box: [175, 112, .11, "triangle", .08, 1600],
        throw: [360, 160, .14, "triangle", .075, 2200],
        mist: [480, 220, .22, "sine", .08, 2200],
        shoe: [420, 640, .16, "sine", .08, 3200],
        tap: [240, 110, .1, "triangle", .085, 1600],
      };
      const [start, end, length, type, peak, cutoff] = sounds[kind] || sounds.tap;
      playToneSoft(start, end, length, type, peak, cutoff, 0);
    } catch {
      // Audio availability does not affect the controls.
    }
  }

  function icon(node, name) {
    node.dataset.icon = name;
    Art.hydrate(node, name, true);
  }

  function refreshSound() {
    const button = $("#sound");
    button.setAttribute("aria-pressed", String(settings.sound));
    button.setAttribute("aria-label", settings.sound ? "効果音をオフにする" : "効果音をオンにする");
    icon(button.firstElementChild, settings.sound ? "sound" : "mute");
  }

  function toast(message) {
    const node = $("#toast");
    node.textContent = message;
    node.hidden = false;
    toastUntil = performance.now() + 2400;
  }

  function resetInput() {
    heldKeys.clear();
    releaseStick();
    $$(".dpad .held").forEach(button => button.classList.remove("held"));
  }

  function closeOverlay() {
    overlay.close();
    $("#confetti").replaceChildren();
    syncMusic();
    dialogKind = "";
    resetInput();
  }

  let command = "";
  let taps = 0;
  let lastTap = 0;

  function beginDebug(mode) {
    debugSession ??= { state, touchSneak };
    debugSession.mode = mode;
    debugSession.progress = { unlocked: 0, rounds: {} };
    loadLevel(0, 0);
    if (mode === "all") debugMenu();
  }

  function debugMenu() {
    const actions = debugSession ? [["タイトルに戻る", showTitle]] : [["閉じる", closeOverlay]];
    if (debugSession && !state.outcome) actions.unshift(["つづける", closeOverlay]);

    const menu = document.createElement("div");
    menu.className = "debug-menu";
    for (const [mode, label] of [["fresh", "初期状態"], ["all", "全12面解放"]]) {
      const button = document.createElement("button");
      button.className = "button primary";
      button.textContent = label;
      button.onclick = () => beginDebug(mode);
      menu.append(button);
    }
    if (debugSession) {
      LEVELS.forEach((level, index) => {
        const heading = document.createElement("strong");
        heading.textContent = level.name;
        menu.append(heading);
        ROUNDS.forEach((name, round) => {
          const button = document.createElement("button");
          button.className = "button";
          button.textContent = (round + 1) + "・" + name;
          button.disabled = debugSession.mode === "fresh" && (
            index > debugSession.progress.unlocked ||
            round > (debugSession.progress.rounds[index] || 0)
          );
          button.onclick = () => loadLevel(index, round);
          menu.append(button);
        });
      });
    }
    const description = debugSession?.mode === "fresh" ? "初期状態のデバッグ中。クリアすると次の面が開きます。"
      : debugSession ? "全12面からテストする面を選べます。"
        : "初期状態から順に進むか、全12面を解放して選べます。";
    showOverlay("debug", "デバッグ面選択", description + " テストの進行とスコアは保存されません。", actions, menu);
    menu.querySelector("button").focus();
  }

  $("#debug-menu").onclick = debugMenu;
  $("#title-heading").onclick = () => {
    const now = performance.now();
    taps = now - lastTap < 1200 ? taps + 1 : 1;
    lastTap = now;
    if (taps === 5) {
      taps = 0;
      debugMenu();
    }
  };
  window.addEventListener("keydown", event => {
    if (!gameScreen.hidden || overlay.open || roster.open || event.target.matches?.("input,textarea,select,[contenteditable]") ||
        event.ctrlKey || event.metaKey || event.altKey || event.repeat) {
      command = "";
      return;
    }
    command = (command + event.code.replace(/^Key/, "")).slice(-5);
    if (command === "DEBUG") {
      command = "";
      debugMenu();
    }
  });

  function canResume() {
    return !debugSession && Boolean(progress.checkpoint);
  }

  function saveCheckpoint() {
    if (debugSession || !state || state.outcome) return;
    const { mapArt, level, obstacles, player, tracks, ...play } = state;
    const boxIndex = state.boxes.indexOf(player.box);
    progress.checkpoint = structuredClone({
      version: 1, touchSneak,
      play: { ...play, player: { ...player, box: null }, boxIndex },
    });
    saveProgress();
  }

  function refreshTitleStart() {
    $("#choose-player").textContent = "プレイヤー　" + progress.name;
    const finished = progress.cleared.length === LEVELS.length;
    const continuing = canResume() || ((progress.unlocked > 0 || progress.rounds[0]) && !finished);
    $("#start-label").textContent = continuing ? "つづきから" : finished ? "もう一度はじめる" : "ゲームをはじめる";
  }

  function setScreen(showGame) {
    gameScreen.hidden = !showGame;
    titleScreen.hidden = showGame;
    titleBack.hidden = !showGame;
    shell.dataset.screen = showGame ? "game" : "title";
    if (showGame) fitMapToDisplay();
    resetInput();
  }

  function showTitle() {
    setEditControls(false);
    if (isLandscapeActive()) setLandscapeMode(false);
    if (document.documentElement.dataset.immersive === "true") setFullscreenMode(false);
    if (overlay.open) closeOverlay();
    saveCheckpoint();
    setScreen(false);
    if (debugSession) {
      ({state, touchSneak} = debugSession);
      debugSession = undefined;
      $("#debug-menu").hidden = true;
      if (state) refreshLevel();
    }
    refreshTitleStart();
    refreshStages();
    window.scrollTo(0, 0);
    startButton.focus({ preventScroll: true });
  }

  function enterGame(index) {
    if (canResume() && !state) {
      const checkpoint = progress.checkpoint;
      loadLevel(checkpoint.play.index, checkpoint.play.round, checkpoint);
    } else if (index !== undefined) loadLevel(index, progress.cleared.length === LEVELS.length ? 0 : undefined);
    else {
      setScreen(true);
      syncMusic();
    }
    draw();
    requestAnimationFrame(applyControllerPositions);
    window.scrollTo(0, 0);
  }

  function loadLevel(index, round = Math.min(ROUNDS.length - 1, progress.rounds[index] || 0), checkpoint = null) {
    if (overlay.open) closeOverlay();
    setScreen(true);
    window.scrollTo(0,0);
    setEditControls(false);
    requestAnimationFrame(applyControllerPositions);
    syncMusic();
    const level = makeRound(index, round);
    state = {
      index, level, round,
      panels:level.panels.map(([x,y]) => ({x,y})),
      noiseDelay:0, exposed:false,
      mapArt: Art.makeMap(level),
      obstacles: [...level.walls, ...level.furniture],
      player: { hero: progress.hero, x: level.start[0], y: level.start[1], facing: Math.PI / 2, box: null, moving: false, silent: 0, cooldown: 0 },
      boxes: level.boxes.map(box => ({ ...box })),
      guards: level.guards.map(guard => ({
        ...guard, district:level.theme, x: guard.points[0][0], y: guard.points[0][1], waypoint: 1,
        mode: "patrol", suspicion: 0, lost: 0, sleep: 0, stun: 0, pause: .65,
        target: null, turnDelay: 0, route: [], routeGoal: null, moving: false,
      })),
      supplies: level.supplies.map(supply => ({ ...supply, picked: false })),
      key: { x: level.key[0], y: level.key[1] },
      exit: { x: level.exit[0], y: level.exit[1] },
      inventory: [...level.inventory, 1, 1, 1],
      effects: [],
      elapsed: 0,
      tracks: [], slow: 0, dash: 0,
      started: false,
      outcome: "",
      alerts: 0,
      tech: { itemsUsed: 0, sleepHits: 0, meleeHits: 0, chalkThrows: 0, closeCalls: 0, boxEvades: 0, suppliesPicked: 0 },
    };
    touchSneak = checkpoint?.touchSneak === true;
    if (checkpoint) {
      const {boxIndex, ...play} = structuredClone(checkpoint.play);
      Object.assign(state, play);
      state.player.box = state.boxes[boxIndex] || null;
      state.player.moving = false;
    }
    refreshLevel();
    saveCheckpoint();
    particles.length = 0;
    rings.length = 0;
    beams.length = 0;
    afterimages.length = 0;
    hitPopups.length = 0;
    hitstopTimer = 0;
    $("#ac-cutin").hidden = true;
    $(".arena").dataset.chase = "false";
    window.GameReactions?.clear();
    heroSpeak("start", "calm", false);
    if (!debugSession && !checkpoint) {
      window.MinigameAnalytics?.trackStage("stage_start", "afterclass", index + 1, { round: round + 1 });
      window.MinigameStats?.recordPlay("afterclass");
    }
  }

  function refreshLevel() {
    const {index, round, level} = state;
    $("#debug-menu").hidden = !debugSession;
    $("#touch-sneak").setAttribute("aria-pressed", String(touchSneak));
    $("#toast").hidden = true;
    $("#stage-heading").focus({ preventScroll: true });
    $("#stage-number").textContent = String(index + 1).padStart(2, "0");
    const stageTitle = $("#stage-title");
    stageTitle.textContent = level.name + " " + (round + 1) + "/" + ROUNDS.length;
    if (!debugSession && progress.trophies[roundKey(index, round)]) addTrophy(stageTitle);
    $("#trick").textContent = ROUNDS[round] + " ・ " + ROOMS[index].name + "　" + ROOMS[index].hint;
    const msTrick = $("#ms-trick");
    if (msTrick) msTrick.textContent = "💡 " + ROOMS[index].name;
    $("#goal-key-text").textContent = level.keyText;
    $("#goal-exit-text").textContent = level.exitText;
    resetInput();
    refreshGoals();
    refreshInventory();
    refreshStages();
    lastAlert = "";
    refreshStatus();
  }

  function refreshGoals() {
    $("#switches").hidden = !state.level.panels.length;
    $("#switches").textContent = "緑の配電盤を調べる　" + (state.level.panels.length-state.panels.length) + "/" + state.level.panels.length;
    const completed = [state.key.picked, state.outcome === "clear"];
    [$("#goal-key"), $("#goal-exit")].forEach((row, index) => {
      row.classList.toggle("done", Boolean(completed[index]));
      const marker = row.firstElementChild;
      if (completed[index]) {
        Art.hydrate(marker, "check", true);
        marker.setAttribute("role", "img");
        marker.setAttribute("aria-label", "完了");
      } else {
        marker.replaceChildren();
        marker.removeAttribute("role");
        marker.removeAttribute("aria-label");
      }
    });
    const msKey = $("#ms-step-key");
    const msPanel = $("#ms-step-panel");
    const msExit = $("#ms-step-exit");
    if (msKey) {
      msKey.classList.toggle("done", Boolean(state.key.picked));
      msKey.textContent = state.key.picked ? "✅ 鍵" : "🔑 鍵";
    }
    if (msPanel) {
      const totalP = state.level.panels.length;
      const doneP = totalP - state.panels.length;
      msPanel.hidden = !totalP;
      msPanel.classList.toggle("done", totalP > 0 && state.panels.length === 0);
      msPanel.textContent = state.panels.length === 0 ? "✅ 配電盤" : `⚡ 配電盤 ${doneP}/${totalP}`;
    }
    if (msExit) {
      const exitReady = Boolean(state.key.picked && !state.panels.length);
      msExit.classList.toggle("done", state.outcome === "clear");
      msExit.classList.toggle("ready", exitReady && state.outcome !== "clear");
      msExit.textContent = exitReady ? "🚪 出口OPEN!" : "🚪 出口";
    }
  }

  function refreshStages() {
    [...stageButtons, ...titleStages].forEach(button => {
      const onTitle = button.hasAttribute("data-title-stage");
      const index = Number(onTitle ? button.dataset.titleStage : button.dataset.stage);
      const active = !onTitle && index === state?.index;
      const unlocked = debugSession?.mode === "all" ? LEVELS.length - 1
        : debugSession?.progress.unlocked ?? progress.unlocked;
      button.disabled = index > unlocked;
      if (active) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      const indicator = button.lastElementChild;
      const cleared = progress.cleared.includes(index);
      indicator.hidden = !onTitle && !button.disabled && !cleared;
      icon(indicator, cleared ? "check" : button.disabled ? "lock" : "arrow");
      button.setAttribute("aria-label", `${index + 1} ${LEVELS[index].name}${cleared ? " クリア済み" : button.disabled ? " 未解放" : ""}`);
    });
  }

  function refreshInventory() {
    itemButtons.forEach((button, index) => {
      button.disabled = state.inventory[index] === 0;
      button.querySelector(".quantity").textContent = "×" + state.inventory[index];
    });
  }

  function formatTime(time) {
    const seconds = Math.floor(time);
    return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, "0")).join(":");
  }

  function refreshStatus() {
    const { time, stealth } = points();
    for (const [id, value] of [["bonus", time], ["stealth", stealth], ["best", scores(state.index)[0]?.total || 0]]) {
      const node = $("#" + id);
      const label = value.toLocaleString();
      if (node.textContent !== label) node.textContent = label;
    }
    const durations = [0,0,state.player.silent,state.slow,state.dash,0];
    itemButtons.forEach((button,index) => {
      const remaining = Math.ceil(durations[index]);
      const hint = button.querySelector("small");
      const label = remaining ? itemHints[index].split(" ")[0] + " 残" + remaining + "秒" : itemHints[index];
      if (hint.textContent !== label) hint.textContent = label;
      button.classList.toggle("active-item",remaining > 0);
      const name = ITEMS[index].name + " 残り" + state.inventory[index] + "個 " + label;
      if (button.getAttribute("aria-label") !== name) button.setAttribute("aria-label",name);
    });
    const objective = !state.key.picked
      ? `🔑 ${state.level.keyText}`
      : state.panels.length
        ? `⚡ 配電盤を調べる（あと${state.panels.length}台）`
        : `🚪 ${state.level.exitText}`;
    if ($("#objective").textContent !== objective) $("#objective").textContent = objective;
    const timer = formatTime(state.elapsed);
    if ($("#timer").textContent !== timer) $("#timer").textContent = timer;
    const chasing = state.guards.some(guard => guard.mode === "chase");
    $(".arena").dataset.chase = String(chasing);
    const danger = Math.max(0, ...state.guards.map(guard => guard.suspicion));
    const percent = chasing ? 100 : Math.floor(danger * 100);
    const watch = percent > 7;
    const mode = chasing ? "chase" : watch ? "watch" : state.player.box ? "hidden" : "safe";
    const text = chasing ? "追いかけられている" : watch ? "気づかれそう" : state.player.box ? "段ボールに隠れている" : state.player.silent > 0 ? "足音を消している" : "見つかっていない";
    const alert = `${percent}/${mode}/${text}`;
    if (alert === lastAlert) return;
    lastAlert = alert;
    const dangerLabel = chasing ? "🚨 追跡中!!" : state.player.box ? `📦 隠密 ${percent}%` : watch ? `⚠️ 警戒 ${percent}%` : `安全 ${percent}%`;
    const dangerColor = chasing ? "var(--danger)" : watch ? "var(--amber)" : state.player.box ? "var(--purple)" : "var(--mint)";
    $("#danger").textContent = dangerLabel;
    $("#danger").style.color = dangerColor;
    const msBar = $("#mobile-status");
    if (msBar) msBar.dataset.threat = mode;
    const msFill = $("#ms-alert-fill");
    if (msFill) {
      msFill.style.width = `${Math.max(chasing ? 100 : 0, percent)}%`;
      msFill.style.background = dangerColor;
    }
    $("#alert-percent").textContent = percent + "%";
    const announcement = $("#alert-state span");
    if (announcement.textContent !== text) announcement.textContent = text;
    $(".alert-panel").dataset.threat = mode;
    meter.setAttribute("aria-valuenow", String(percent));
    meter.setAttribute("aria-valuetext", percent + "% " + text);
    meter.style.setProperty("--meter-color", chasing ? "var(--danger)" : watch ? "var(--amber)" : "var(--mint)");
    [...meter.children].forEach((segment, index) => {
      segment.style.setProperty("--fill", Math.min(100, Math.max(0, (percent / 12.5 - index) * 100)) + "%");
    });
  }

  function showOverlay(kind, title, description, actions, detail) {
    setEditControls(false);
    resetInput();
    dialogKind = kind;
    icon($("#overlay-icon"), kind === "help" ? "help" : kind === "clear" ? "check" : kind === "caught" ? "eye" : "pause");
    $("#overlay-title").textContent = title;
    $("#overlay-description").textContent = description;
    const details = $("#overlay-details");
    details.replaceChildren();
    if (detail) details.append(detail);
    const buttons = $("#overlay-actions");
    buttons.replaceChildren();
    actions.forEach(([label, action], index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = index === 0 ? "button primary" : "button";
      button.textContent = label;
      button.addEventListener("click", action);
      buttons.append(button);
    });
    if (!overlay.open) overlay.showModal();
    syncMusic();
    overlay.classList.toggle("victory", kind === "clear");
    if (kind === "clear" && !reducedMotion) {
      for (let i = 0; i < 52; i++) {
        const piece = document.createElement("i");
        piece.style.left = Math.random() * 100 + "%";
        piece.style.animationDelay = Math.random() * .8 + "s";
        $("#confetti").append(piece);
      }
    }
    buttons.firstElementChild.focus();
  }

  function showHelp() {
    showOverlay("help", "あそびかた", "巡回の視界をかわして鍵を拾い、出口を開けよう。タッチ操作では画面下のボタンともちものを使えます。", [
      [gameScreen.hidden ? "タイトルに戻る" : "ゲームに戻る", closeOverlay],
    ], $("#help-details").content.cloneNode(true));
  }

  function pause() {
    if (gameScreen.hidden || state.outcome) return;
    if (dialogKind === "pause" || dialogKind === "help") {
      closeOverlay();
      return;
    }
    const quickBar = document.createElement("div");
    quickBar.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:4px;";
    const makeToggle = (labelFn, onClick) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "button";
      const sync = () => { btn.textContent = labelFn(); };
      sync();
      btn.addEventListener("click", () => { onClick(); sync(); });
      return btn;
    };
    quickBar.append(
      makeToggle(() => (settings.music ? "BGM ON" : "BGM OFF"), () => $("#bgm").click()),
      makeToggle(() => (settings.sound ? "効果音 ON" : "効果音 OFF"), () => $("#sound").click()),
      makeToggle(() => (window.GameReactions?.isVoiceEnabled?.() !== false ? "VOICE ON" : "VOICE OFF"), () => $("#voice-toggle")?.click()),
      makeToggle(() => "あそびかた", () => showHelp())
    );
    showOverlay("pause", "一時停止", state.level.guidance, [
      ["つづける", closeOverlay],
      ["このステージをやり直す", () => loadLevel(state.index,state.round)],
      ["タイトルに戻る", showTitle],
    ], quickBar);
  }

  function nextStageWithAd(index) {
    if (adPending) return;
    adPending = true;
    shell.inert = true;
    closeOverlay();
    GameAds.sound(settings.music || settings.sound);
    GameAds.nextStage(() => {
      adPending = false;
      shell.inert = false;
      loadLevel(index, 0);
    });
  }

  function finish(cleared) {
    if (state.outcome) return;
    const nextIndex = state.round === ROUNDS.length - 1 ? state.index + 1 : state.index;
    const nextRound = nextIndex === state.index ? state.round + 1 : 0;
    state.outcome = cleared ? "clear" : "caught";
    if (debugSession) {
      playSound(cleared ? "win" : "alarm");
      if (cleared) refreshGoals();
      const score = cleared ? " ・ " + points().total.toLocaleString() + " pt" : "";
      const actions = [
        ["面を選ぶ", debugMenu],
        ["もう一度", () => loadLevel(state.index, state.round)],
        ["タイトルに戻る", showTitle],
      ];
      if (cleared && debugSession.mode === "fresh") {
        const test = debugSession.progress;
        test.rounds[state.index] = Math.max(test.rounds[state.index] || 0, state.round + 1);
        if (LEVELS[nextIndex]) test.unlocked = Math.max(test.unlocked, nextIndex);
        refreshStages();
      }
      if (cleared && LEVELS[nextIndex]) actions.unshift(["次の面へ", () => loadLevel(nextIndex, nextRound)]);
      showOverlay(cleared ? "clear" : "caught", cleared ? "テストクリア！" : "見つかった！",
        "DEBUG ・ " + formatTime(state.elapsed) + score + "（記録対象外）", actions);
      return;
    }
    window.MinigameAnalytics?.trackStage(cleared ? "stage_clear" : "game_over", "afterclass", state.index + 1, {
      round: state.round + 1,
      elapsed: state.elapsed,
    });
    progress.checkpoint = null;
    if (!cleared) {
      saveProgress();
      playSound("alarm");
      const catcher = state.guards.slice().sort((a, b) => distance(a, state.player) - distance(b, state.player))[0];
      triggerFX(5.5, .36, "#ff4d6d");
      spawnRing(state.player.x, state.player.y, 44, "#ff5e7e", .5, 2.4);
      showCutin("CAUGHT!!", "見つかった…！", "#ff5e7e", guardPortrait(catcher));
      guardSpeak(catcher, "ac_caught", "smug", true);
      const caughtState = state;
      setTimeout(() => { if (state === caughtState && state.outcome === "caught") heroSpeak("lose", "lose", false); }, 1800);
      showOverlay("caught", "見つかった！", "視界を避けるか、チョークの音で巡回を引き離そう。", [
        ["もう一度", () => loadLevel(state.index,state.round)],
        ["タイトルに戻る", showTitle],
      ]);
      return;
    }

    const current = state.index;
    const complete = state.round === 3;
    const last = complete && current === LEVELS.length - 1;
    if (!state.alerts) {
      progress.trophies[roundKey(current, state.round)] = true;
      if (!$("#stage-title .trophy")) addTrophy($("#stage-title"));
    }
    progress.rounds[current] = Math.max(progress.rounds[current] || 0, state.round+1);
    if (complete) {
      progress.unlocked = Math.max(progress.unlocked, Math.min(current + 1, LEVELS.length - 1));
      if (!progress.cleared.includes(current)) progress.cleared.push(current);
    }
    refreshStages();
    refreshGoals();
    playSound("win");
    triggerFX(3.2, .3, "#ffe88a");
    showCutin(state.alerts ? "STAGE CLEAR!!" : "PERFECT STEALTH!!", last ? "完全脱出おめでとう!!" : "突破成功!!", "#ffd16b");
    heroSpeak("win", "win", true);
    const fwColors = ["#ffd16b", "#86d6b2", "#c0adf3", "#ff9b85", "#7ad7f0"];
    for (let b = 0; b < 5; b++) {
      const fx = 70 + b * 85;
      const fy = 65 + (b % 2) * 110;
      spawnRing(fx, fy, 42, fwColors[b % fwColors.length], .7, 2.2);
      spawnBurst(fx, fy, 12, fwColors, 58, 3.2, 24, "star");
    }

    const actions = last
      ? [["タイトルに戻る", showTitle], ["もう一度", () => loadLevel(current,state.round)]]
      : [[complete ? "次のステージへ" : "次の面へ", () => complete ? nextStageWithAd(current + 1) : loadLevel(current,state.round+1)], ["もう一度", () => loadLevel(current,state.round)], ["タイトルに戻る", showTitle]];
    const result = state.alerts ? `発見 ${state.alerts}回` : "一度も見つからずにクリア";
    showOverlay("clear", last ? "港を抜けた！" : complete ? "ステージクリア！" : "第" + (state.round+1) + "面クリア！", `${formatTime(state.elapsed)}  ·  ${result}`, actions, clearResults());
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function rayLimit(origin, dx, dy, limit, obstacles = state.obstacles) {
    for (const { x, y, w, h } of obstacles) {
      if (!dx && (origin.x < x || origin.x > x + w)) continue;
      if (!dy && (origin.y < y || origin.y > y + h)) continue;
      const x1 = dx ? (x - origin.x) / dx : -Infinity;
      const x2 = dx ? (x + w - origin.x) / dx : Infinity;
      const y1 = dy ? (y - origin.y) / dy : -Infinity;
      const y2 = dy ? (y + h - origin.y) / dy : Infinity;
      const entry = Math.max(Math.min(x1, x2), Math.min(y1, y2), 0);
      const leave = Math.min(Math.max(x1, x2), Math.max(y1, y2));
      if (entry <= leave && entry < limit) limit = entry;
    }
    return limit;
  }

  function lineOfSight(a, b) {
    return rayLimit(a, b.x - a.x, b.y - a.y, 1) === 1;
  }

  function soundTransmission(source, listener) {
    const dx = listener.x - source.x;
    const dy = listener.y - source.y;
    if (rayLimit(source, dx, dy, 1, state.level.walls) < 1) return .52;
    return lineOfSight(source, listener) ? 1 : .83;
  }

  function blocked(x, y, radius) {
    if (x < BOUNDS.x + radius || x > BOUNDS.x + BOUNDS.w - radius ||
        y < BOUNDS.y + radius || y > BOUNDS.y + BOUNDS.h - radius) return true;
    return state.obstacles.some(box => {
      const closestX = Math.max(box.x, Math.min(x, box.x + box.w));
      const closestY = Math.max(box.y, Math.min(y, box.y + box.h));
      return Math.hypot(x - closestX, y - closestY) < radius;
    });
  }

  function advance(actor, dx, dy, radius) {
    const beforeX = actor.x;
    const beforeY = actor.y;
    if (!blocked(actor.x + dx, actor.y, radius)) actor.x += dx;
    if (!blocked(actor.x, actor.y + dy, radius)) actor.y += dy;
    return Math.hypot(actor.x - beforeX, actor.y - beforeY);
  }

  function clearMove(a, b, radius) {
    const steps = Math.ceil(distance(a, b) / 3);
    for (let step = 1; step <= steps; step++) {
      const ratio = step / steps;
      if (blocked(a.x + (b.x - a.x) * ratio, a.y + (b.y - a.y) * ratio, radius)) return false;
    }
    return true;
  }

  function findRoute(from, destination, radius) {
    const spacing = 8;
    const columns = Math.floor(MAP_WIDTH / spacing);
    const rows = Math.floor(MAP_HEIGHT / spacing);
    const startX = Math.floor(from.x / spacing);
    const startY = Math.floor(from.y / spacing);
    const start = startY * columns + startX;
    const nodes = new Map();
    const open = [];
    const visited = new Set();
    const point = (index) => ({ x: index % columns * spacing + 4, y: Math.floor(index / columns) * spacing + 4 });
    const initial = { index: start, cost: 0, score: distance(from, destination), prior: null, position: from };
    let best = initial;
    nodes.set(start, initial);
    open.push(initial);

    const destBlocked = blocked(destination.x, destination.y, radius);
    let expanded = 0;
    while (open.length && expanded < 420) {
      let index = 0;
      for (let i = 1; i < open.length; i++) if (open[i].score < open[index].score) index = i;
      const [current] = open.splice(index, 1);
      if (visited.has(current.index)) continue;
      visited.add(current.index);
      expanded++;
      const distToDest = distance(current.position, destination);
      if (distToDest < distance(best.position, destination)) best = current;
      if (distToDest < 20 && !destBlocked && clearMove(current.position, destination, radius)) {
        best = { prior: current, position: destination };
        break;
      }
      if (destBlocked && distToDest <= spacing * 1.35) {
        best = current;
        break;
      }
      const x = current.index % columns;
      const y = Math.floor(current.index / columns);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]]) {
        const nextX = x + dx;
        const nextY = y + dy;
        if (nextX < 0 || nextX >= columns || nextY < 0 || nextY >= rows) continue;
        const id = nextY * columns + nextX;
        if (visited.has(id)) continue;
        const position = point(id);
        const cost = current.cost + distance(current.position, position);
        if (nodes.has(id) && nodes.get(id).cost <= cost) continue;
        if (!clearMove(current.position, position, radius)) continue;
        const node = { index: id, position, cost, score: cost + distance(position, destination), prior: current };
        nodes.set(id, node);
        open.push(node);
      }
    }
    const result = [];
    while (best.prior) {
      result.push(best.position);
      best = best.prior;
    }
    return result.reverse();
  }

  function walkTo(guard, target, speed, dt) {
    const radius = 4;
    let next = target;
    if (clearMove(guard, target, radius)) {
      guard.route = [];
      guard.routeGoal = null;
    } else {
      if (!guard.routeGoal || distance(guard.routeGoal, target) > 11 || guard.turnDelay <= 0) {
        guard.route = findRoute(guard, target, radius);
        guard.routeGoal = { x: target.x, y: target.y };
        guard.turnDelay = .6;
      }
      while (guard.route.length && distance(guard, guard.route[0]) < 2) guard.route.shift();
      next = guard.route[0] || target;
    }

    const dx = next.x - guard.x;
    const dy = next.y - guard.y;
    const length = Math.hypot(dx, dy);
    if (length < .2) return;
    const targetAngle = Math.atan2(dy, dx);
    const turnSpeed = guard.mode === "chase" ? 11.5 : 6.8;
    const diff = angleDifference(targetAngle, guard.facing);
    guard.facing += Math.sign(diff) * Math.min(Math.abs(diff), turnSpeed * dt);
    const step = Math.min(speed * dt, length) / length;
    guard.moving = advance(guard, dx * step, dy * step, radius) > .06;
  }

  function coneShape(guard) {
    return {
      range: guard.mode === "chase" ? 98 : guard.role === "teacher" ? 79 : 63,
      angle: guard.mode === "chase" ? .92 : guard.role === "teacher" ? .57 : .59,
    };
  }

  function angleDifference(a, b) {
    return Math.atan2(Math.sin(a - b), Math.cos(a - b));
  }

  function investigateAt(position, radius, kind = "sound") {
    let alertedGuard = null;
    for (const guard of state.guards) {
      if (guard.sleep > 0 || guard.stun > 0 || guard.mode === "chase") continue;
      const range = distance(guard, position);
      if (range > radius) continue;
      if (kind === "visual" || range <= radius * soundTransmission(position, guard)) {
        if (guard.mode !== "investigate" && !alertedGuard) alertedGuard = guard;
        guard.mode = "investigate";
        guard.target = { x: position.x, y: position.y };
        guard.lost = 3.8;
        guard.pause = 0;
      }
    }
    if (alertedGuard) {
      spawnRing(alertedGuard.x, alertedGuard.y - 12, 18, "#ffd16b", .35, 1.4);
      addHitPopup(alertedGuard.x, alertedGuard.y - 26, "?!", "#ffd16b", 10);
      guardSpeak(alertedGuard, "ac_suspicious", "suspicious", false);
    }
  }

  function updateGuard(guard, dt, sneaking) {
    const player = state.player;
    guard.moving = false;
    guard.sleep = Math.max(0, guard.sleep - dt);
    guard.stun = Math.max(0, guard.stun - dt);
    guard.turnDelay -= dt;
    if (guard.sleep > 0 || guard.stun > 0) return;

    const dist = distance(guard, player);
    const lineClear = dist < 100 && lineOfSight(guard, player);
    const heading = Math.atan2(player.y - guard.y, player.x - guard.x);
    const cone = coneShape(guard);
    const visibleBox = player.box && player.box.mobile && player.moving;
    const visiblePlayer = !player.box || visibleBox || state.exposed;
    const seeing = visiblePlayer && lineClear && dist < cone.range &&
      (dist < 15 || Math.abs(angleDifference(heading, guard.facing)) < cone.angle);

    if (seeing) {
      const rate = state.exposed ? 3 : visibleBox ? .35 : dist < 25 ? 2.7 : sneaking ? .82 : 1.35;
      guard.suspicion = Math.min(1, guard.suspicion + dt * rate);
      if (guard.suspicion >= 0.28) guard._hadCloseCall = true;
    } else {
      if (guard._hadCloseCall && guard.suspicion > 0 && guard.suspicion - dt * .47 <= 0 && guard.mode !== "chase") {
        guard._hadCloseCall = false;
        if (state.tech) state.tech.closeCalls = (state.tech.closeCalls || 0) + 1;
      }
      // Track box stealth evade when hidden in a box inside guard vision cone
      if (player.box && !visibleBox && !state.exposed && lineClear && dist < cone.range &&
          Math.abs(angleDifference(heading, guard.facing)) < cone.angle) {
        if (!guard._boxEvadeCd || state.elapsed - guard._boxEvadeCd > 3.5) {
          guard._boxEvadeCd = state.elapsed;
          if (state.tech) state.tech.boxEvades = (state.tech.boxEvades || 0) + 1;
        }
      }
      guard.suspicion = Math.max(0, guard.suspicion - dt * .47);
    }

    if (guard.mode !== "chase" && guard.suspicion >= 1) {
      guard.mode = "chase";
      state.alerts++;
      playSound("alarm");
      spawnRing(guard.x, guard.y - 8, 34, "#ff5e7e", .45, 2.4);
      spawnBurst(guard.x, guard.y - 16, 10, ["#ff5e7e", "#ffd16b", "#ffffff"], 46, 2.4, 10, "star");
      addHitPopup(guard.x, guard.y - 28, "発見!!", "#ff7895", 10.5);
      showCutin("ALERT!!", "見つかった！逃げろ!!", "#ff5e7e", guardPortrait(guard));
      guardSpeak(guard, "ac_alert", "smug", true);
      setTimeout(() => {
        if (state && !state.outcome && state.guards.some(g => g.mode === "chase")) {
          heroSpeak("pinch", "pinch", false);
        }
      }, 1700);
    }

    if (guard.mode === "chase") {
      if (seeing || (lineClear && dist < 26 && !player.box)) {
        guard.target = { x: player.x, y: player.y };
        guard.lost = 1.8;
      } else guard.lost -= dt;
      if (dist < 10 && lineClear && (!player.box || visibleBox || state.exposed)) {
        finish(false);
        return;
      }
      if (guard.lost > 0 && guard.target) {
        walkTo(guard, guard.target, guard.speed + 25, dt);
      } else {
        guard.mode = "patrol";
        guard.suspicion = .35;
        addHitPopup(state.player.x, state.player.y - 26, "振り切った！", "#86d6b2", 9.5);
        spawnRing(state.player.x, state.player.y, 26, "#86d6b2", .4, 1.8);
        guardSpeak(guard, "ac_lost", "panic", false);
        setTimeout(() => { if (state && !state.outcome) heroSpeak("ac_escape", "escape", false); }, 1500);
      }
      return;
    }

    if (seeing && guard.suspicion > .46 && !visibleBox) {
      guard.facing = heading;
      return;
    }

    if (!sneaking && !player.box && player.moving && lineClear && dist < 26 && guard.mode === "patrol" && !seeing) {
      guard.mode = "investigate";
      guard.target = { x: player.x, y: player.y };
      guard.lost = 1.6;
      guard.pause = 0;
    }

    if (guard.mode === "investigate") {
      guard.lost -= dt;
      if (guard.lost > 0) {
        if (distance(guard, guard.target) > 3) walkTo(guard, guard.target, guard.speed + 4, dt);
        return;
      }
      guard.mode = "patrol";
    }

    if (guard.pause > 0) {
      guard.pause -= dt;
      return;
    }
    const [x, y] = guard.points[guard.waypoint];
    const target = { x, y };
    if (distance(guard, target) < 2) {
      guard.waypoint = (guard.waypoint + 1) % guard.points.length;
      guard.pause = .28;
      return;
    }
    walkTo(guard, target, guard.speed, dt);
  }

  function pressed(...codes) {
    return codes.some(code => heldKeys.has(code));
  }

  function zones() {
    return state.level.zones.map(([x,y], i) => {
      const t = state.elapsed + i * 1.3;
      const period = state.index === 1 ? 4 : 0;
      const phaseMod = period ? ((t % period) + period) % period : 0;
      const activeCutoff = period * (.45 + state.round * .05);
      const active = !period || phaseMod < activeCutoff;
      const warning = Boolean(period && !active && (period - phaseMod) <= 0.65);
      if (state.index === 2) x += Math.sin(t * 1.45) * 24;
      return {x,y,active,warning};
    });
  }

  function updateZones(dt, sneak) {
    const {player,index} = state;
    const inside = zones().some(z => z.active && distance(z, player) < 18);
    state.exposed = inside && index > 0;
    state.noiseDelay = Math.max(0,state.noiseDelay-dt);
    const loud = index === 0 && inside && player.moving && !sneak && !player.silent && !player.box;
    if (!state.noiseDelay && (state.exposed || loud)) {
      investigateAt(player, index === 1 ? 240 : 148, state.exposed ? "visual" : "sound");
      state.noiseDelay = 1.3;
      playSound("alarm");
      toast(state.exposed ? "光に反応！" : "音が響いた！");
    }
  }

  function drawZones() {
    const color = ROOMS[state.index].color;
    for (const zone of zones()) {
      const {x,y,active,warning} = zone;
      const blink = warning && Math.floor(state.elapsed * 10) % 2 === 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x,y,18,0,Math.PI*2);
      ctx.fillStyle = warning ? (blink ? "#ffd16b55" : "#ffd16b22") : (color + (active ? "58" : "10"));
      ctx.fill();
      ctx.lineWidth = active || warning ? 1.2 : .6;
      ctx.strokeStyle = warning ? "#ffd16b" : (active ? color : "#ffffff99");
      if (!active && !warning) ctx.setLineDash([2,3]);
      ctx.stroke();
      ctx.clip();
      if (active) {
        for (let i=-32;i<32;i+=6) {
          Art.polygon(ctx,[[x+i,y-18],[x+i+2,y-18],[x+i+20,y+18],[x+i+18,y+18]],color+"45");
        }
      }
      ctx.restore();
      if (state.index === 1) {
        // Small crosswalk signal indicator above the zone
        Art.rect(ctx, x - 3, y - 22, 6, 4, "#1a1524");
        Art.rect(ctx, x - 2, y - 21, 4, 2, active ? "#ff5e7e" : (warning ? "#ffd16b" : "#7ee8b0"));
      }
    }
    for (const {x,y} of state.panels) {
      Art.rect(ctx,x-8,y-10,16,17,"#182d36");
      Art.rect(ctx,x-7,y-9,14,15,"#7dffb6");
      Art.polygon(ctx,[[x,y-8],[x-4,y],[x,y],[x-1,y+5],[x+5,y-3],[x+1,y-3],[x+3,y-8]],"#204653");
    }
  }

  function advanceGait(actor, traveled, stepLength) {
    const previous = actor.gait || 0;
    const next = previous + traveled / stepLength;
    actor.gait = next % 2;
    return Math.floor(next) !== Math.floor(previous);
  }

  function leaveHarborTrack(actor) {
    if (state.level.theme !== "port") return;
    const foot = actor.gait < 1 ? 1 : -1;
    if (state.tracks.length === 48) state.tracks.shift();
    state.tracks.push({
      x: actor.x - Math.sin(actor.facing) * foot * 2.3,
      y: actor.y + Math.cos(actor.facing) * foot * 2.3,
      angle: actor.facing,
      expires: state.elapsed + 5.5,
    });
  }

  function drawHarborTracks() {
    for (const track of state.tracks) {
      const remaining = track.expires - state.elapsed;
      if (remaining <= 0) continue;
      ctx.save();
      ctx.translate(track.x, track.y);
      ctx.rotate(track.angle);
      ctx.globalAlpha *= Math.min(1, remaining / 3);
      ctx.fillStyle = "#24334d9e";
      ctx.fillRect(-2.2, -.75, 4.4, 1.5);
      ctx.fillStyle = "#bed6e64e";
      ctx.fillRect(-1.7, .75, 2.6, .5);
      ctx.restore();
    }
  }

  function update(dt) {

    const player = state.player;
    while (state.tracks.length && state.tracks[0].expires <= state.elapsed) state.tracks.shift();
    state.slow = Math.max(0, state.slow - dt);
    state.dash = Math.max(0, state.dash - dt);
    player.silent = Math.max(0, player.silent - dt);
    player.cooldown = Math.max(0, player.cooldown - dt);
    const sneak = pressed("ShiftLeft", "ShiftRight") || touchSneak;
    const analog = stick.x !== 0 || stick.y !== 0;
    const x = analog ? stick.x : Number(pressed("ArrowRight", "KeyD")) - Number(pressed("ArrowLeft", "KeyA"));
    const y = analog ? stick.y : Number(pressed("ArrowDown", "KeyS")) - Number(pressed("ArrowUp", "KeyW"));
    player.moving = false;
    if ((x || y) && (!player.box || player.box.mobile)) {
      player.facing = Math.atan2(y, x);
      const speed = player.box ? 40 : sneak ? 38 : state.dash ? 116 : 73;
      const scale = speed * dt / (analog ? 1 : Math.hypot(x, y));
      const traveled = advance(player, x * scale, y * scale, 5);
      player.moving = traveled > .06;
      if (!player.box) {
        const stride = sneak ? 11 : 19;
        if (advanceGait(player, traveled, stride)) {
          leaveHarborTrack(player);
          if (!player.silent) {
            playFootstep(player, sneak ? .027 : .09);
            if (!sneak && state.level.theme !== "port") {
              spawnBurst(player.x, player.y + 4, 2, ["#e2d4c088", "#ffffff66"], 14, 1.4, -4, "puff");
            }
          }
        }
      }
      if (player.moving && (state.dash > 0 || player.silent > 0) && !player.box) {
        afterimageClock -= dt;
        if (afterimageClock <= 0) {
          afterimageClock = state.dash > 0 ? .045 : .09;
          afterimages.push({
            x: player.x, y: player.y, facing: player.facing, hero: player.hero,
            color: state.dash > 0 ? "#ffd16b" : "#86d6b2",
            life: .28, maxLife: .28,
          });
          if (state.dash > 0) {
            spawnBurst(player.x, player.y + 2, 2, ["#ffd16b", "#fff4b8", "#7ad7f0"], 24, 1.8, -6, "star");
          }
        }
      }
      if (player.box) {
        player.box.x = player.x;
        player.box.y = player.y;
      }
    }
    updateZones(dt, sneak);
    zzzClock -= dt;
    if (zzzClock <= 0) {
      zzzClock = .55;
      for (const g of state.guards) {
        if (g.sleep > 0) {
          addHitPopup(g.x + (Math.random() - .5) * 8, g.y - 24, "Zzz", "#d7c7ff", 8);
        }
      }
    }
    for (const effect of state.effects) {
      effect.age += dt;
      if (effect.type === "chalk" && effect.age >= .24 && !effect.hit) {
        effect.hit = true;
        spawnRing(effect.x, effect.y, 44, "#ffe8ad", .55, 1.6);
        spawnRing(effect.x, effect.y, 26, "#ffffff", .35, 1.4);
        spawnBurst(effect.x, effect.y, 8, ["#fff5d1", "#ffd16b", "#ffffff"], 34, 2.0, 26, "star");
        investigateAt(effect, 112);
      }
    }
    state.effects = state.effects.filter(effect => effect.age < effect.duration);
    for (const guard of state.guards) {
      const xBefore = guard.x;
      const yBefore = guard.y;
      updateGuard(guard, state.slow ? dt * .35 : dt, sneak || player.silent > 0);
      if (state.outcome) break;
      const traveled = Math.hypot(guard.x - xBefore, guard.y - yBefore);
      if (traveled > 0 && advanceGait(guard, traveled, 13)) {
        leaveHarborTrack(guard);
        const range = distance(player, guard);
        if (range < 100) {
          const transmission = soundTransmission(guard, player);
          playFootstep(guard, .085 * (1 - range / 100) * transmission ** 2, transmission);
        }
      }
    }
    refreshStatus();
  }

  function interaction() {
    const { player, boxes, key, exit, supplies } = state;
    if (player.box) return { type: "unhide", target: player.box, label: "箱から出る" };
    // The locked exit is still interactive, so the player can learn what it needs.
    const candidates = [
      ...state.panels.map(target => ({ type:"panel", target, label:"電源を入れる", range:17 })),
      ...boxes.map(target => ({ type: "hide", label: target.mobile ? "箱をかぶる" : "隠れる", target, range: 21 })),
      ...supplies.filter(target => !target.picked).map(target => ({ type: "supply", label: "拾う", target, range: 15 })),
      { type: "exit", label: key.picked && !state.panels.length ? "出口を開ける" : "出口を調べる", target: exit, range: 19 },
    ];
    if (!key.picked) candidates.push({ type: "key", label: "鍵を拾う", target: key, range: 16 });
    const priorityDistance = candidate => distance(player, candidate.target) + (candidate.type === "hide" ? 8 : 0);
    return candidates
      .filter(candidate => distance(player, candidate.target) <= candidate.range && lineOfSight(player, candidate.target))
      .sort((a, b) => priorityDistance(a) - priorityDistance(b))[0];
  }

  function interact() {
    const action = interaction();
    if (!action) {
      toast("箱・鍵・出口のそばで調べられます");
      return;
    }
    const { player } = state;
    const target = action.target;
    switch (action.type) {
      case "hide": {
        player.box = target;
        player.x = target.x;
        player.y = target.y;
        player.moving = false;
        playSound("box");
        spawnRing(target.x, target.y, 24, "#c0adf3", .34, 1.8);
        spawnBurst(target.x, target.y, 9, ["#f4dfba", "#c0adf3", "#ffffff"], 36, 2.4, 16, "puff");
        addHitPopup(target.x, target.y - 18, target.mobile ? "箱イン！(移動OK)" : "隠れた！", "#d8c7ff", 8.5);
        heroSpeak("ac_hide", "stealth", false);
        toast(target.mobile ? "箱をかぶったまま移動できます" : "段ボールに隠れました");
        break;
      }
      case "unhide":
        player.box = null;
        playSound("box");
        spawnRing(player.x, player.y, 20, "#ffd16b", .28, 1.5);
        spawnBurst(player.x, player.y, 7, ["#ffd16b", "#fff3cc", "#ffffff"], 40, 2.0, 20, "star");
        heroSpeak("ac_unhide", "hyped", false);
        break;
      case "panel":
        state.panels.splice(state.panels.indexOf(target),1);
        refreshGoals();
        playSound("pick");
        triggerFX(2.8, .24, "#67e0a3");
        spawnBeam(target.x, target.y, 22, "#67e0a3", .55);
        spawnRing(target.x, target.y, 44, "#67e0a3", .5, 2.2);
        spawnBurst(target.x, target.y - 4, 14, ["#67e0a3", "#b8ffdb", "#ffd16b", "#ffffff"], 54, 2.8, 22, "star");
        addHitPopup(target.x, target.y - 22, "⚡ POWER ON!", "#8ef5c4", 10);
        showCutin("CIRCUIT UNLOCKED", state.panels.length ? `配電盤解除！（残り${state.panels.length}）` : "全電源オン！出口開放！", "#67e0a3");
        heroSpeak("ac_panel", "panel", true);
        toast(state.panels.length ? "残りの配電盤を探そう" : "電源が入りました");
        break;
      case "key":
        target.picked = true;
        playSound("pick");
        refreshGoals();
        triggerFX(3.2, .28, "#ffd16b");
        spawnBeam(target.x, target.y, 24, "#ffd16b", .65);
        spawnRing(target.x, target.y, 50, "#ffd16b", .55, 2.4);
        spawnRing(target.x, target.y, 30, "#ffffff", .38, 1.8);
        spawnBurst(target.x, target.y - 4, 18, ["#ffd16b", "#fff5b8", "#ff9b85", "#ffffff"], 62, 3.0, 20, "star");
        addHitPopup(target.x, target.y - 22, "🔑 KEY GET!!", "#ffe88a", 10.5);
        showCutin("OBJECTIVE", "カギを入手した!!", "#ffd16b");
        heroSpeak("ac_key", "key", true);
        toast(state.panels.length ? "鍵を入手。緑の配電盤を調べよう" : "鍵を入手。出口を開けよう！");
        break;
      case "exit":
        if (state.panels.length) toast("緑の配電盤をすべて調べよう");
        else if (state.key.picked) finish(true);
        else toast("鍵がかかっています");
        break;
      case "supply":
        target.picked = true;
        state.inventory[target.item]++;
        refreshInventory();
        playSound("pick");
        spawnRing(target.x, target.y, 26, "#7ad7f0", .38, 1.8);
        spawnBurst(target.x, target.y - 2, 10, ["#7ad7f0", "#ffd16b", "#ffffff"], 44, 2.2, 22, "star");
        addHitPopup(target.x, target.y - 18, `+${ITEMS[target.item].name}`, "#9ee8ff", 8.5);
        toast(ITEMS[target.item].name + "を拾いました");
        break;
    }
  }

  function forwardPoint(origin, length, margin = .7) {
    const dx = Math.cos(origin.facing);
    const dy = Math.sin(origin.facing);
    const edgeX = dx ? ((dx > 0 ? BOUNDS.x + BOUNDS.w : BOUNDS.x) - origin.x) / dx : Infinity;
    const edgeY = dy ? ((dy > 0 ? BOUNDS.y + BOUNDS.h : BOUNDS.y) - origin.y) / dy : Infinity;
    const reach = Math.max(0, rayLimit(origin, dx, dy, Math.min(length, edgeX, edgeY)) - margin);
    return { x: origin.x + dx * reach, y: origin.y + dy * reach };
  }

  function disableGuard(guard, duration, sleep) {
    guard[sleep ? "sleep" : "stun"] = duration;
    guard.moving = false;
    guard.suspicion = 0;
    guard.mode = "patrol";
    guard.lost = 0;
  }

  function useItem(index) {
    const player = state.player;
    if (player.box) {
      toast("箱から出るともちものを使えます");
      return;
    }
    if ((index === 2 && player.silent) || (index === 3 && state.slow) || (index === 4 && state.dash)) {
      toast("効果が続いています");
      return;
    }
    if (!state.inventory[index]) {
      toast(ITEMS[index].name + "は使い切りました");
      return;
    }
    state.inventory[index]--;
    if (state.tech) {
      state.tech.itemsUsed = (state.tech.itemsUsed || 0) + 1;
      if (index === 0) state.tech.chalkThrows = (state.tech.chalkThrows || 0) + 1;
    }
    refreshInventory();
    if (index === 0) {
      const destination = forwardPoint(player, 70, 5);
      state.effects.push({ ...destination, type: "chalk", age: 0, duration: 1.25, fromX: player.x, fromY: player.y });
      playSound("throw");
      spawnBurst(player.x, player.y - 4, 5, ["#fff5d1", "#ffd16b"], 28, 1.8, 18, "star");
      heroSpeak("ac_chalk", "item", false);
      toast("チョークを投げた！　残り" + state.inventory[0] + "個");
    } else if (index === 1) {
      const center = forwardPoint(player, 21);
      state.effects.push({ ...center, type: "mist", age: 0, duration: 2.3 });
      const affected = state.guards.filter(guard => distance(guard, center) <= 32 && lineOfSight(center, guard));
      const newlySlept = affected.filter(guard => guard.sleep <= 0 && guard.stun <= 0).length;
      affected.forEach(guard => {
        disableGuard(guard, 6.5, true);
        spawnRing(guard.x, guard.y, 26, "#c0adf3", .45, 2);
        addHitPopup(guard.x, guard.y - 24, "💤 SLEEP!", "#d9c4ff", 9.5);
      });
      playSound("mist");
      triggerFX(2.4, .22, "#c0adf3");
      spawnRing(center.x, center.y, 44, "#c0adf3", .55, 2.2);
      spawnBurst(center.x, center.y, 16, ["#d8c7ff", "#a98ee8", "#ffffff"], 46, 3.6, -10, "puff");
      if (affected.length) {
        if (state.tech && newlySlept) state.tech.sleepHits = (state.tech.sleepHits || 0) + newlySlept;
        showCutin("SLEEP MIST!!", `${affected.length}人を眠らせた!!`, "#c0adf3");
        heroSpeak("ac_mist", "item", true);
        const runState = state;
        setTimeout(() => { if (state === runState && !state.outcome) guardSpeak(affected[0], "ac_sleep", "sleep", false); }, 1500);
      } else {
        heroSpeak("ac_mist", "item", false);
      }
      toast(affected.length ? "巡回が眠りました" : "ねむりミストを使いました");
    } else if (index === 3) {
      state.slow = 6;
      playSound("pick");
      triggerFX(2.2, .25, "#7ad7f0");
      spawnRing(player.x, player.y, 140, "#7ad7f0", .65, 2.5);
      spawnBurst(player.x, player.y, 14, ["#7ad7f0", "#d4f7ff", "#ffffff"], 52, 2.4, 0, "star");
      showCutin("STOPWATCH", "TIME SLOW!! 巡回スロー", "#7ad7f0");
      heroSpeak("ac_dash", "item", true);
      toast("6秒間、巡回がスローに！");
    } else if (index === 4) {
      state.dash = 6;
      playSound("shoe");
      triggerFX(2.2, .2, "#ffd16b");
      spawnRing(player.x, player.y, 42, "#ffd16b", .42, 2.4);
      spawnBurst(player.x, player.y, 14, ["#ffd16b", "#fff3b0", "#ff9b85"], 62, 2.6, 12, "star");
      showCutin("GYM SHOES", "SUPER DASH!!", "#ffd16b");
      heroSpeak("ac_dash", "hyped", true);
      toast("6秒間、ダッシュ！");
    } else if (index === 5) {
      for (const guard of state.guards) {
        guard.suspicion = 0;
        guard.mode = "patrol";
        guard.pause = 1;
      }
      state.effects.push({ x:player.x, y:player.y, type:"mist", age:0, duration:1.25 });
      playSound("mist");
      triggerFX(3.2, .28, "#e8f6ff");
      spawnRing(player.x, player.y, 68, "#ffffff", .55, 2.8);
      spawnRing(player.x, player.y, 42, "#86d6b2", .4, 2.0);
      spawnBurst(player.x, player.y, 22, ["#ffffff", "#dce8f5", "#c0d8ec"], 66, 4.4, -12, "puff");
      addHitPopup(player.x, player.y - 22, "💨 SMOKE CLEAR!", "#ffffff", 10);
      showCutin("CHALK SMOKE", "煙幕で追跡解除!!", "#86d6b2");
      heroSpeak("ac_eraser", "escape", true);
      toast("黒板消しの粉で追跡を振り切った！");
    } else {
      player.silent = 9;
      state.effects.push({ x: player.x, y: player.y, type: "shoe", age: 0, duration: .6 });
      playSound("shoe");
      spawnRing(player.x, player.y, 34, "#86d6b2", .45, 2.0);
      spawnBurst(player.x, player.y, 10, ["#86d6b2", "#d0ffe8", "#ffffff"], 40, 2.2, -6, "star");
      addHitPopup(player.x, player.y - 20, "🔇 SILENT STEP", "#9ef5cb", 9);
      heroSpeak("ac_dash", "stealth", false);
      toast("9秒間、足音を立てずに移動できます");
    }
  }

  function attack(kick) {
    const player = state.player;
    if (player.box || player.cooldown > 0) return false;
    player.cooldown = kick ? .9 : .48;
    const range = kick ? 27 : 19;
    const target = forwardPoint(player, range - 4);
    state.effects.push({ ...target, type: "hit", age: 0, duration: .26, kick });
    const guard = state.guards
      .filter(candidate => distance(candidate, player) < range && lineOfSight(player, candidate) &&
        Math.abs(angleDifference(Math.atan2(candidate.y - player.y, candidate.x - player.x), player.facing)) < .9)
      .sort((a, b) => distance(a, player) - distance(b, player))[0];
    if (kick) investigateAt(target, 65);
    if (guard) {
      if (state.tech && guard.sleep <= 0 && guard.stun <= 0) state.tech.meleeHits = (state.tech.meleeHits || 0) + 1;
      disableGuard(guard, kick ? 2.8 : 1.8, false);
      if (kick) advance(guard, Math.cos(player.facing) * 6, Math.sin(player.facing) * 6, 4);
      hitstopTimer = kick ? .05 : .025;
      triggerFX(kick ? 5.2 : 2.8, kick ? .28 : .16, kick ? "#ff9b54" : "#ffe88a");
      spawnRing(guard.x, guard.y - 4, kick ? 40 : 24, kick ? "#ff9b54" : "#ffe88a", .38, kick ? 2.8 : 2.0);
      spawnBurst(guard.x, guard.y - 6, kick ? 16 : 9, ["#ffe88a", "#ff9b54", "#ff5e7e", "#ffffff"], kick ? 68 : 44, kick ? 3.0 : 2.2, 24, "star");
      addHitPopup(guard.x, guard.y - 22, kick ? "💥 KICK SMASH!!" : "⚡ BAM!!", kick ? "#ffbe55" : "#ffe88a", kick ? 11 : 9.5);
      playSound("hit");
      if (kick) showCutin("COUNTER ATTACK", "KICK SMASH!!", "#ff9b54");
      heroSpeak("ac_kick", "hyped", kick);
      const runState = state;
      setTimeout(() => { if (state === runState && !state.outcome) guardSpeak(guard, "ac_stun", "stun", false); }, 1400);
    } else {
      playSound("tap");
      spawnBurst(target.x, target.y - 4, 4, ["#ffffff88", "#ffe88a88"], 22, 1.5, 10, "star");
    }
    return true;
  }

  function dispatch(action) {
    if (gameScreen.hidden || overlay.open || editingControls || state.outcome) return;
    state.started = true;
    if (action === "interact") interact();
    else if (action === "punch" || action === "kick") attack(action === "kick");
    else useItem(action);
    refreshStatus();
    saveCheckpoint();
  }

  function vision(guard) {
    if (guard.sleep > 0 || guard.stun > 0) return;
    const { range, angle } = coneShape(guard);
    const origin = { x: guard.x, y: guard.y };
    const points = [[origin.x, origin.y]];
    const hot = guard.mode === "chase";
    const warn = guard.suspicion > .35;
    for (let i = 0; i <= 24; i++) {
      const facing = guard.facing - angle + i / 24 * angle * 2;
      const point = forwardPoint({ ...origin, facing }, range);
      points.push([point.x, point.y]);
    }
    const grad = ctx.createRadialGradient(origin.x, origin.y, 4, origin.x, origin.y, range);
    if (hot) {
      grad.addColorStop(0, "rgba(255, 92, 118, 0.50)");
      grad.addColorStop(1, "rgba(255, 92, 118, 0.14)");
    } else if (warn) {
      grad.addColorStop(0, "rgba(255, 152, 92, 0.44)");
      grad.addColorStop(1, "rgba(255, 152, 92, 0.12)");
    } else {
      grad.addColorStop(0, state.level.theme === "port" ? "rgba(255, 224, 150, 0.42)" : "rgba(255, 184, 120, 0.38)");
      grad.addColorStop(1, "rgba(255, 174, 120, 0.08)");
    }
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = hot ? "#ff92a6cc" : (warn ? "#ffc09cba" : "#f8c29784");
    ctx.setLineDash([2, 2]);
    ctx.lineWidth = .65;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawEffect(effect) {
    const { x, y, age, duration } = effect;
    const ratio = age / duration;
    ctx.save();
    ctx.globalAlpha = 1 - ratio;
    if (effect.type === "chalk") {
      if (effect.hit) {
        Art.ellipse(ctx, x, y, 6 + ratio * 23, 3 + ratio * 10, "#fff0c165");
        Art.sparkle(ctx, x, y, "#ffe8ad", 3);
      } else {
        const t = Math.min(1, age / .24);
        Art.rect(ctx, effect.fromX + (x - effect.fromX) * t, effect.fromY + (y - effect.fromY) * t - Math.sin(t * Math.PI) * 10, 4, 2, "#fff5d1");
      }
    } else if (effect.type === "mist") {
      for (let i = 0; i < 7; i++) {
        const direction = i * Math.PI * 2 / 7;
        const scatter = 8 + ratio * 18;
        Art.ellipse(ctx, x + Math.cos(direction) * scatter, y + Math.sin(direction) * scatter, 7 + ratio * 9, 5 + ratio * 7, i % 2 ? "#c7b7f66f" : "#ab8fe398");
      }
      Art.sparkle(ctx, x + 5, y - 6, "#f0dfff", 3);
      Art.sparkle(ctx, x - 10, y + 4, "#f0dfff", 2);
    } else if (effect.type === "shoe") {
      Art.ellipse(ctx, x, y, 6 + ratio * 13, 3 + ratio * 6, "#a8f6cc81");
    } else {
      Art.sparkle(ctx, x, y - 7, "#ffe1a4", effect.kick ? 7 : 5);
      Art.sparkle(ctx, x - 5, y - 1, "#ffb98e", 2);
    }
    ctx.restore();
  }

  function draw() {
    ctx.save();
    if (screenShake > 0.1) {
      ctx.translate((Math.random() - .5) * screenShake, (Math.random() - .5) * screenShake);
    }
    ctx.drawImage(state.mapArt, 0, 0, MAP_WIDTH, MAP_HEIGHT);
    const phase = reducedMotion ? 0 : decorationTime;
    if (state.level.theme === "port") Art.harborWater(ctx, phase);
    if (state.tracks.length) drawHarborTracks();
    const { player, key, exit } = state;
    if (state.level.theme === "classroom") {
      const corridor = state.level.corridor;
      for (const box of state.boxes) Art.classroomActorShadow(ctx, box, corridor, 12);
      for (const guard of state.guards) Art.classroomActorShadow(ctx, guard, corridor, 23);
      if (!player.box) Art.classroomActorShadow(ctx, player, corridor, 23);
    }
    drawZones();
    state.guards.forEach(vision);
    Art.exit(ctx, exit.x, exit.y, key.picked && !state.panels.length, phase);
    if (key.picked && !state.panels.length) {
      // Glowing golden beacon rays on unlocked exit!
      const pulse = 16 + Math.sin(phase * 6) * 4;
      ctx.save();
      ctx.strokeStyle = "#ffd16baa";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(exit.x, exit.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    state.supplies.filter(supply => !supply.picked).forEach(supply => Art.loot(ctx, supply, phase));
    if (!key.picked) Art.loot(ctx, key, phase);
    Art.playerRing(ctx, player);
    for (const ai of afterimages) {
      ctx.save();
      ctx.globalAlpha = (ai.life / ai.maxLife) * .45;
      ctx.fillStyle = ai.color;
      ctx.beginPath();
      ctx.ellipse(ai.x, ai.y - 8, 7, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const scenes = [
      ...state.boxes.map(box => ({
        y: box.y,
        draw: () => Art.box(ctx, box.x, box.y, box.variant, player.box === box, box.mobile),
      })),
      ...state.guards.map(guard => ({
        y: guard.y,
        draw: () => Art.person(ctx, guard, phase, false),
      })),
    ];
    if (!player.box) scenes.push({ y: player.y, draw: () => Art.person(ctx, player, phase, true) });
    scenes.sort((a, b) => a.y - b.y).forEach(scene => scene.draw());
    state.effects.forEach(drawEffect);

    // Render vertical light beams, shockwave rings, and rich particles
    for (const b of beams) {
      const a = 1 - b.age / b.duration;
      ctx.save();
      ctx.globalAlpha = a * .55;
      ctx.fillStyle = b.color;
      const w = b.width * a;
      ctx.fillRect(b.x - w / 2, 0, w, b.y + 8);
      ctx.restore();
    }
    for (const r of rings) {
      const t = r.age / r.duration;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1.1 - t * .5);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 4 + r.maxR * t, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.kind === "puff") {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.35 - a * .4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        Art.sparkle(ctx, pt.x, pt.y, pt.color, pt.size * (.5 + a * .6));
      }
      ctx.restore();
    }

    // Orbiting stun stars & time-slow clock rings on guards
    for (const guard of state.guards) {
      if (guard.stun > 0) {
        for (let s = 0; s < 3; s++) {
          const ang = phase * 7 + (s * Math.PI * 2) / 3;
          Art.sparkle(ctx, guard.x + Math.cos(ang) * 9, guard.y - 26 + Math.sin(ang) * 3.5, "#ffe47a", 2.4);
        }
      }
      if (state.slow > 0 && guard.sleep <= 0 && guard.stun <= 0) {
        ctx.save();
        ctx.strokeStyle = "#7ad7f0aa";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(guard.x, guard.y - 4, 12 + Math.sin(phase * 6) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (guard.sleep > 0 || guard.stun > 0 || guard.suspicion <= .2) continue;
      const hot = guard.mode === "chase";
      const popScale = hot ? 1 + Math.sin(phase * 16) * .12 : 1;
      ctx.save();
      ctx.translate(guard.x, guard.y - 30);
      ctx.scale(popScale, popScale);
      Art.rect(ctx, -4.5, -4.5, 9, 9.5, hot ? "#d63056" : "#b87c32");
      Art.rect(ctx, -3.5, -3.5, 7, 7.5, hot ? "#ff5e7e" : "#ffd16b");
      ctx.fillStyle = "#1c1226";
      ctx.font = "bold 8px monospace";
      ctx.textAlign = "center";
      ctx.fillText(hot ? "!" : "?", 0, 3);
      ctx.restore();
    }

    const pinY = player.y - (player.box ? 16 : 30);
    playerPin.style.setProperty("--pin-x", player.x / MAP_WIDTH * 100 + "%");
    playerPin.style.setProperty("--pin-y", pinY / MAP_HEIGHT * 100 + "%");
    playerPin.dataset.hidden = String(Boolean(player.box));
    const nearby = interaction();
    if (nearby?.target && !overlay.open) {
      const pulseR = 11 + Math.sin(phase * 7) * 1.6;
      ctx.save();
      ctx.strokeStyle = "#ffd16bcc";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(nearby.target.x, nearby.target.y - 2, pulseR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (touchLayout.matches) {
      const actionText = nearby?.label ?? "調べる / 隠れる";
      if (touchInteract.textContent !== actionText) touchInteract.textContent = actionText;
    } else if (nearby && !overlay.open) {
      Art.prompt(ctx, player.x, player.y + 23, nearby.label);
    }
    if (state.player.silent > 0 && !player.box) Art.sparkle(ctx, player.x + 8, player.y - 4, "#bcf1cc", 2);
    for (const p of hitPopups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.font = `bold ${p.size || 9}px sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#181024";
      ctx.fillText(p.text, p.x + .9, p.y + .9);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.restore();
    }
    if (state.slow > 0) {
      ctx.fillStyle = "rgba(100, 210, 245, 0.11)";
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    }
    if (state.guards.some(g => g.mode === "chase")) {
      const pulse = .22 + Math.sin(phase * 10) * .1;
      const vg = ctx.createRadialGradient(MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_HEIGHT * .28, MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH * .58);
      vg.addColorStop(0, "rgba(255, 50, 90, 0)");
      vg.addColorStop(1, `rgba(255, 45, 85, ${pulse})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    }
    if (screenFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(.28, screenFlash * .9);
      ctx.fillStyle = screenFlashColor;
      ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      ctx.restore();
    }
    ctx.restore();
  }

  function frame(now) {
    const elapsed = (now - (previousFrame || now)) / 1000;
    const dt = Math.min(.035, elapsed);
    previousFrame = now;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 16);
    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - dt * 1.4);
    if (cutinUntil && now >= cutinUntil) {
      cutinUntil = 0;
      $("#ac-cutin").hidden = true;
    }
    for (let i = hitPopups.length - 1; i >= 0; i--) {
      hitPopups[i].life -= dt;
      hitPopups[i].y -= 20 * dt;
      if (hitPopups[i].life <= 0) hitPopups.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].age += dt;
      if (rings[i].age >= rings[i].duration) rings.splice(i, 1);
    }
    for (let i = beams.length - 1; i >= 0; i--) {
      beams[i].age += dt;
      if (beams[i].age >= beams[i].duration) beams.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
    if (!gameScreen.hidden) {
      if (!overlay.open && !editingControls) {
        decorationTime += dt;
        if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - dt);
        } else if (state.started && !state.outcome) {
          state.elapsed += dt;
          update(dt);
          updateDynamicMusic();
          if (now >= nextSaveAt) {
            nextSaveAt = now + 10000;
            saveCheckpoint();
          }
        }
      }
      const toastEl = $("#toast");
      if (toastUntil < now && !toastEl.hidden) toastEl.hidden = true;
      if (!overlay.open) draw();
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("keydown", (event) => {
    if (gameScreen.hidden || adPending || event.metaKey || event.ctrlKey || event.altKey) return;
    const code = event.code;
    if (code === "Escape" && !overlay.open) {
      event.preventDefault();
      pause();
      return;
    }
    if (overlay.open) return;
    if (code === "Space" && event.target instanceof HTMLButtonElement) return;
    if (MOVE_KEYS.has(code)) {
      if (code !== "ShiftLeft" && code !== "ShiftRight") {
        event.preventDefault();
        state.started = true;
      }
      heldKeys.add(code);
      return;
    }
    const actions = { KeyE: "interact", Space: "punch", KeyF: "kick", Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
    if (!Object.hasOwn(actions, code)) return;
    event.preventDefault();
    if (!event.repeat) dispatch(actions[code]);
  });
  window.addEventListener("keyup", event => heldKeys.delete(event.code));
  window.addEventListener("blur", resetInput);
  const onViewportShift = () => {
    resetInput();
    fitMapToDisplay();
    applyControllerPositions();
    if (state && !gameScreen.hidden) draw();
  };
  window.addEventListener("resize", onViewportShift, { passive: true });
  window.addEventListener("orientationchange", onViewportShift, { passive: true });
  window.visualViewport?.addEventListener("resize", onViewportShift, { passive: true });

  /* ===== Draggable Overlay Controller Pods (Stick + Actions) ===== */
  const CTRL_POS_KEY = "afterclass-ctrl-pos-v1";
  const DEFAULT_CTRL_POS = {
    stick: { rx: 0.02, ry: 0.74 },
    actions: { rx: 0.98, ry: 0.74 },
  };
  const touchControlsEl = $("#touch-controls");
  const ctrlLayoutBtn = $("#ctrl-layout-btn");
  const ctrlEditBar = $("#ctrl-edit-bar");
  const ctrlPods = {
    stick: $("#ctrl-stick-pod"),
    actions: $("#ctrl-actions-pod"),
  };

  function loadCtrlPos() {
    const clampRatio = (v, fb) => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))
      ? Math.min(1, Math.max(0, Number(v))) : fb);
    try {
      const saved = JSON.parse(localStorage.getItem(CTRL_POS_KEY) || "null");
      if (saved && saved.stick && saved.actions) {
        return {
          stick: {
            rx: clampRatio(saved.stick.rx, DEFAULT_CTRL_POS.stick.rx),
            ry: clampRatio(saved.stick.ry, DEFAULT_CTRL_POS.stick.ry),
          },
          actions: {
            rx: clampRatio(saved.actions.rx, DEFAULT_CTRL_POS.actions.rx),
            ry: clampRatio(saved.actions.ry, DEFAULT_CTRL_POS.actions.ry),
          },
        };
      }
    } catch {}
    return structuredClone(DEFAULT_CTRL_POS);
  }

  let ctrlPos = loadCtrlPos();

  function saveCtrlPos() {
    try { localStorage.setItem(CTRL_POS_KEY, JSON.stringify(ctrlPos)); } catch {}
  }

  function isForcedLandscape() {
    return document.documentElement.dataset.forceLandscape === "true";
  }

  function getPodBounds(podEl) {
    const rawW = window.visualViewport?.width || window.innerWidth;
    const rawH = window.visualViewport?.height || window.innerHeight;
    const forced = isForcedLandscape();
    const vw = forced ? rawH : rawW;
    const vh = forced ? rawW : rawH;
    const rect = podEl.getBoundingClientRect();
    const w = (forced ? rect.height : rect.width) || 130;
    const h = (forced ? rect.width : rect.height) || 130;
    const minX = 6;
    const maxX = Math.max(minX, vw - w - 6);
    const minY = 34;
    const maxY = Math.max(minY, vh - h - 6);
    return { minX, maxX, minY, maxY };
  }

  function applyControllerPositions() {
    if (!touchControlsEl || gameScreen.hidden) return;
    for (const key of ["stick", "actions"]) {
      const el = ctrlPods[key];
      if (!el) continue;
      const { minX, maxX, minY, maxY } = getPodBounds(el);
      const x = minX + (maxX - minX) * ctrlPos[key].rx;
      const y = minY + (maxY - minY) * ctrlPos[key].ry;
      el.style.setProperty("--pod-x", Math.round(x) + "px");
      el.style.setProperty("--pod-y", Math.round(y) + "px");
    }
  }

  function setEditControls(flag) {
    editingControls = Boolean(flag);
    if (touchControlsEl) touchControlsEl.dataset.editing = String(editingControls);
    if (ctrlEditBar) ctrlEditBar.hidden = !editingControls;
    if (ctrlLayoutBtn) ctrlLayoutBtn.setAttribute("aria-pressed", String(editingControls));
    if (editingControls) {
      resetInput();
      applyControllerPositions();
    }
  }

  ctrlLayoutBtn?.addEventListener("click", () => setEditControls(!editingControls));
  $("#ctrl-done-btn")?.addEventListener("click", () => setEditControls(false));
  $("#ctrl-reset-btn")?.addEventListener("click", () => {
    ctrlPos = structuredClone(DEFAULT_CTRL_POS);
    saveCtrlPos();
    applyControllerPositions();
    toast("コントローラー位置をリセットしました");
  });

  function attachPodDrag(key, podEl) {
    if (!podEl) return;
    let dragId = null;
    let startX = 0, startY = 0, originX = 0, originY = 0;

    podEl.addEventListener("pointerdown", (ev) => {
      const onHandle = Boolean(ev.target.closest(".ctrl-handle"));
      if (!editingControls && !onHandle) return;
      if (dragId !== null || ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      resetInput();
      dragId = ev.pointerId;
      podEl.setPointerCapture(dragId);
      podEl.classList.add("dragging");
      const { minX, maxX, minY, maxY } = getPodBounds(podEl);
      originX = minX + (maxX - minX) * ctrlPos[key].rx;
      originY = minY + (maxY - minY) * ctrlPos[key].ry;
      startX = ev.clientX;
      startY = ev.clientY;
    });

    podEl.addEventListener("pointermove", (ev) => {
      if (ev.pointerId !== dragId) return;
      ev.preventDefault();
      const { minX, maxX, minY, maxY } = getPodBounds(podEl);
      const rawDx = ev.clientX - startX;
      const rawDy = ev.clientY - startY;
      const dLocalX = isForcedLandscape() ? rawDy : rawDx;
      const dLocalY = isForcedLandscape() ? -rawDx : rawDy;
      const nx = Math.min(maxX, Math.max(minX, originX + dLocalX));
      const ny = Math.min(maxY, Math.max(minY, originY + dLocalY));
      ctrlPos[key].rx = maxX > minX ? (nx - minX) / (maxX - minX) : 0;
      ctrlPos[key].ry = maxY > minY ? (ny - minY) / (maxY - minY) : 0;
      podEl.style.setProperty("--pod-x", Math.round(nx) + "px");
      podEl.style.setProperty("--pod-y", Math.round(ny) + "px");
    });

    const endDrag = (ev) => {
      if (ev.pointerId !== dragId) return;
      dragId = null;
      podEl.classList.remove("dragging");
      saveCtrlPos();
    };
    podEl.addEventListener("pointerup", endDrag);
    podEl.addEventListener("pointercancel", endDrag);
    podEl.addEventListener("lostpointercapture", endDrag);
  }

  attachPodDrag("stick", ctrlPods.stick);
  attachPodDrag("actions", ctrlPods.actions);
  requestAnimationFrame(applyControllerPositions);
  window.addEventListener("pagehide", saveCheckpoint);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) saveCheckpoint();
    syncMusic();
    if (!gameScreen.hidden && document.hidden && state.started && !state.outcome && !overlay.open) pause();
  });

  overlay.addEventListener("cancel", event => {
    event.preventDefault();
    if (dialogKind === "debug" && state?.outcome && debugSession) showTitle();
    else if (!state?.outcome || gameScreen.hidden) closeOverlay();
  });

  function releaseStick(event) {
    if (event && event.pointerId !== stickPointer) return;
    stickPointer = undefined;
    stick.x = stick.y = 0;
    pad.style.removeProperty("--dx");
    pad.style.removeProperty("--dy");
  }

  function steer(event) {
    if (event.pointerId !== stickPointer) return;
    const bounds = pad.getBoundingClientRect();
    const rawDx = event.clientX - bounds.left - bounds.width / 2;
    const rawDy = event.clientY - bounds.top - bounds.height / 2;
    const dx = isForcedLandscape() ? rawDy : rawDx;
    const dy = isForcedLandscape() ? -rawDx : rawDy;
    const padSize = isForcedLandscape() ? bounds.height : bounds.width;
    const length = Math.hypot(dx,dy);
    const travel = Math.min(1, padSize * .29 / (length || 1));
    pad.style.setProperty("--dx",dx * travel + "px");
    pad.style.setProperty("--dy",dy * travel + "px");
    const magnitude = Math.max(0, Math.min(1, (length - 8) / Math.max(1, padSize * .29 - 8)));
    stick.x = length > 8 ? dx / length * magnitude : 0;
    stick.y = length > 8 ? dy / length * magnitude : 0;
    if (stick.x || stick.y) state.started = true;
  }

  /* ===== 1-Tap Smartphone Landscape & Fullscreen Modes ===== */
  const landscapeBtn = $("#landscape-toggle");
  const fullscreenBtn = $("#fullscreen-toggle");
  let nativeLandscapeLocked = false;
  function isLandscapeActive() {
    return isForcedLandscape() || nativeLandscapeLocked;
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
    resetInput();
    requestAnimationFrame(() => {
      applyControllerPositions();
      if (state && !gameScreen.hidden) draw();
    });
  }
  async function setLandscapeMode(enable) {
    if (enable) {
      if (window.innerWidth > window.innerHeight) {
        nativeLandscapeLocked = true;
        await setFullscreenMode(true);
        syncLandscapeBtn();
        return;
      }
      let nativeLocked = false;
      try {
        if (document.documentElement.requestFullscreen && screen.orientation?.lock) {
          await document.documentElement.requestFullscreen();
          await screen.orientation.lock("landscape");
          nativeLocked = true;
          nativeLandscapeLocked = true;
        }
      } catch {}
      if (!nativeLocked) {
        document.documentElement.dataset.forceLandscape = "true";
      }
    } else {
      nativeLandscapeLocked = false;
      delete document.documentElement.dataset.forceLandscape;
      delete document.documentElement.dataset.immersive;
      try { screen.orientation?.unlock?.(); } catch {}
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch {}
    }
    syncLandscapeBtn();
    syncFullscreenBtn();
    resetInput();
    requestAnimationFrame(() => {
      applyControllerPositions();
      if (state && !gameScreen.hidden) draw();
    });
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
      if (!isForcedLandscape()) {
        delete document.documentElement.dataset.immersive;
      }
    }
    syncFullscreenBtn();
    syncLandscapeBtn();
    requestAnimationFrame(applyControllerPositions);
  });
  window.addEventListener("orientationchange", () => {
    if (window.innerWidth > window.innerHeight && isForcedLandscape()) {
      delete document.documentElement.dataset.forceLandscape;
      syncLandscapeBtn();
    }
    requestAnimationFrame(applyControllerPositions);
  }, { passive: true });
  window.addEventListener("resize", () => {
    if (window.innerWidth > window.innerHeight && isForcedLandscape()) {
      delete document.documentElement.dataset.forceLandscape;
      syncLandscapeBtn();
    }
  }, { passive: true });

  /* ===== True Multi-Touch Simultaneous Buttons & Flick Gestures ===== */
  function bindInstantTouch(el, handler) {
    if (!el) return;
    let lastPointerAt = 0;
    el.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (editingControls) return;
      ev.preventDefault();
      lastPointerAt = performance.now();
      el.classList.add("pressed");
      handler(ev);
    });
    const unpress = () => el.classList.remove("pressed");
    el.addEventListener("pointerup", unpress);
    el.addEventListener("pointercancel", unpress);
    el.addEventListener("pointerleave", unpress);
    el.addEventListener("click", (ev) => {
      if (performance.now() - lastPointerAt < 450) {
        ev.preventDefault();
        return;
      }
      if (!editingControls) handler(ev);
    });
  }

  // Flick directly on map canvas for instant directional punch/kick, or double-tap to hide/interact!
  let mapFlick = null;
  let lastMapTapAt = 0;
  map.addEventListener("pointerdown", (ev) => {
    if (gameScreen.hidden || overlay.open || editingControls || !state || state.outcome) return;
    if (ev.pointerId === stickPointer) return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    mapFlick = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now() };
  }, { passive: true });
  map.addEventListener("pointerup", (ev) => {
    if (!mapFlick || ev.pointerId !== mapFlick.id) return;
    const rawDx = ev.clientX - mapFlick.x;
    const rawDy = ev.clientY - mapFlick.y;
    const dtMs = performance.now() - mapFlick.at;
    mapFlick = null;
    if (gameScreen.hidden || overlay.open || editingControls || !state || state.outcome) return;
    const dx = isForcedLandscape() ? rawDy : rawDx;
    const dy = isForcedLandscape() ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist >= 30 && dtMs < 320) {
      if (!state.player.box && state.player.cooldown <= 0) {
        state.player.facing = Math.atan2(dy, dx);
        const isKick = dist >= 68;
        spawnRing(state.player.x, state.player.y - 6, isKick ? 26 : 16, isKick ? "#ff9b54" : "#ffe88a", .24, 1.8);
        dispatch(isKick ? "kick" : "punch");
      }
      return;
    }
    if (dist < 14 && dtMs < 240) {
      const now = performance.now();
      if (now - lastMapTapAt < 340) {
        lastMapTapAt = 0;
        dispatch("interact");
      } else {
        lastMapTapAt = now;
      }
    }
  }, { passive: true });
  map.addEventListener("pointercancel", () => { mapFlick = null; }, { passive: true });

  // Flick on Right Action Pod background only (dedicated buttons already fire on pointerdown)
  let actionFlick = null;
  ctrlPods.actions?.addEventListener("pointerdown", (ev) => {
    if (editingControls || ev.target.closest(".ctrl-handle, button")) return;
    actionFlick = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, at: performance.now() };
  }, { passive: true });
  ctrlPods.actions?.addEventListener("pointerup", (ev) => {
    if (!actionFlick || ev.pointerId !== actionFlick.id) return;
    const rawDx = ev.clientX - actionFlick.x;
    const rawDy = ev.clientY - actionFlick.y;
    const dtMs = performance.now() - actionFlick.at;
    actionFlick = null;
    if (editingControls || gameScreen.hidden || overlay.open || !state || state.outcome) return;
    const dx = isForcedLandscape() ? rawDy : rawDx;
    const dy = isForcedLandscape() ? -rawDx : rawDy;
    const dist = Math.hypot(dx, dy);
    if (dist >= 34 && dtMs < 280) {
      if (Math.abs(dx) > Math.abs(dy)) {
        dispatch(dx > 0 ? "kick" : "punch");
      } else if (dy < 0) {
        touchSneak = !touchSneak;
        $("#touch-sneak").setAttribute("aria-pressed", String(touchSneak));
        saveCheckpoint();
      } else {
        dispatch("interact");
      }
    }
  }, { passive: true });
  ctrlPods.actions?.addEventListener("pointercancel", () => { actionFlick = null; }, { passive: true });

  pad.onpointerdown = event => {
    if (editingControls || stickPointer !== undefined || event.button !== 0 || overlay.open) return;
    event.preventDefault();
    stickPointer = event.pointerId;
    pad.setPointerCapture(stickPointer);
    steer(event);
  };
  pad.onpointermove = steer;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = releaseStick;
  $$(".dpad button").forEach(button => button.onclick = event => {
    if (event.detail || overlay.open) return;
    state.started = true;
    heldKeys.add(button.dataset.move);
    setTimeout(() => heldKeys.delete(button.dataset.move),120);
  });

  $("#sound").addEventListener("click", () => {
    settings.sound = !settings.sound;
    GameAds.sound(settings.music || settings.sound);
    saveProgress();
    refreshSound();
    if (settings.sound) playSound("pick");
  });
  $("#pause").addEventListener("click", pause);
  $("#help").addEventListener("click", showHelp);
  titleBack.addEventListener("click", showTitle);
  startButton.addEventListener("click", () => {
    const defaultStage = progress.cleared.length === LEVELS.length ? 0 : progress.unlocked;
    if (canResume()) enterGame();
    else chooseHero(() => enterGame(defaultStage));
  });
  titleStages.forEach(button => button.addEventListener("click", () => {
    const index = Number(button.dataset.titleStage);
    if (index <= progress.unlocked) chooseRound(index);
  }));
  $("#restart").addEventListener("click", () => loadLevel(state.index,state.round));
  bindInstantTouch($("#touch-sneak"), () => {
    touchSneak = !touchSneak;
    $("#touch-sneak").setAttribute("aria-pressed", String(touchSneak));
    saveCheckpoint();
  });
  $$("[data-action]").forEach(button => bindInstantTouch(button, () => dispatch(button.dataset.action)));
  itemButtons.forEach(button => bindInstantTouch(button, () => dispatch(Number(button.dataset.item))));
  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (event.detail > 0 && button && !overlay.open) button.blur();
  });
  stageButtons.forEach(button => button.addEventListener("click", () => {
    const stage = Number(button.dataset.stage);
    if (debugSession) debugMenu();
    else if (stage <= progress.unlocked) chooseRound(stage);
  }));

  $$("[data-icon]").forEach(node => Art.hydrate(node, node.dataset.icon, true));
  $$("[data-art]").forEach(node => Art.hydrate(node, node.dataset.art, false));
  refreshSound();
  syncMusic();
  window.GameReactions?.bindVoiceButton($("#voice-toggle"));
  refreshStages();
  refreshTitleStart();
  requestAnimationFrame(frame);
})();
