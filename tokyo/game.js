(() => {
  const {
    lines, board, people, rounds, workCost, tradeLimit, dividendInterval, sharesPerStep,
    create, migrate, dividend, rent, assets, stockPrice, quoteTrade, affordableShares, arrive, purchase, manage, cpu,
  } = TokyoRules;
  const $ = id => document.getElementById(id);
  const money = value => value.toLocaleString("ja-JP") + "円";
  const saveKey = "tokyo-property-tour.v1";
  const dialog = $("dialog");
  const actionTitle = $("action-title");
  let state = create();
  let timer;
  let dialogMode;
  let restored = false;

  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    if (saved?.players?.length === people.length && saved.properties?.length === board.length
        && saved.market?.length === lines.length && saved.log?.length
        && ["roll", "buy", "manage", "transfer", "finished"].includes(saved.phase)) {
      state = migrate(saved);
      restored = true;
    }
  } catch {}

  const ring = [
    ...Array.from({ length: 7 }, (_, i) => [1, i + 1]),
    ...Array.from({ length: 6 }, (_, i) => [i + 2, 7]),
    ...Array.from({ length: 6 }, (_, i) => [7, 6 - i]),
    ...Array.from({ length: 5 }, (_, i) => [6 - i, 1]),
  ];
  const symbols = { start: "始", transfer: "乗", festival: "祭", event: "報" };
  const tiles = board.map((tile, i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "tile " + tile.type;
    el.style.gridArea = ring[i].join(" / ");
    if (tile.type === "shop") el.style.setProperty("--line", lines[tile.line].color);
    el.innerHTML = `<span class="tile-name">${tile.name}</span><span class="tile-detail"></span><span class="tokens" aria-hidden="true"></span>`;
    el.addEventListener("click", () => showTile(i));
    $("board").append(el);
    return el;
  });
  $("legend").innerHTML = lines.map(line => `<span style="--line:${line.color}">${line.name}</span>`).join("");

  function showDialog(mode, title, contents) {
    dialogMode = mode;
    $("dialog-title").textContent = title;
    $("dialog-body").innerHTML = contents;
    $("dialog-cancel").textContent = mode === "reset" ? "対戦に戻る" : "閉じる";
    $("dialog-reset").hidden = mode !== "reset";
    dialog.showModal();
  }

  function showTile(i) {
    const tile = board[i];
    const prop = state.properties[i];
    if (!prop) {
      const descriptions = {
        start: "通過するたびに一周ボーナスが入ります。",
        event: "抽選で選ばれた沿線の株価が上下します。",
        transfer: "1マス先と2マス先のどちらへ進むか選べます。",
        festival: "臨時収入として80円を受け取ります。",
      };
      showDialog("tile", tile.name, `<p>${descriptions[tile.type]}</p>`);
      return;
    }
    showDialog("tile", tile.name, `<p>${tile.business} · ${lines[tile.line].name}</p>
      <dl><dt>所有者</dt><dd>${prop.owner === null ? "空き物件" : people[prop.owner].name + " · Lv." + prop.level}</dd>
      <dt>購入価格</dt><dd>${money(tile.price)}</dd><dt>利用料</dt><dd>${money(rent(state, i))}</dd></dl>`);
  }

  $("help-open").onclick = () => showDialog("help", "遊び方", `<ol>
    <li>サイコロを振って進みます。空き物件は到着したときに購入できます。</li>
    <li>ライバルの物件に止まると利用料を払います。同じ沿線に物件を集めると利用料が上がります。</li>
    <li>移動後は物件を1件改装するか、株券を最大${tradeLimit}株売買できます。物件の購入や改装でその沿線の株価が上がります。</li>
    <li>沿線の保有株数が全員合わせて${sharesPerStep}株の区切りをまたぐたびに、株価が1円動きます。株価の下限は5円です。買いが増えると上がり、売りが増えると下がります。</li>
    <li>${dividendInterval}ラウンドごとに、沿線で発生した利用料の25%を保有株数に応じて株主に配当します。</li>
    <li>${rounds}ラウンド終了時に現金・物件・株券の売却額を合わせた総資産が最も多い人の勝ちです。</li>
  </ol><p>すべての金額はゲーム内の値です。</p>`);
  $("reset-open").onclick = () => showDialog("reset", "新しい対戦", "<p>進行中の対戦を終了し、東京駅からやり直します。</p>");
  $("dialog-reset").onclick = () => {
    if (dialogMode !== "reset") return;
    state = create();
    update();
  };

  const button = (label, action, value = "", type = "") =>
    `<button type="button" class="${type}" data-action="${action}" data-value="${value}">${label}</button>`;

  function renderAction() {
    const index = state.players[state.active].pos;
    const tile = board[index];
    const player = state.players[0];
    const finished = state.phase === "finished";
    const human = state.active === 0;
    let title = "";
    let detail = "";
    let controls = "";
    $("action-context").textContent = finished ? "対戦結果" : tile.name + " · " + tile.business;
    $("dice").hidden = state.dice === null || finished;
    $("dice").textContent = state.dice ?? "";
    if (finished) {
      const scores = people.map((person, i) => ({ name: person.name, total: assets(state, i) })).sort((a, b) => b.total - a.total);
      const winners = scores.filter(score => score.total === scores[0].total);
      title = winners.map(score => score.name).join("・") + "の勝ち";
      detail = "トップの総資産 " + money(scores[0].total);
      controls = button("もう一度遊ぶ", "restart", "", "primary");
    } else if (!human) {
      title = people[state.active].name + "の番";
      detail = state.log[0];
    } else if (state.phase === "roll") {
      title = "サイコロを振ろう";
      detail = state.log[0];
      controls = button("サイコロを振る", "roll", "", "primary");
    } else if (state.phase === "transfer") {
      title = "乗り換え先を選ぶ";
      detail = "止まったマスの効果が発生します。";
      controls = [1, 2].map(steps => button(steps + "マス先 · " + board[index + steps].name, "transfer", steps, "primary")).join("");
    } else if (state.phase === "buy") {
      title = "この物件を買いますか？";
      detail = "購入価格 " + money(tile.price) + " ／ 利用料 " + money(rent(state, index));
      controls = button("物件を買う", "buy", "", "primary") + button("見送る", "skip");
    } else {
      title = "投資・改装";
      detail = "株券の売買か物件の改装を1回選べます。";
      const market = lines.map((line, i) => `<option value="${i}">
          ${line.name} · ${money(stockPrice(state, i))}/株 · ${player.units[i]}株保有
        </option>`).join("");
      const upgrade = state.properties.flatMap((prop, i) => prop?.owner === 0 && prop.level < 3
        ? [`<option value="${i}">${board[i].name} · Lv.${prop.level} → ${prop.level + 1}</option>`] : []);
      controls = `<details class="investment"><summary>株券を売買する</summary>
          <div class="trade-fields">
            <label>沿線<select id="trade-line">${market}</select></label>
            <label>株数<input id="trade-quantity" type="number" inputmode="numeric" min="1" max="${tradeLimit}" step="1" value="1"></label>
          </div>
          <p class="trade-summary" id="trade-summary" aria-live="polite"></p>
          <div class="trade-buttons">${button("株券を買う", "invest")}${button("株券を売る", "sell")}</div></details>
        ${upgrade.length ? `<div class="upgrade"><select id="upgrade-tile" aria-label="改装する物件">${upgrade.join("")}</select>
          <button type="button" data-action="upgrade" ${player.cash < workCost ? "disabled" : ""}>改装 · ${money(workCost)}</button></div>` : ""}
        ${button("ターンを終える", "pass", "", "primary")}`;
    }
    actionTitle.textContent = title;
    $("action-detail").textContent = detail;
    $("actions").innerHTML = controls;
    if ($("trade-line")) {
      $("trade-line").onchange = updateTrade;
      $("trade-quantity").oninput = updateTrade;
      updateTrade();
    }
  }

  function updateTrade() {
    const line = Number($("trade-line").value);
    const quantity = $("trade-quantity").valueAsNumber;
    const player = state.players[0];
    const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= tradeLimit;
    const buy = valid ? quoteTrade(state, line, quantity) : null;
    const sell = valid && player.units[line] >= quantity ? quoteTrade(state, line, -quantity) : null;
    $("actions").querySelector('[data-action="invest"]').disabled = !buy || player.cash < buy.total;
    $("actions").querySelector('[data-action="sell"]').disabled = !sell;
    const current = dividend(state, 0, line);
    const buyable = affordableShares(state, line, player.cash);
    const settlement = Math.ceil(state.round / dividendInterval) * dividendInterval;
    if (!valid) {
      $("trade-summary").textContent = "1〜" + tradeLimit + "株の範囲で入力してください。";
      return;
    }
    const entries = [
      "現在の株価 " + money(stockPrice(state, line)) + " · 購入可能 " + buyable + "株",
      "購入額 " + money(buy.total) + " → 株価 " + money(buy.nextPrice),
      sell ? "売却額 " + money(sell.total) + " → 株価 " + money(sell.nextPrice) : "",
      "第" + settlement + "ラウンドの配当見込 " + money(current),
    ];
    $("trade-summary").replaceChildren(...entries.filter(Boolean).map(text => {
      const row = document.createElement("span");
      row.textContent = text;
      return row;
    }));
  }

  function render() {
    state.properties.forEach((prop, i) => {
      const tile = board[i];
      const el = tiles[i];
      const owner = prop?.owner;
      const tokens = people.flatMap((person, p) => state.players[p].pos === i
        ? [`<span class="token" style="--player:${person.color}">${person.mark}</span>`] : []);
      el.classList.toggle("current", state.players[state.active].pos === i);
      el.style.setProperty("--owner", owner == null ? "transparent" : people[owner].color);
      el.querySelector(".tile-detail").textContent = prop
        ? (owner === null ? tile.price + "円" : "Lv." + prop.level + " · " + rent(state, i) + "円")
        : symbols[tile.type];
      const tokenRow = el.querySelector(".tokens");
      const nextTokens = tokens.join("");
      if (tokenRow.dataset.rendered !== nextTokens) {
        tokenRow.innerHTML = nextTokens;
        tokenRow.dataset.rendered = nextTokens;
      }
      el.setAttribute("aria-label", tile.name + " " + tile.business
        + (prop ? (owner === null ? " 空き物件 " + money(tile.price) : " " + people[owner].name + "の物件") : ""));
    });
    $("round").textContent = "ラウンド " + state.round + " / " + rounds;
    $("turn").textContent = state.phase === "finished" ? "終了" : people[state.active].name + "の番";
    $("turn").style.color = state.phase === "finished" ? "" : people[state.active].color;
    $("scoreboard").innerHTML = people.map((p, i) => `<div class="player" style="--player:${p.color}" ${state.active === i && state.phase !== "finished" ? 'aria-current="true"' : ""}>
      <span class="player-name"><i aria-hidden="true"></i>${p.name}</span>
      <strong>${money(assets(state, i))}</strong><small>現金 ${money(state.players[i].cash)}</small></div>`).join("");
    $("history").replaceChildren(...state.log.map(message => {
      const li = document.createElement("li");
      li.textContent = message;
      return li;
    }));
    renderAction();
    $("announcement").textContent = state.phase === "finished" ? actionTitle.textContent : state.log[0];
  }

  function update() {
    clearTimeout(timer);
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
      $("save-note").textContent = restored ? "保存した対戦を再開しました" : "このブラウザに自動保存";
    } catch {
      $("save-note").textContent = "自動保存を利用できません";
    }
    restored = false;
    render();
    if (state.active !== 0 && state.phase !== "finished") {
      timer = setTimeout(() => {
        if (cpu(state)) update();
      }, state.phase === "roll" ? 600 : 430);
    }
  }

  $("actions").onclick = event => {
    const target = event.target.closest("button[data-action]");
    if (!target || target.disabled) return;
    const { action, value } = target.dataset;
    if (action === "restart" && state.phase === "finished") {
      state = create();
    } else {
      if (state.active !== 0) return;
      if (action === "roll" && state.phase === "roll") arrive(state, 1 + Math.floor(Math.random() * 6));
      else if (action === "transfer" && state.phase === "transfer") arrive(state, Number(value));
      else if (action === "buy" || action === "skip") purchase(state, action === "buy");
      else if (action === "invest" || action === "sell") {
        if (!manage(state, action, Number($("trade-line").value), $("trade-quantity").valueAsNumber)) return;
      } else manage(state, action, Number(action === "upgrade" ? $("upgrade-tile").value : value));
    }
    const restoreFocus = document.activeElement === target && event.detail === 0;
    update();
    if (restoreFocus) {
      actionTitle.tabIndex = -1;
      actionTitle.focus({ preventScroll: true });
    }
  };
  update();
})();
