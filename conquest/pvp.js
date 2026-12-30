"use strict";

// Online Friend PvP (WebRTC DataChannel via PeerJS) + Reconnectable Lobby helper for SCHOOL CONQUEST
window.ConquestPvp = (() => {
  const PEER_PREFIX = "scq2026-pvp-";
  const PEER_CDNS = [
    "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js",
    "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js",
  ];
  const ICE_CONFIG = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
      { urls: "stun:stun2.l.google.com:19302" },
    ],
  };

  let peerScriptPromise = null;
  let peer = null;
  let conn = null;
  let role = null; // "host" | "guest" | null
  let roomCode = "";
  let handlers = {};
  let pingTimer = null;

  function loadPeerJs() {
    if (typeof window.Peer === "function") return Promise.resolve();
    if (peerScriptPromise) return peerScriptPromise;
    peerScriptPromise = new Promise((resolve, reject) => {
      let idx = 0;
      function tryNext() {
        if (idx >= PEER_CDNS.length) {
          peerScriptPromise = null;
          reject(new Error("オンライン通信ライブラリの読み込みに失敗しました。"));
          return;
        }
        const script = document.createElement("script");
        script.src = PEER_CDNS[idx++];
        script.async = true;
        script.onload = () => (typeof window.Peer === "function" ? resolve() : tryNext());
        script.onerror = tryNext;
        document.head.append(script);
      }
      tryNext();
    });
    return peerScriptPromise;
  }

  function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function emit(name, payload) {
    if (typeof handlers[name] === "function") handlers[name](payload);
  }

  function stopPing() {
    if (pingTimer) {
      clearInterval(pingTimer);
      pingTimer = null;
    }
  }

  function startPing(connection) {
    stopPing();
    pingTimer = setInterval(() => {
      if (conn !== connection || !connection.open) {
        stopPing();
        return;
      }
      try { connection.send({ t: "__ping", ts: Date.now() }); } catch {}
    }, 3500);
  }

  function cleanup(notifyPeer = false) {
    stopPing();
    if (notifyPeer && conn && conn.open) {
      try { conn.send({ t: "__bye" }); } catch {}
    }
    const oldConn = conn;
    const oldPeer = peer;
    conn = null;
    peer = null;
    role = null;
    roomCode = "";
    try { oldConn?.close(); } catch {}
    try { oldPeer?.destroy(); } catch {}
  }

  function wireConnection(connection) {
    // Replace any previous/stale connection without letting its delayed close kill the new one
    const prev = conn;
    conn = connection;
    if (prev && prev !== connection) {
      try { prev.close(); } catch {}
    }

    let opened = false;
    const handleOpen = () => {
      if (opened || conn !== connection) return;
      opened = true;
      startPing(connection);
      emit("connected", { role, roomCode });
    };

    connection.on("open", handleOpen);
    connection.on("data", (msg) => {
      if (conn !== connection || !msg || typeof msg !== "object") return;
      if (msg.t === "__ping") {
        try { connection.send({ t: "__pong", ts: msg.ts }); } catch {}
        return;
      }
      if (msg.t === "__pong") return;
      if (msg.t === "__bye") {
        conn = null;
        stopPing();
        try { connection.close(); } catch {}
        emit("disconnected", { reason: "相手がリロードまたは退出しました。" });
        return;
      }
      emit("message", msg);
    });
    connection.on("close", () => {
      if (conn !== connection) return; // Ignore stale connection's delayed close!
      conn = null;
      stopPing();
      emit("disconnected", { reason: "相手との接続が切れました。" });
    });
    connection.on("error", (err) => {
      if (conn !== connection) return;
      emit("error", { message: err?.message || "通信エラーが発生しました。" });
    });

    if (connection.open) handleOpen();
  }

  function openHostPeerOnce(code) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const p = new window.Peer(PEER_PREFIX + code, { config: ICE_CONFIG, debug: 0 });
      peer = p;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { p.destroy(); } catch {}
          reject(Object.assign(new Error("ルーム作成がタイムアウトしました。"), { type: "timeout" }));
        }
      }, 10000);

      p.on("open", () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(p);
        }
      });
      p.on("connection", (incoming) => {
        if (peer !== p) {
          try { incoming.close(); } catch {}
          return;
        }
        // Always accept a new/reconnecting guest and supersede stale connection
        wireConnection(incoming);
      });
      p.on("disconnected", () => {
        if (peer === p && !p.destroyed) {
          try { p.reconnect(); } catch {}
        }
      });
      p.on("error", (err) => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          try { p.destroy(); } catch {}
          const e = new Error(err?.type === "unavailable-id" ? "ルーム番号が使用中です。再試行中..." : (err?.message || "ルーム作成に失敗しました。"));
          e.type = err?.type || "error";
          reject(e);
        } else if (peer === p) {
          emit("error", { message: err?.message || "接続エラーが発生しました。" });
        }
      });
    });
  }

  async function hostRoom(callbacks = {}, preferredCode = "") {
    cleanup(false);
    handlers = callbacks;
    await loadPeerJs();
    role = "host";
    const cleanPreferred = String(preferredCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    roomCode = cleanPreferred.length >= 4 ? cleanPreferred : makeCode();

    // If reclaiming the same room code after a browser reload, retry briefly while PeerJS releases the old ID
    const maxAttempts = cleanPreferred.length >= 4 ? 5 : 2;
    let lastErr = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        await openHostPeerOnce(roomCode);
        return { roomCode };
      } catch (err) {
        lastErr = err;
        if (err?.type === "unavailable-id") {
          if (cleanPreferred.length >= 4 && attempt < maxAttempts - 1) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
          if (cleanPreferred.length < 4 && attempt < maxAttempts - 1) {
            roomCode = makeCode();
            continue;
          }
        }
        break;
      }
    }
    cleanup(false);
    throw lastErr || new Error("ルーム作成に失敗しました。");
  }

  async function joinRoom(code, callbacks = {}) {
    cleanup(false);
    handlers = callbacks;
    const clean = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (clean.length < 4) throw new Error("ルームコード（6文字）を入力してください。");
    await loadPeerJs();
    role = "guest";
    roomCode = clean;

    return new Promise((resolve, reject) => {
      let settled = false;
      const p = new window.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
      peer = p;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup(false);
          reject(new Error("ルームが見つからないか、接続がタイムアウトしました。"));
        }
      }, 12000);

      p.on("open", () => {
        if (peer !== p) return;
        const connection = p.connect(PEER_PREFIX + roomCode, { reliable: true });
        wireConnection(connection);
        connection.on("open", () => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve({ roomCode });
          }
        });
      });
      p.on("error", (err) => {
        clearTimeout(timer);
        const msg = err?.type === "peer-unavailable"
          ? "そのルームコードは見つかりませんでした。ホストが待機中か確認してください。"
          : (err?.message || "ルーム参加に失敗しました。");
        if (!settled) {
          settled = true;
          cleanup(false);
          const e = new Error(msg);
          e.type = err?.type || "error";
          reject(e);
        } else if (peer === p) {
          emit("error", { message: msg });
        }
      });
    });
  }

  function send(msg) {
    if (conn && conn.open) {
      try { conn.send(msg); return true; } catch { return false; }
    }
    return false;
  }

  function isConnected() {
    return Boolean(conn && conn.open);
  }

  function hasActiveRoom() {
    return Boolean(peer && !peer.destroyed && roomCode);
  }

  // Notify peer immediately when the tab reloads or closes so stale connections don't linger
  window.addEventListener("pagehide", () => {
    if (conn && conn.open) {
      try { conn.send({ t: "__bye" }); } catch {}
    }
    try { peer?.destroy(); } catch {}
  });

  return {
    hostRoom,
    joinRoom,
    send,
    cleanup,
    isConnected,
    hasActiveRoom,
    getRole: () => role,
    getRoomCode: () => roomCode,
  };
})();
