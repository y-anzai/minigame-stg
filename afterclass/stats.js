(() => {
  "use strict";

  const PROJECT = "afterclass-minigame";
  const DOC_ROOT = `projects/${PROJECT}/databases/(default)/documents`;
  const API_BASE = `https://firestore.googleapis.com/v1/${DOC_ROOT}`;
  const GAMES = ["afterclass", "defense", "conquest"];
  const VALID_PRESENCE = new Set(["portal", ...GAMES]);
  const ACTIVE_WINDOW_MS = 95_000;
  const HEARTBEAT_MS = 40_000;
  const PORTAL_POLL_MS = 20_000;
  const SID_KEY = "minigame_presence_sid_v1";

  function normalizeGame(id) {
    if (id === "conquest_fantasy") return "conquest";
    return GAMES.includes(id) ? id : null;
  }

  function getSessionId() {
    try {
      let sid = sessionStorage.getItem(SID_KEY);
      if (sid && /^[a-zA-Z0-9_-]{12,36}$/.test(sid)) return sid;
      const bytes = new Uint8Array(12);
      if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
      sid = "s_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      sessionStorage.setItem(SID_KEY, sid);
      return sid;
    } catch {
      return "s_" + Math.random().toString(36).slice(2, 14) + Date.now().toString(36);
    }
  }

  async function postJson(url, body, keepalive = false) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        keepalive,
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  // Atomically increment play count for a game (+1)
  function recordPlay(rawGameId) {
    const gameId = normalizeGame(rawGameId);
    if (!gameId) return Promise.resolve(false);
    return postJson(`${API_BASE}:commit`, {
      writes: [{
        transform: {
          document: `${DOC_ROOT}/stats/${gameId}`,
          fieldTransforms: [{ fieldPath: "plays", increment: { integerValue: "1" } }],
        },
      }],
    }).then((data) => Boolean(data));
  }

  // Send live presence heartbeat with server timestamp
  let heartbeatTimer = null;
  let currentPresenceGame = null;
  let leavingWired = false;

  function sendHeartbeat(gameId) {
    if (!VALID_PRESENCE.has(gameId)) return Promise.resolve(false);
    const sid = getSessionId();
    return postJson(`${API_BASE}:commit`, {
      writes: [{
        update: {
          name: `${DOC_ROOT}/presence/${sid}`,
          fields: { game: { stringValue: gameId } },
        },
        updateTransforms: [{ fieldPath: "seenAt", setToServerValue: "REQUEST_TIME" }],
      }],
    }).then((data) => Boolean(data));
  }

  function removePresence() {
    const sid = getSessionId();
    try {
      fetch(`${API_BASE}/presence/${encodeURIComponent(sid)}`, { method: "DELETE", keepalive: true }).catch(() => {});
    } catch {}
  }

  function startPresence(gameId) {
    if (!VALID_PRESENCE.has(gameId)) return;
    currentPresenceGame = gameId;
    sendHeartbeat(gameId);
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (document.visibilityState === "visible" && currentPresenceGame) {
        sendHeartbeat(currentPresenceGame);
      }
    }, HEARTBEAT_MS);

    if (!leavingWired) {
      leavingWired = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && currentPresenceGame) {
          sendHeartbeat(currentPresenceGame);
        }
      });
      window.addEventListener("pagehide", removePresence);
    }
  }

  async function fetchGamePlays(gameId) {
    try {
      const res = await fetch(`${API_BASE}/stats/${encodeURIComponent(gameId)}`);
      if (!res.ok) return 0;
      const doc = await res.json();
      return Math.max(0, Number(doc?.fields?.plays?.integerValue ?? 0) || 0);
    } catch {
      return 0;
    }
  }

  async function fetchActivePresence() {
    const cutoff = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
    const rows = await postJson(`${API_BASE}:runQuery`, {
      structuredQuery: {
        from: [{ collectionId: "presence" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "seenAt" },
            op: "GREATER_THAN_OR_EQUAL",
            value: { timestampValue: cutoff },
          },
        },
        limit: 500,
      },
    });
    const counts = { portal: 0, afterclass: 0, defense: 0, conquest: 0, total: 0 };
    if (Array.isArray(rows)) {
      for (const item of rows) {
        const g = item?.document?.fields?.game?.stringValue;
        if (g && g in counts) {
          counts[g] += 1;
          counts.total += 1;
        }
      }
    }
    return counts;
  }

  function visiblePortalGames() {
    const raw = document.querySelector('meta[name="minigame-games"]')?.content?.trim();
    if (!raw) return GAMES;
    const list = raw.split(",").map((s) => s.trim()).filter((g) => GAMES.includes(g));
    return list.length ? list : GAMES;
  }

  async function fetchSummary() {
    const targetGames = visiblePortalGames();
    const [afterclassPlays, defensePlays, conquestPlays, online] = await Promise.all([
      targetGames.includes("afterclass") ? fetchGamePlays("afterclass") : Promise.resolve(0),
      targetGames.includes("defense") ? fetchGamePlays("defense") : Promise.resolve(0),
      targetGames.includes("conquest") ? fetchGamePlays("conquest") : Promise.resolve(0),
      fetchActivePresence(),
    ]);
    const games = {
      afterclass: { plays: afterclassPlays, online: online.afterclass },
      defense: { plays: defensePlays, online: online.defense },
      conquest: { plays: conquestPlays, online: online.conquest },
    };
    const totalPlays = targetGames.reduce((sum, g) => sum + games[g].plays, 0);
    const playingGames = targetGames.reduce((sum, g) => sum + games[g].online, 0);
    const totalOnline = Math.max(1, playingGames + online.portal);
    return {
      totalPlays,
      totalOnline,
      playingGames,
      games,
    };
  }

  function renderPortalStats(summary) {
    const totalOnlineEl = document.getElementById("portal-live-online");
    const totalPlaysEl = document.getElementById("portal-total-plays");
    if (totalOnlineEl) totalOnlineEl.textContent = `${summary.totalOnline.toLocaleString()}人`;
    if (totalPlaysEl) totalPlaysEl.textContent = `${summary.totalPlays.toLocaleString()}回`;

    for (const gameId of GAMES) {
      const info = summary.games[gameId];
      document.querySelectorAll(`[data-stat-plays="${gameId}"]`).forEach((el) => {
        el.textContent = `${info.plays.toLocaleString()}回プレイ`;
      });
      document.querySelectorAll(`[data-stat-online="${gameId}"]`).forEach((el) => {
        el.textContent = `${info.online.toLocaleString()}人プレイ中`;
        el.classList.toggle("is-active", info.online > 0);
      });
    }
  }

  function initPortalWidgets() {
    let busy = false;
    async function refresh() {
      if (busy) return;
      busy = true;
      try {
        const summary = await fetchSummary();
        renderPortalStats(summary);
      } finally {
        busy = false;
      }
    }
    // Wait briefly so our own portal heartbeat lands before first count
    setTimeout(refresh, 450);
    setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, PORTAL_POLL_MS);
  }

  window.MinigameStats = {
    recordPlay,
    startPresence,
    fetchSummary,
  };

  // Auto-init from <meta name="minigame-id" content="...">
  const pageId = document.querySelector('meta[name="minigame-id"]')?.content?.trim();
  if (pageId && VALID_PRESENCE.has(pageId)) {
    startPresence(pageId);
    if (pageId === "portal") initPortalWidgets();
  }
})();
