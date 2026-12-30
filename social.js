(() => {
  const SHARE_URL = "https://minigame.apli.me/afterclass/";
  const HASHTAGS = "AFTERCLASS,放課後ステルス";
  const MAX_LEADERBOARD = 500;
  const HERO_META = [
    { id: 0, name: "スミレ", role: "放送委員", file: "assets/hero-0.webp" },
    { id: 1, name: "ハル", role: "陸上部", file: "assets/hero-1.webp" },
    { id: 2, name: "ミオ", role: "生徒会", file: "assets/hero-2.webp" },
    { id: 3, name: "ソウ", role: "図書委員", file: "assets/hero-3.webp" },
    { id: 4, name: "アカリ", role: "美術部", file: "assets/hero-4.webp" },
  ];
  const imageCache = new Map();

  function getHeroMeta(heroId, prefix = "") {
    const idx = Math.max(0, Math.min(HERO_META.length - 1, Math.round(Number(heroId) || 0)));
    const h = HERO_META[idx];
    return { ...h, src: prefix + h.file };
  }

  function formatRank(rank) {
    const n = Math.max(1, Math.floor(Number(rank) || 0));
    if (!n) return "";
    if (n >= 10000) {
      const man = Math.floor(n / 10000);
      const rem = n % 10000;
      return rem === 0 ? `${man.toLocaleString()}万位` : `${man.toLocaleString()}万${rem.toLocaleString()}位`;
    }
    return `${n.toLocaleString()}位`;
  }

  function apiBase() {
    const raw = document.querySelector('meta[name="ranking-api"]')?.content?.trim() || "";
    return raw.replace(/\/+$/, "");
  }

  function firestoreProject() {
    return document.querySelector('meta[name="ranking-firestore"]')?.content?.trim() || "";
  }

  function isOnlineConfigured() {
    return Boolean(apiBase() || firestoreProject());
  }

  function compareEntries(a, b) {
    return b.total - a.total || a.seconds - b.seconds || (a.createdAt || "").localeCompare(b.createdAt || "");
  }

  function fromFsDoc(doc) {
    const f = doc?.fields || {};
    return {
      id: (doc.name || "").split("/").pop(),
      name: f.name?.stringValue || "ゲスト",
      hero: Number(f.hero?.integerValue ?? 0),
      total: Number(f.total?.integerValue ?? 0),
      seconds: Number(f.seconds?.doubleValue ?? f.seconds?.integerValue ?? 0),
      trophies: Number(f.trophies?.integerValue ?? 0),
      undetected: Boolean(f.undetected?.booleanValue),
      createdAt: f.createdAt?.stringValue || "",
    };
  }

  function toFsFields(payload) {
    const cleanName = String(payload.name || "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16) || "ゲスト";
    const seconds = Math.max(0.5, Math.min(36000, Math.round(Number(payload.seconds || 0.5) * 100) / 100));
    return {
      fields: {
        name: { stringValue: cleanName },
        hero: { integerValue: String(Math.max(0, Math.min(4, Math.round(Number(payload.hero) || 0)))) },
        total: { integerValue: String(Math.max(0, Math.round(Number(payload.total) || 0))) },
        seconds: { doubleValue: seconds },
        trophies: { integerValue: String(Math.max(0, Math.min(12, Math.round(Number(payload.trophies) || 0)))) },
        undetected: { booleanValue: Boolean(payload.undetected) },
        createdAt: { stringValue: new Date().toISOString() },
      },
    };
  }

  async function requestJson(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) return { online: false, status: response.status };
      const data = await response.json();
      return { online: true, data };
    } catch {
      return { online: false };
    } finally {
      clearTimeout(timer);
    }
  }

  async function countBoard(board, higherThanTotal = null) {
    const fsProject = firestoreProject();
    if (!fsProject) return null;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fsProject)}/databases/(default)/documents/boards/${encodeURIComponent(board)}:runAggregationQuery`;
    const structuredQuery = { from: [{ collectionId: "entries" }] };
    if (higherThanTotal !== null) {
      structuredQuery.where = {
        fieldFilter: {
          field: { fieldPath: "total" },
          op: "GREATER_THAN",
          value: { integerValue: String(Math.max(0, Math.round(Number(higherThanTotal) || 0))) },
        },
      };
    }
    const res = await requestJson(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredAggregationQuery: {
          structuredQuery,
          aggregations: [{ alias: "cnt", count: {} }],
        },
      }),
    });
    if (!res.online || !Array.isArray(res.data)) return null;
    const raw = res.data[0]?.result?.aggregateFields?.cnt?.integerValue;
    return raw !== undefined ? Number(raw) : null;
  }

  async function fetchRankForScore(board, total) {
    const higher = await countBoard(board, total);
    return higher === null ? null : higher + 1;
  }

  async function fetchBoard(board, limit = MAX_LEADERBOARD) {
    const capped = Math.max(1, Math.min(MAX_LEADERBOARD, Number(limit) || MAX_LEADERBOARD));
    const fsProject = firestoreProject();
    if (fsProject) {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fsProject)}/databases/(default)/documents/boards/${encodeURIComponent(board)}:runQuery`;
      const [res, totalCount] = await Promise.all([
        requestJson(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: "entries" }],
              orderBy: [{ field: { fieldPath: "total" }, direction: "DESCENDING" }],
              limit: capped,
            },
          }),
        }),
        countBoard(board, null),
      ]);
      if (!res.online) return { online: false };
      const entries = (Array.isArray(res.data) ? res.data : [])
        .filter(item => item.document)
        .map(item => fromFsDoc(item.document))
        .sort(compareEntries)
        .slice(0, capped);
      return { online: true, board, entries, totalCount: totalCount ?? entries.length };
    }
    const base = apiBase();
    if (!base) return { online: false };
    const res = await requestJson(`${base}/api/leaderboard?board=${encodeURIComponent(board)}&limit=${capped}`);
    return res.online ? { online: true, ...res.data } : { online: false };
  }

  async function submitScore(board, payload) {
    const fsProject = firestoreProject();
    if (fsProject) {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(fsProject)}/databases/(default)/documents/boards/${encodeURIComponent(board)}/entries`;
      const createRes = await requestJson(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toFsFields(payload)),
      });
      if (!createRes.online) return { online: false };
      const entry = fromFsDoc(createRes.data);
      const lb = await fetchBoard(board, MAX_LEADERBOARD);
      const entries = lb.online ? lb.entries : [entry];
      const idx = entries.findIndex(item => item.id === entry.id);
      let rank = idx >= 0 ? idx + 1 : null;
      if (rank === null) {
        rank = await fetchRankForScore(board, entry.total);
      }
      return {
        online: true,
        board,
        rank,
        formattedRank: rank ? formatRank(rank) : "",
        totalCount: lb.totalCount ?? entries.length,
        entry,
        entries,
      };
    }
    const base = apiBase();
    if (!base) return { online: false };
    const res = await requestJson(`${base}/api/scores`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ board, ...payload }),
    });
    return res.online ? { online: true, formattedRank: res.data?.rank ? formatRank(res.data.rank) : "", ...res.data } : { online: false };
  }

  function loadImage(src) {
    if (imageCache.has(src)) return imageCache.get(src);
    const promise = new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imageCache.set(src, promise);
    return promise;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function renderCertificate(info) {
    const W = 1200;
    const H = 630;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Rich twilight background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#151021");
    bg.addColorStop(0.52, "#241936");
    bg.addColorStop(1, "#14111d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Atmospheric glow
    const glow = ctx.createRadialGradient(250, 315, 30, 250, 315, 420);
    glow.addColorStop(0, info.kind === "all" ? "rgba(244, 185, 92, 0.28)" : "rgba(181, 138, 246, 0.24)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Subtle pixel grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 40; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 40; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Outer double certificate frame
    const accent = info.kind === "all" ? "#f5b856" : info.kind === "stage" ? "#7be3b5" : "#c6a4ff";
    roundRectPath(ctx, 24, 24, W - 48, H - 48, 22);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    roundRectPath(ctx, 36, 36, W - 72, H - 72, 16);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left hero portrait frame
    const cardX = 64, cardY = 74, cardW = 300, cardH = 440;
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.fillStyle = "#171222";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const heroImg = await loadImage(`assets/hero-${info.heroIndex ?? 0}.webp`);
    if (heroImg) {
      ctx.save();
      roundRectPath(ctx, cardX + 8, cardY + 8, cardW - 16, cardH - 86, 12);
      ctx.clip();
      const srcW = heroImg.width / 2;
      const srcH = heroImg.height;
      const dstW = cardW - 16;
      const dstH = cardH - 86;
      const scale = Math.max(dstW / srcW, dstH / srcH);
      const drawW = srcW * scale;
      const drawH = srcH * scale;
      ctx.drawImage(heroImg, 0, 0, srcW, srcH, cardX + 8 + (dstW - drawW) / 2, cardY + 8 + (dstH - drawH) / 2, drawW, drawH);
      ctx.restore();
    }

    // Hero label under portrait
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 24px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText(info.heroName || "スミレ", cardX + 18, cardY + cardH - 42);
    ctx.fillStyle = "#c9bed8";
    ctx.font = '500 16px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText(info.heroRole || "", cardX + 18, cardY + cardH - 16);

    // Right content area
    const rx = 404;

    // Header brand + certificate pill
    ctx.fillStyle = "#cbbbe6";
    ctx.font = '800 italic 28px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.fillText("AFTER CLASS  —  放課後ステルス", rx, 102);

    const badgeText = info.kind === "all"
      ? "ALL CLEAR CERTIFICATE"
      : info.kind === "stage"
        ? "STAGE CLEAR CERTIFICATE"
        : "CLEAR CERTIFICATE";
    ctx.font = '700 16px "Barlow Condensed", sans-serif';
    const badgeW = ctx.measureText(badgeText).width + 32;
    roundRectPath(ctx, W - 64 - badgeW, 74, badgeW, 34, 17);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = "#181223";
    ctx.fillText(badgeText, W - 64 - badgeW + 16, 97);

    // Title & subtitle
    ctx.fillStyle = "#ffffff";
    ctx.font = '800 44px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText(info.title, rx, 168, 720);

    if (info.subtitle) {
      ctx.fillStyle = "#d5cae6";
      ctx.font = '600 22px "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.fillText(info.subtitle, rx, 206, 720);
    }

    // Score highlight box
    roundRectPath(ctx, rx, 232, 728, 138, 16);
    ctx.fillStyle = "rgba(18, 13, 28, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#b8abc9";
    ctx.font = '600 18px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText("SCORE", rx + 26, 266);

    ctx.fillStyle = "#f5b856";
    ctx.font = '800 italic 74px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx.fillText(`${Number(info.total || 0).toLocaleString()} pt`, rx + 24, 344);

    // Online rank or trophy pill on right of score box
    if (info.onlineRank) {
      const rankLabel = `ONLINE #${info.onlineRank}`;
      ctx.font = '800 italic 30px "Barlow Condensed", sans-serif';
      const rw = ctx.measureText(rankLabel).width + 36;
      roundRectPath(ctx, rx + 728 - rw - 24, 266, rw, 56, 12);
      ctx.fillStyle = "#5b3599";
      ctx.fill();
      ctx.strokeStyle = "#d6b8ff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(rankLabel, rx + 728 - rw - 6, 305);
    }

    // Details grid
    const stats = [
      ["プレイヤー", info.playerName || "ゲスト"],
      ["クリアタイム", info.timeText || "00:00"],
      [
        "ステルス評価",
        info.kind === "round"
          ? (info.undetected ? "🏆 未発見クリア" : "クリア達成")
          : `🏆 未発見 ${info.trophies || 0} / ${info.maxTrophies || 4}`,
      ],
    ];
    stats.forEach(([label, value], index) => {
      const bx = rx + index * 248;
      const by = 392;
      roundRectPath(ctx, bx, by, 232, 92, 12);
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      ctx.fill();
      ctx.fillStyle = "#b6a9c9";
      ctx.font = '600 15px "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.fillText(label, bx + 16, by + 30);
      ctx.fillStyle = index === 2 && (info.undetected || info.trophies > 0) ? "#f5b856" : "#ffffff";
      ctx.font = '700 22px "Hiragino Sans", "Yu Gothic", sans-serif';
      ctx.fillText(value, bx + 16, by + 68, 200);
    });

    // Footer line & URL
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath(); ctx.moveTo(64, 542); ctx.lineTo(W - 64, 542); ctx.stroke();

    const dateText = info.dateText || new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit" });
    ctx.fillStyle = "#b6a9c9";
    ctx.font = '600 18px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText(`発行日: ${dateText}`, 64, 578);

    ctx.textAlign = "right";
    ctx.fillStyle = "#d9c8f4";
    ctx.font = '700 18px "Barlow Condensed", sans-serif';
    ctx.fillText(SHARE_URL, W - 64, 578);
    ctx.textAlign = "left";

    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    return { canvas, blob, dataUrl: canvas.toDataURL("image/png") };
  }

  function shareText(info) {
    const parts = [
      `『AFTER CLASS — 放課後ステルス』`,
      `【${info.title}】`,
      `スコア ${Number(info.total || 0).toLocaleString()} pt / タイム ${info.timeText}`,
    ];
    if (info.kind === "round" && info.undetected) parts.push("🏆未発見クリア");
    if (info.kind !== "round" && info.trophies > 0) parts.push(`🏆未発見 ${info.trophies}/${info.maxTrophies}`);
    if (info.onlineRank) parts.push(`オンライン ${info.onlineRank}位！`);
    return parts.join(" ");
  }

  function openXShare(info) {
    const params = new URLSearchParams({
      text: shareText(info),
      url: SHARE_URL,
      hashtags: HASHTAGS,
    });
    window.open(`https://twitter.com/intent/tweet?${params.toString()}`, "_blank", "noopener,noreferrer");
  }

  function canNativeFileShare() {
    if (!navigator.share || !navigator.canShare) return false;
    try {
      const dummy = new File([new Uint8Array([0])], "cert.png", { type: "image/png" });
      return navigator.canShare({ files: [dummy] });
    } catch {
      return false;
    }
  }

  function createSharePanel(info) {
    const wrap = document.createElement("div");
    wrap.className = "cert-box";
    const preview = document.createElement("img");
    preview.className = "cert-preview";
    preview.alt = "クリア証明書";
    const status = document.createElement("p");
    status.className = "cert-status";
    status.textContent = "クリア証明書を生成中…";

    const actions = document.createElement("div");
    actions.className = "cert-actions";

    const xBtn = document.createElement("button");
    xBtn.type = "button";
    xBtn.className = "button primary";
    xBtn.textContent = "X でシェア";
    xBtn.onclick = () => openXShare(info);

    const nativeBtn = document.createElement("button");
    nativeBtn.type = "button";
    nativeBtn.className = "button";
    nativeBtn.textContent = "画像付きでシェア";
    nativeBtn.hidden = !canNativeFileShare();

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "button";
    copyBtn.textContent = "証明書をコピー";
    copyBtn.disabled = true;

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "button";
    saveBtn.textContent = "画像を保存";
    saveBtn.disabled = true;

    actions.append(xBtn, nativeBtn, copyBtn, saveBtn);
    wrap.append(preview, actions, status);

    let currentBlob = null;
    const render = async nextInfo => {
      const rendered = await renderCertificate(nextInfo || info);
      currentBlob = rendered.blob;
      preview.src = rendered.dataUrl;
      copyBtn.disabled = !currentBlob;
      saveBtn.disabled = !currentBlob;
      status.textContent = canNativeFileShare()
        ? "「画像付きでシェア」で X などに証明書画像を直接送れます。"
        : "「証明書をコピー」または「画像を保存」して X 投稿に添付できます。";
    };

    nativeBtn.onclick = async () => {
      if (!currentBlob) return;
      try {
        const file = new File([currentBlob], "afterclass-certificate.png", { type: "image/png" });
        await navigator.share({
          title: "AFTER CLASS クリア証明書",
          text: `${shareText(info)}\n${SHARE_URL} #AFTERCLASS #放課後ステルス`,
          files: [file],
        });
        status.textContent = "シェア画面を開きました。";
      } catch (err) {
        if (err?.name !== "AbortError") openXShare(info);
      }
    };

    copyBtn.onclick = async () => {
      if (!currentBlob) return;
      try {
        if (!navigator.clipboard || typeof ClipboardItem === "undefined") throw new Error("unsupported");
        await navigator.clipboard.write([new ClipboardItem({ "image/png": currentBlob })]);
        status.textContent = "証明書画像をコピーしました！X の投稿欄にそのまま貼り付けできます。";
      } catch {
        status.textContent = "このブラウザでは画像コピー非対応です。「画像を保存」をお使いください。";
      }
    };

    saveBtn.onclick = () => {
      if (!currentBlob) return;
      const url = URL.createObjectURL(currentBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `afterclass-${info.kind || "clear"}-certificate.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = "証明書画像を保存しました！";
    };

    render(info);
    return { element: wrap, update: render };
  }

  window.AfterClassSocial = {
    SHARE_URL,
    MAX_LEADERBOARD,
    HERO_META,
    getHeroMeta,
    formatRank,
    isOnlineConfigured,
    fetchBoard,
    fetchRankForScore,
    submitScore,
    renderCertificate,
    openXShare,
    createSharePanel,
  };
})();
