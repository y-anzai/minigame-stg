(() => {
  "use strict";

  const containerId = ""; // GTM-…
  if (location.origin !== "https://minigame.apli.me" || !containerId) return;

  const storageKey = "minigame-analytics-consent";
  const privacyUrl = new URL("privacy.html", document.currentScript.src);
  const dataLayer = window.dataLayer = window.dataLayer || [];
  const gtag = window.gtag = function () { dataLayer.push(arguments); };
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  let choice;
  try { choice = localStorage.getItem(storageKey); } catch { /* Storage may be blocked. */ }
  let loaded = false;

  function loadAnalytics() {
    gtag("consent", "update", { analytics_storage: "granted" });
    if (loaded) return;
    loaded = true;

    dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
    document.head.append(script);
  }

  window.MinigameAnalytics = {
    trackStage(event, gameId, stageNumber, { round = null, difficulty = "normal", elapsed = null } = {}) {
      if (choice !== "granted") return;
      dataLayer.push({
        event,
        game_id: gameId,
        stage_number: stageNumber,
        round_number: round,
        difficulty,
        duration_seconds: elapsed === null ? null : Math.round(elapsed),
      });
    },
  };

  const settings = document.getElementById("analytics-settings");
  const status = document.getElementById("analytics-consent-status");
  if (settings) settings.hidden = false;

  let notice;
  function updateControls() {
    if (status) {
      status.textContent = choice === "granted" ? "利用状況の計測を許可しています。"
        : choice === "denied" ? "利用状況の計測を許可していません。" : "利用状況の計測を選択できます。";
    }
    if (choice === "granted" || choice === "denied") notice?.remove();
  }

  function setChoice(value) {
    choice = value;
    if (choice === "granted") loadAnalytics();
    else if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
    updateControls();
  }

  function choose(value) {
    try { localStorage.setItem(storageKey, value); } catch { /* Keep the choice for this page. */ }
    setChoice(value);
  }

  settings?.addEventListener("click", (event) => {
    const value = event.target.closest("[data-analytics-consent]")?.dataset.analyticsConsent;
    if (value) choose(value);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) setChoice(event.newValue);
  });

  if (choice === "granted") loadAnalytics();
  updateControls();
  if (settings || choice === "granted" || choice === "denied") return;

  notice = document.createElement("aside");
  notice.setAttribute("aria-label", "利用状況の計測");
  notice.style.cssText = "position:fixed;z-index:1000;bottom:max(12px,env(safe-area-inset-bottom));right:12px;width:min(330px,calc(100% - 24px));padding:14px;background:#252030;color:#f4eef8;border:1px solid #725e8d;border-radius:12px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 4px 24px #0008";
  const message = document.createElement("p");
  message.style.margin = "0 0 10px";
  message.textContent = "遊びやすさの改善のため、ページの閲覧やゲームの進行を計測してもよいですか？";
  const controls = document.createElement("div");
  controls.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center";
  for (const [value, label] of [["denied", "許可しない"], ["granted", "許可する"]]) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.cssText = "min-height:44px;padding:4px 10px;color:#f4eef8;background:#373044;border:1px solid #8d7ba4;border-radius:6px;font:inherit;cursor:pointer";
    button.textContent = label;
    button.addEventListener("click", () => choose(value));
    controls.append(button);
  }
  const details = document.createElement("a");
  details.href = privacyUrl.href;
  details.style.color = "#e3cfff";
  details.textContent = "プライバシー";
  controls.append(details);
  notice.append(message, controls);
  document.body.append(notice);
})();
