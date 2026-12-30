"use strict";

window.GameAds = (() => {
  const config = document.querySelector('meta[name="adsense-h5-client"]');
  const client = config?.content.trim() || "";
  const test = config?.dataset.test === "on";
  const mock = test && !client;
  let ready = false;
  let pending = false;

  function showMockAd(onDone) {
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-labelledby", "mock-ad-title");
    dialog.innerHTML = `
      <h2 id="mock-ad-title">STG テスト広告</h2>
      <p>ステージ間に表示される広告のプレビューです。</p>
      <form method="dialog"><button class="button primary" autofocus>閉じる</button></form>
    `;
    dialog.addEventListener("close", () => {
      dialog.remove();
      onDone();
    }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  if (mock) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button";
    button.textContent = "テスト広告を確認";
    button.addEventListener("click", () => window.GameAds.nextStage(() => button.focus()));
    document.querySelector(".masthead")?.append(button);
    const shell = button.closest(".shell");
    if (shell) {
      const sync = () => { button.hidden = shell.dataset.screen !== "title"; };
      new MutationObserver(sync).observe(shell, { attributeFilter: ["data-screen"] });
      sync();
    }
  }

  if (/^ca-pub-\d{16}$/.test(client) && (location.protocol === "https:" || (test && location.protocol === "http:"))) {
    window.adsbygoogle ||= [];
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.adClient = client;
    script.dataset.adFrequencyHint = "120s";
    if (test) script.dataset.adbreakTest = "on";
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + client;
    window.adsbygoogle.push({ preloadAdBreaks: "on", onReady: () => { ready = true; } });
    document.head.append(script);
  }

  return {
    sound(enabled) {
      if (!ready) return;
      try {
        window.adsbygoogle.push({ sound: enabled ? "on" : "off" });
      } catch {
        // Audio controls also work when the ad API is unavailable.
      }
    },
    nextStage(onDone, pauseAudio) {
      if (pending) return;
      if (mock) {
        pending = true;
        window.GameReactions?.clear();
        pauseAudio?.();
        showMockAd(() => {
          pending = false;
          onDone();
        });
        return;
      }
      if (!ready) return onDone();
      pending = true;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        pending = false;
        clearTimeout(timeout);
        onDone();
      };
      // Fall through if the SDK never starts an ad or invokes its callback.
      const timeout = setTimeout(finish, 1800);
      try {
        window.adsbygoogle.push({
          type: "next",
          name: "between-stages",
          beforeAd: () => {
            if (done) return;
            clearTimeout(timeout);
            window.GameReactions?.clear();
            pauseAudio?.();
          },
          afterAd: finish,
          adBreakDone: finish,
        });
      } catch (error) {
        if (done) throw error;
        finish();
      }
    },
  };
})();
