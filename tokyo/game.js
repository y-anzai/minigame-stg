(() => {
  const R = TokyoRules,
    A = CityArt,
    $ = (s) => document.querySelector(s);
  const key = "tokyo-miniature.v1",
    bookKey = "tokyo-miniature.album";
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  }
  let night = false;
  let s = read(key) || R.create(),
    album = read(bookKey) || [],
    view = 0,
    selected = null,
    storage = true;
  const me = () => s.players[0],
    yen = (n) => n.toLocaleString("ja-JP") + "円";
  const colors = ["#ee6042", "#068ab2", "#9970c1", "#329960"];
  const button = (action, text, cls = "", disabled = false) =>
    '<button data-do="' +
    action +
    '" class="' +
    cls +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    text +
    "</button>";
  const model = (id, l = 1) =>
    '<img alt="" src="' + A.sprite(id, l, false, true) + '">';
  const label = (f) =>
    '<small style="color:' +
    colors[f.line] +
    '">' +
    R.lines[f.line].name +
    "</small>";
  const signed = (n) => (n >= 0 ? "+" : "") + yen(n);
  const badge = (f) =>
    '<span class="trigger ' +
    f.effect +
    '">' +
    f.numbers.join("・") +
    " <span>" +
    R.effects[f.effect] +
    "</span></span>";
  function effectText(p, lot) {
    const f = R.figures[lot.id],
      amount = yen(R.bonus(p, lot));
    const rule = {
      blue: "誰が振っても" + amount + "を獲得",
      green: "自分が振ると" + amount + "を獲得",
      red: "相手が振ると、その相手から最大" + amount + "を獲得",
      purple: "自分が振ると、相手全員からそれぞれ最大" + amount + "を獲得",
    }[f.effect];
    return (
      badge(f) +
      "<p>" +
      rule +
      "。" +
      (f.partner === undefined
        ? ""
        : " " +
          R.figures[f.partner].name +
          "が1棟増えるごとに＋" +
          yen(40 * lot.level) +
          "。") +
      "</p>"
    );
  }
  function die(n) {
    const spots = [
      [],
      [4],
      [0, 8],
      [0, 4, 8],
      [0, 2, 6, 8],
      [0, 2, 4, 6, 8],
      [0, 2, 3, 5, 6, 8],
    ][n];
    return (
      '<span class="die d' +
      n +
      '" aria-label="' +
      n +
      '">' +
      Array.from(
        { length: 9 },
        (_, k) => '<i class="' + (spots.includes(k) ? "pip" : "") + '"></i>',
      ).join("") +
      "</span>"
    );
  }
  function rollSummary(dice) {
    return (
      dice.rolls
        .map(
          (r, i) =>
            "<span>" + R.names[i] + " " + r.faces.map(die).join("") + "</span>",
        )
        .join("") +
      "<b>" +
      signed(dice.net[0]) +
      " ›</b>"
    );
  }
  function diceBreakdown(dice) {
    return (
      dice.rolls
        .map(({ faces, total, events }, i) => {
          return (
            '<section class="breakdown"><h3>' +
            R.names[i] +
            "の番 " +
            faces.map(die).join("") +
            " 合計 " +
            total +
            "</h3>" +
            (events
              .map(
                (e) =>
                  "<div><span>" +
                  R.figures[e.id].name +
                  "<small>" +
                  (e.source === null ? "銀行" : R.names[e.source]) +
                  " → " +
                  R.names[e.owner] +
                  '</small></span><b class="' +
                  (e.source === 0 ? "loss" : e.owner === 0 ? "gain" : "") +
                  '">' +
                  yen(e.paid) +
                  "</b></div>",
              )
              .join("") || "<small>該当する建物なし</small>") +
            "</section>"
          );
        })
        .join("") +
      "<p>収支　" +
      dice.net.map((n, i) => R.names[i] + " " + signed(n)).join(" ／ ") +
      "</p>"
    );
  }
  function forecastTable(p) {
    const max = R.diceCount(p) === 2 ? 12 : 6;
    return (
      '<div class="forecast">' +
      Array.from({ length: max }, (_, k) => {
        const value = R.netForecast(s, k + 1);
        return (
          '<span class="' +
          (value < 0 ? "fee" : value ? "hit" : "") +
          '"><b>' +
          (k + 1) +
          "</b><small>" +
          (value > 0 ? "+" + value : value || "—") +
          "</small></span>"
        );
      }).join("") +
      "</div>"
    );
  }
  function diceGuide() {
    const p = me();
    show(
      "出目と建物の効果",
      "<p>自分が振ったときの収支です。先に相手への利用料を払ってから、建物のボーナスを受け取ります。支払いは各自の所持金が上限です。</p>" +
        forecastTable(p) +
        "<p>出目はサイコロの合計です。街に6棟建てると、1個か2個を選べます。相手もそれぞれ振ります。</p>" +
        [...R.types(p)]
          .map((id) => {
            const f = R.figures[id],
              lots = p.lots.filter((l) => l?.id === id);
            return (
              '<div class="facility"><b>' +
              f.name +
              " ×" +
              lots.length +
              "</b>" +
              effectText(p, lots[0]) +
              (lots.length > 1
                ? "<small>表示は1棟目。各棟のレベルに応じて発動します。</small>"
                : "") +
              "</div>"
            );
          })
          .join("") +
        button("close", "戻る", "primary"),
    );
  }
  function save() {
    album = [...new Set([...album, ...R.types(me())])];
    try {
      localStorage.setItem(key, JSON.stringify(s));
      localStorage.setItem(bookKey, JSON.stringify(album));
    } catch {
      storage = false;
    }
  }
  const dialog = $("dialog");
  function show(title, html) {
    $("#sheet").innerHTML =
      '<div class="title"><h2>' +
      title +
      "</h2>" +
      button("close", "×", "close") +
      "</div>" +
      html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  const ordered = Array.from({ length: 16 }, (_, i) => i).sort(
    (a, b) => (a % 4) + Math.floor(a / 4) - (b % 4) - Math.floor(b / 4),
  );
  function pos(n) {
    const x = n % 4,
      y = Math.floor(n / 4);
    return [420 + (x - y) * 92, 175 + (x + y) * 46];
  }
  const sea = A.sea(),
    tiles = [A.tile(true), A.tile(false)];
  function board() {
    let lights = "";
    const dice = s.dice;
    let base = "",
      fig = "",
      targets = "",
      roofs = "";
    for (const n of ordered) {
      const lot = s.players[view].lots[n],
        [x, y] = pos(n),
        f = lot && R.figures[lot.id];
      const action = ' data-do="lot:' + n + '"';
      base +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')">' +
        tiles[+!!lot] +
        "</g>";
      if (lot) {
        const hits = dice?.rolls
          .flatMap((r) => r.events)
          .filter((e) => e.owner === view && e.n === n);
        const earned = hits?.reduce((sum, e) => sum + e.paid, 0);
        if (earned) {
          lights +=
            '<g class="lit" transform="translate(' +
            x +
            " " +
            (y + 15) +
            ')"><path d="M-48 -5L0 18 48 -5" stroke="#fff59e" stroke-width="6" fill="none"/><rect x="-34" y="-5" width="68" height="27" rx="12" fill="#ffe371"/><text y="16" text-anchor="middle" font-size="22" fill="#543e18">+' +
            earned +
            "</text></g>";
        }
        if (selected === null) {
          const height =
            [137, 86, 62, 84, 27, 94, 98, 33, 34, 106, 33, 63][lot.id] +
            (lot.level - 1) * 10;
          roofs +=
            '<rect x="' +
            (x - 31) +
            '" y="' +
            (y - height) +
            '" width="62" height="' +
            height +
            '" fill="transparent"' +
            action +
            "/>";
        }
        fig +=
          '<image x="' +
          (x - 90) +
          '" y="' +
          (y - 189) +
          '" width="180" height="235" href="' +
          A.sprite(lot.id, lot.level, night) +
          '" style="pointer-events:none"' +
          action +
          "/>";
        fig +=
          '<g pointer-events="none"><rect x="' +
          (x - 20) +
          '" y="' +
          (y + 14) +
          '" width="40" height="17" rx="8" fill="' +
          colors[f.line] +
          '"/><text x="' +
          x +
          '" y="' +
          (y + 27) +
          '" fill="white" text-anchor="middle" font-size="14" font-weight="900">Lv.' +
          lot.level +
          "</text></g>";
      }
      const active = !lot && selected !== null;
      targets +=
        '<g role="button" tabindex="0" aria-label="' +
        (lot ? f.name + " レベル" + lot.level : "空き区画 " + (n + 1)) +
        '" transform="translate(' +
        x +
        " " +
        (y - 3) +
        ')"' +
        action +
        '><path d="M0 -46L92 0 0 46 -92 0Z" fill="transparent" stroke="' +
        (active ? "#fffad0" : "transparent") +
        '" stroke-width="3"/>' +
        (active
          ? '<ellipse rx="22" ry="16" fill="#ff633c"/><path d="M-10 0H10M0 -9V9" stroke="white" stroke-width="5"/>'
          : "") +
        "</g>";
    }
    $("#scene").classList.toggle("night", night);
    $("#light").textContent = night ? "昼景" : "夜景";
    if (night)
      base = base
        .replaceAll("#a8db93", "#4f9a91")
        .replaceAll("#93d588", "#467f84")
        .replaceAll("#f9efd3", "#97a4b0")
        .replaceAll("#567185", "#283952");
    $("#bay").innerHTML =
      '<svg viewBox="0 0 840 555" aria-label="街のボード">' +
      sea +
      '<ellipse cx="425" cy="357" rx="335" ry="149" fill="#13799633"/>' +
      base +
      fig +
      A.harbor(night) +
      lights +
      targets +
      roofs +
      "</svg>";
  }
  function render() {
    save();
    const p = s.players[view],
      mine = !view && !s.done;
    $("#ranks").innerHTML = s.players
      .map((_, i) =>
        button(
          "view:" + i,
          "<b>" +
            R.names[i] +
            "</b><span>" +
            R.score(s, i).toLocaleString() +
            " pt</span>",
          i === view ? "active" : "",
        ),
      )
      .join("");
    board();
    $("#wallet").innerHTML =
      "<div><small>ラウンド</small><strong>" +
      s.round +
      " / 16</strong></div><div><small>" +
      R.names[view] +
      "の所持金</small><strong>" +
      yen(p.cash) +
      "</strong></div><div><small>街の収入</small><strong>+" +
      yen(R.revenue(p)) +
      "</strong></div>";
    $("#hint").textContent = !storage
      ? "保存できません。ブラウザの設定をご確認ください。"
      : view
        ? R.names[view] + "の街を見学中"
        : s.done
          ? "対戦終了"
          : !s.dice
            ? "出目が合うと建物が発動！ 相手の番もチャンス"
            : selected !== null
              ? R.figures[selected].name + "を置く「＋」を選択"
              : s.used
                ? "建設完了！ カードを引くと精算します"
                : "ショップで選ぶか、街の建物をタップして増築";
    if (!mine) {
      $("#panel").innerHTML =
        "<h2>" +
        R.names[view] +
        "の街</h2><p>建物 " +
        p.lots.filter(Boolean).length +
        "棟 ・ " +
        R.types(p).size +
        "種類</p>" +
        R.lines
          .map((l, i) => "<p>" + l.name + "株　" + p.units[i] + "株</p>")
          .join("");
      $("#controls").innerHTML = button(
        view ? "view:0" : "result",
        view ? "自分の街に戻る" : "結果を見る",
        "primary",
      );
      return;
    }
    if (!s.dice) {
      const two = R.diceCount(p) === 2;
      $("#panel").innerHTML =
        '<div class="title"><h2>自分の出目と収支（円）</h2>' +
        button("guide", "効果を見る ›", "guide") +
        "</div>" +
        forecastTable(p) +
        '<div class="facilities">' +
        [...R.types(p)]
          .map((id) => {
            const f = R.figures[id];
            return button(
              "lot:" + p.lots.findIndex((l) => l?.id === id),
              model(id) + badge(f) + "<b>" + f.name + "</b>",
            );
          })
          .join("") +
        "</div>";
      $("#controls").innerHTML =
        '<div class="roll-buttons">' +
        button(
          "roll:1",
          die(1) + (two ? "1個振る" : "サイコロを振る"),
          "primary",
        ) +
        (two
          ? button("roll:2", die(3) + die(4) + "2個振る", "primary double")
          : "") +
        "</div>" +
        '<small class="unlock">' +
        (two
          ? "1個なら1〜6、2個なら合計2〜12"
          : "あと" +
            (6 - p.lots.filter(Boolean).length) +
            "棟でサイコロ2個が解放") +
        "</small>";
      return;
    }
    $("#panel").innerHTML =
      button("details", rollSummary(s.dice), "roll-summary") +
      '<div class="title"><h2>フィギュアショップ</h2>' +
      button("guide", "出目と効果 ›", "guide") +
      '</div><div class="offers">' +
      s.offers
        .map((id) => {
          const f = R.figures[id];
          return button(
            "pick:" + id,
            model(id) +
              badge(f) +
              "<b>" +
              f.name +
              "</b><strong>" +
              yen(f.cost) +
              "</strong><small>" +
              R.lines[f.line].name +
              " +" +
              f.rent +
              "円</small>",
            selected === id ? "chosen" : !album.includes(id) ? "fresh" : "",
            s.used || p.cash < f.cost || p.lots.every(Boolean),
          );
        })
        .join("") +
      "</div>";
    $("#controls").innerHTML =
      '<div class="tools">' +
      button("stock:0", "株取引", "", s.traded) +
      button(
        "rivals",
        s.round < s.nextAd
          ? "誘致 あと" + (s.nextAd - s.round) + "回"
          : "観光客を誘致",
        "",
        s.round < s.nextAd || p.cash < 80,
      ) +
      button("log", "履歴") +
      "</div>" +
      button(
        "end",
        s.used ? "チャンスカードを引く　→" : "建設せずに次へ　→",
        "primary",
      );
  }
  function lotInfo(n) {
    const p = s.players[view],
      lot = p.lots[n];
    if (!lot && selected === null) {
      show(
        "空き区画",
        "<p>ショップでフィギュアを選び、置きたい区画の「＋」をタップします。</p>" +
          button("close", "閉じる", "primary"),
      );
      return;
    }
    const f = R.figures[lot ? lot.id : selected],
      level = lot ? lot.level : 0,
      preview = { lots: p.lots.slice() };
    preview.lots[n] = { id: f.id, level: level + 1 };
    const can = !view && s.dice && !s.done && !s.used && level < 3;
    show(
      f.name,
      '<div class="detail">' +
        model(f.id, can ? level + 1 : level) +
        "<div>" +
        label(f) +
        (!level && !R.types(p).has(f.id) ? "<p>新しい種類 ＋100点</p>" : "") +
        (R.districts(preview).length > R.districts(p).length
          ? "<p>地区コンプリート ＋500点</p>"
          : "") +
        "<h3>" +
        (level
          ? "Lv." + level + "　収入 " + yen(R.income(p, n))
          : "新しく建設") +
        "</h3>" +
        (can
          ? "<p>街の収入 +" +
            yen(R.revenue(preview) - R.revenue(p)) +
            " / 回</p><p>" +
            R.lines[f.line].name +
            "株 +1円</p>"
          : level === 3
            ? "最高レベル"
            : "") +
        "</div></div>" +
        (can && level ? "<small>増築後の効果</small> " : "") +
        effectText(can ? preview : p, can ? preview.lots[n] : lot) +
        (can
          ? button(
              "build:" + n + ":" + f.id,
              yen(f.cost) + "で" + (level ? "増築する" : "購入して配置する"),
              "primary",
              p.cash < f.cost,
            )
          : button("close", "閉じる", "primary")),
    );
  }
  function stock(k, sell = false) {
    const price = R.stockPrice(s, k),
      max = sell
        ? Math.min(99, me().units[k])
        : R.affordableShares(s, k, me().cash);
    show(
      "株取引",
      '<div class="tools">' +
        R.lines
          .map((l, i) =>
            button(
              "stock:" + i,
              l.name + "<br>" + yen(R.stockPrice(s, i)),
              k === i ? "active" : "",
            ),
          )
          .join("") +
        "</div><p>所持金 " +
        yen(me().cash) +
        "　保有 " +
        me().units[k] +
        '株</p><div class="tools">' +
        button("stock:" + k, "買う", sell ? "" : "active") +
        button("sell:" + k, "売る", sell ? "active" : "") +
        "</div>" +
        (max
          ? '<div class="quantity"><input id="qty" type="number" inputmode="numeric" min="1" max="' +
            max +
            '" value="' +
            Math.min(max, 20) +
            '"> 株 ' +
            button("max", "最大 " + max + "株") +
            '</div><input type="range" id="range" min="1" max="' +
            max +
            '" value="' +
            Math.min(max, 20) +
            '"><p id="quote"></p>' +
            button(
              "trade:" + k + ":" + (sell ? -1 : 1),
              sell ? "売却する" : "購入する",
              "primary",
            )
          : "<p>" +
            (sell
              ? "この地区の株を保有していません。"
              : "所持金が足りません。") +
            "</p>") +
        "<p>次の配当見込み " +
        yen(R.dividend(s, 0, k)) +
        "（現在の保有分）</p><small>1ラウンドに1回、最大99株。全員の保有数が20株の境目を越えると株価が1円変わります。</small>",
    );
    if (!max) return;
    const qty = $("#qty"),
      range = $("#range");
    const update = () => {
      const n = Number(qty.value),
        valid = Number.isInteger(n) && n > 0 && n <= max;
      $("#sheet .primary").disabled = !valid;
      if (!valid) {
        $("#quote").textContent = "1〜" + max + "株で入力してください";
        return;
      }
      range.value = n;
      const q = R.quoteTrade(s, k, sell ? -n : n);
      $("#quote").textContent =
        "合計 " + yen(q.total) + "　株価 " + price + " → " + yen(q.nextPrice);
    };
    qty.oninput = update;
    range.oninput = () => {
      qty.value = range.value;
      update();
    };
    update();
  }
  function result() {
    const list = s.players
      .map((_, i) => ({ i, v: R.score(s, i) }))
      .sort((a, b) => b.v - a.v);
    show(
      list[0].i === 0
        ? "あなたの街が優勝！"
        : R.names[list[0].i] + "の街が優勝",
      list
        .map(
          ({ i, v }) =>
            "<h3>" +
            (list.findIndex((x) => x.v === v) + 1) +
            "位　" +
            R.names[i] +
            "　" +
            v.toLocaleString() +
            " pt</h3>",
        )
        .join("") +
        "<p>所持金＋株の売却額＋建設・増築費＋建物の種類数×100点＋全3種類がそろった地区数×500点</p>" +
        button("reset", "次の対戦へ", "primary") +
        button("close", "街を見る"),
    );
  }
  function report() {
    const r = s.report;
    show(
      "チャンスカード",
      '<div class="card"><small>ROUND ' +
        r.round +
        "</small><h2>" +
        r.title +
        "</h2><p>" +
        r.text +
        "</p></div>" +
        (r.dice
          ? "<details><summary>サイコロの収支　" +
            signed(r.dice.net[0]) +
            "（受取済み）</summary>" +
            diceBreakdown(r.dice) +
            "</details>"
          : "") +
        "<p>精算額（配当・誘致込み）　+" +
        yen(r.gain) +
        "</p>" +
        (s.festival
          ? "<p>" +
            R.names[s.festival.host] +
            "のフェスで" +
            R.names[s.festival.rival] +
            "から" +
            yen(s.festival.amount) +
            "分の観光客が移動</p>"
          : "") +
        "<p>カード適用後の所持金　" +
        yen(me().cash) +
        "</p>" +
        button("next", s.done ? "結果を見る" : "次のラウンドへ", "primary"),
    );
  }
  function finishRound() {
    selected = null;
    if (R.end(s) === false) return;
    render();
    report();
  }
  function action(value) {
    const [op, ...args] = value.split(":"),
      [n, id] = args.map(Number);
    switch (op) {
      case "close":
      case "next":
        dialog.close();
        if (s.report) {
          delete s.report;
          save();
          if (s.done) result();
        }
        return;
      case "guide":
        return diceGuide();
      case "details":
        return show(
          "サイコロの収支",
          diceBreakdown(s.dice) + button("close", "街に戻る", "primary"),
        );
      case "roll":
        if (!R.roll(s, n)) return;
        render();
        $("#panel .roll-summary").classList.add("just-rolled");
        return;
      case "light":
        night = !night;
        board();
        return;
      case "view":
        view = n;
        selected = null;
        break;
      case "pick":
        selected = selected === n ? null : n;
        break;
      case "lot":
        return lotInfo(n);
      case "build":
        if (R.build(s, 0, n, id)) {
          selected = null;
          dialog.close();
        }
        break;
      case "stock":
      case "sell":
        return stock(n, op === "sell");
      case "max":
        $("#qty").value = $("#qty").max;
        return $("#qty").oninput();
      case "trade":
        if (R.trade(s, 0, n, id * Number($("#qty").value))) dialog.close();
        break;
      case "rivals":
        return show(
          "観光客を誘致",
          "<p>80円で相手の街に広告を出し、今ラウンドの収入の25%を受け取ります。次の2ラウンドは誘致できません。</p>" +
            [1, 2]
              .map((i) =>
                button(
                  "block:" + i,
                  R.names[i] +
                    "の街から誘致　現在の見込み " +
                    yen(Math.floor(R.revenue(s.players[i]) / 4)),
                  "primary",
                ),
              )
              .join(""),
        );
      case "block":
        R.block(s, n);
        dialog.close();
        break;
      case "end":
        if (!s.used)
          return show(
            "建設を見送りますか？",
            "<p>チャンスカードを引くと、このラウンドの株取引と誘致も終了します。</p>" +
              button("confirm", "カードを引く", "primary") +
              button("close", "戻る"),
          );
        return finishRound();
      case "confirm":
        return finishRound();
      case "log":
        return show(
          "街の履歴",
          s.log.map((t) => "<p>" + t + "</p>").join("") ||
            "<p>建設や取引の記録がここに表示されます。</p>",
        );
      case "album":
        return show(
          "フィギュア図鑑　" + album.length + " / 12",
          "<p>図鑑は次の対戦にも残ります。この街で同じ地区の3種類をそろえると＋500点。</p><p>達成地区　" +
            (R.districts(me())
              .map((l) => l.name)
              .join("・") || "なし") +
            '</p><div class="offers album">' +
            R.figures
              .map(
                (f) =>
                  '<div class="' +
                  (album.includes(f.id) ? "" : "locked") +
                  '">' +
                  model(f.id) +
                  badge(f) +
                  "<b>" +
                  f.name +
                  "</b><small>" +
                  (R.types(me()).has(f.id)
                    ? "配置済み"
                    : album.includes(f.id)
                      ? "収集済み"
                      : "未収集") +
                  "</small></div>",
              )
              .join("") +
            "</div>",
        );
      case "help":
        return show(
          "遊び方",
          "<h3>16ラウンドで街の得点を競おう</h3><p>まず全員が順番にサイコロを振ります。建物の数字と出目が合うと、通常の収入に加えてボーナスが発生します。青は誰の番でも、緑は自分の番に収入が入ります。赤は出目を出した相手から、紫は自分の番に相手全員から集金します。</p><p>6棟でサイコロ2個が解放され、合計で7以上も狙えます。ショップで買った建物は次のラウンドから出目に反応します。</p><p>毎回、ショップの1棟を空き区画に置くか、街の建物を選んで最大Lv.3まで増築できます。上の名前で相手の街も見られます。</p><p>辺を接する建物1棟につき、同じ地区なら＋12円、別の地区なら＋4円。基本収入と合計してレベルを掛けます。</p><p>株取引は毎回1回、観光客の誘致は3ラウンドに1回。5・10・15ラウンドには相手がフェスを開き、主催者以外で収入の多い街から収入の15%を獲得します。建設・増築で地区の株価が1円上がります。4ラウンドごとに各地区の収入の25%を持ち株に応じて配当します。</p><p>カードを引くと相手も行動し、収入・配当、カードの順に精算します。</p><h3>得点</h3><p>所持金＋株の売却額＋建設・増築費＋街にある建物1種類につき100点。同じ地区の3種類をそろえると、さらに500点です。進行はこのブラウザに自動保存します。</p>" +
            button("restart", "新しい対戦"),
        );
      case "restart":
        return show(
          "新しい対戦",
          "<p>現在の対戦を終了します。図鑑は残ります。</p>" +
            button("reset", "最初から遊ぶ", "primary") +
            button("close", "戻る"),
        );
      case "reset":
        s = R.create();
        selected = null;
        view = 0;
        dialog.close();
        break;
      case "result":
        return result();
    }
    render();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-do]");
    if (b && !b.disabled) action(b.dataset.do);
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("g[data-do]") && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      action(e.target.dataset.do);
    }
  });
  dialog.oncancel = (e) => {
    e.preventDefault();
    action("close");
  };
  render();
  if (s.report) report();
  else if (s.done) result();
})();
