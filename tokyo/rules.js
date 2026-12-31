(() => {
  const lines = [
    { name: "都心", initialPrice: 20, color: "#f1aa70" },
    { name: "湾岸", initialPrice: 14, color: "#64ddc7" },
    { name: "下町", initialPrice: 10, color: "#a7bcff" },
    { name: "西東京", initialPrice: 16, color: "#f3a2bb" },
  ];
  const people = [
    { name: "あなた", color: "#63e8cb", mark: "自" },
    { name: "ミナ", color: "#ffc57f", mark: "ミ" },
    { name: "レン", color: "#f4a8cf", mark: "レ" },
  ];
  const rounds = 16;
  const tradeLimit = 99;
  const sharesPerStep = 20;
  const minimumPrice = 5;
  const dividendInterval = 4;

  function sharesHeld(state, line) {
    return state.players.reduce(
      (total, player) => total + player.units[line],
      0,
    );
  }

  function rawPrice(state, line, shares) {
    return (
      state.market[line] +
      Math.floor(shares / sharesPerStep) -
      Math.floor(state.openingShares[line] / sharesPerStep)
    );
  }

  function stockPrice(state, line) {
    return Math.max(
      minimumPrice,
      rawPrice(state, line, sharesHeld(state, line)),
    );
  }

  function changeMarket(state, line, change) {
    const current = rawPrice(state, line, sharesHeld(state, line));
    const next = Math.max(
      minimumPrice,
      Math.max(minimumPrice, current) + change,
    );
    state.market[line] += next - current;
    return next;
  }

  function quoteTrade(state, line, shares) {
    const held = sharesHeld(state, line);
    const after = held + shares;
    let total = 0;
    // Trades on either side of the same price step use the same execution price.
    for (
      let position = Math.min(held, after);
      position < Math.max(held, after);
      position++
    ) {
      total += Math.max(minimumPrice, rawPrice(state, line, position));
    }
    return {
      total,
      nextPrice: Math.max(minimumPrice, rawPrice(state, line, after)),
    };
  }

  function affordableShares(state, line, cash, limit = tradeLimit) {
    const held = sharesHeld(state, line);
    let quantity = 0;
    while (quantity < limit) {
      const price = Math.max(
        minimumPrice,
        rawPrice(state, line, held + quantity),
      );
      if (cash < price) break;
      cash -= price;
      quantity++;
    }
    return quantity;
  }

  function dividend(state, owner, line) {
    const totalShares = sharesHeld(state, line);
    if (totalShares === 0) return 0;
    const pool = Math.floor(state.lineRent[line] / 4);
    return Math.floor((pool * state.players[owner].units[line]) / totalShares);
  }

  function payDividends(state) {
    people.forEach((person, i) => {
      const payout = lines.reduce(
        (total, _, line) => total + dividend(state, i, line),
        0,
      );
      if (payout > 0) {
        state.players[i].cash += payout;
        record(state, person.name + "の配当金 +" + payout + "円");
      }
    });
    state.lineRent.fill(0);
  }

  const figures = [
    ["芝公園タワー", 0, 410, 53],
    ["丸の内オフィス", 0, 260, 35],
    ["銀座百貨店", 0, 320, 43],
    ["お台場観覧車", 1, 370, 49],
    ["豊洲市場", 1, 210, 29],
    ["晴海灯台", 1, 170, 24],
    ["浅草五重塔", 2, 350, 47],
    ["谷中商店街", 2, 180, 25],
    ["上野の桜庭園", 2, 140, 20],
    ["新宿ツインビル", 3, 390, 51],
    ["吉祥寺カフェ", 3, 160, 23],
    ["原宿劇場", 3, 230, 32],
  ].map(([name, line, cost, rent], id) => ({ id, name, line, cost, rent }));
  // Dice payouts are additional to the steady rent and do not dilute dividends.
  const effects = {
    blue: "全員の番",
    green: "自分の番",
    red: "相手の番",
    purple: "全員から",
  };
  const triggers = [
    [[7, 8], "purple", 115], // 芝公園タワー
    [[4, 5], "green", 110, 10],
    [[8, 9], "red", 100],
    [[6, 7], "green", 170, 5],
    [[2, 3], "blue", 42],
    [[9, 10, 11], "blue", 74],
    [[6], "purple", 85],
    [[3, 4], "green", 80, 4],
    [[1, 2], "blue", 32],
    [[10, 11, 12], "green", 300, 1],
    [[3, 5], "red", 44],
    [[5, 6], "green", 95, 10],
  ];
  figures.forEach((f, i) => {
    const [numbers, effect, bonus, partner] = triggers[i];
    Object.assign(f, { numbers, effect, bonus, partner });
  });
  function diceCount(p) {
    return p.lots.filter(Boolean).length >= 6 ? 2 : 1;
  }
  function bonus(p, lot) {
    const f = figures[lot.id];
    const pairs = p.lots.filter(
      (other) => other && other.id === f.partner,
    ).length;
    return (f.bonus + 40 * pairs) * lot.level;
  }
  function triggersOn(f, own, total) {
    return (
      f.numbers.includes(total) &&
      (f.effect === "blue" || (own ? f.effect !== "red" : f.effect === "red"))
    );
  }
  // Gross income estimate for comparing possible CPU builds.
  function forecast(p, total) {
    return p.lots.reduce((sum, lot) => {
      if (!lot || !triggersOn(figures[lot.id], true, total)) return sum;
      return (
        sum + bonus(p, lot) * (figures[lot.id].effect === "purple" ? 2 : 1)
      );
    }, 0);
  }
  function expected(p, count) {
    let sum = 0;
    for (let n = count; n <= 6 * count; n++) {
      const combinations = count === 1 ? 1 : 6 - Math.abs(7 - n);
      sum += combinations * forecast(p, n);
    }
    return sum / (count === 1 ? 6 : 36);
  }
  function settleDice(players, i, total) {
    const events = [];
    // The roller first pays visiting fees. All transfers are capped by available cash.
    for (const kind of ["red", "blue", "green", "purple"]) {
      players.forEach((city, owner) => {
        city.lots.forEach((lot, n) => {
          if (!lot) return;
          const f = figures[lot.id];
          if (f.effect !== kind || !triggersOn(f, i === owner, total)) return;
          const value = bonus(city, lot);
          const sources =
            kind === "red"
              ? [i]
              : kind === "purple"
                ? [0, 1, 2].filter((j) => j !== owner)
                : [null];
          for (const source of sources) {
            const paid =
              source === null ? value : Math.min(value, players[source].cash);
            if (source !== null) players[source].cash -= paid;
            city.cash += paid;
            events.push({ owner, n, id: f.id, source, paid });
          }
        });
      });
    }
    return events;
  }
  function netForecast(s, total) {
    const players = s.players.map(({ cash, lots }) => ({ cash, lots }));
    settleDice(players, 0, total);
    return players[0].cash - s.players[0].cash;
  }
  function roll(s, count, random = Math.random) {
    if (
      s.done ||
      s.report ||
      s.dice ||
      ![1, 2].includes(count) ||
      count > diceCount(s.players[0])
    )
      return false;
    const before = s.players.map((p) => p.cash);
    const rolls = s.players.map((p, i) => {
      const number =
        i === 0
          ? count
          : diceCount(p) === 2 && expected(p, 2) > expected(p, 1)
            ? 2
            : 1;
      const faces = Array.from(
        { length: number },
        () => 1 + Math.floor(random() * 6),
      );
      const total = faces.reduce((a, b) => a + b, 0);
      const events = settleDice(s.players, i, total);
      return { faces, total, events };
    });
    const net = s.players.map((p, i) => p.cash - before[i]);
    s.dice = { rolls, net };
    record(
      s,
      "出目 " +
        rolls.map((r, i) => names[i] + " " + r.total).join("・") +
        "　あなたの収支 " +
        (net[0] >= 0 ? "+" : "") +
        net[0] +
        "円",
    );
    return true;
  }
  const names = people.map((p) => p.name);
  function record(s, msg) {
    s.log.unshift(msg);
    s.log.length = Math.min(60, s.log.length);
  }
  function create() {
    const s = {
      round: 1,
      players: names.map(() => {
        const lots = Array(16).fill(null);
        [1, 6, 8, 10].forEach(
          (n, j) => (lots[[1, 4, 6, 10][j]] = { id: n, level: 1 }),
        );
        return { cash: 1200, lots, units: [0, 0, 0, 0], blocked: false };
      }),
      market: lines.map((l) => l.initialPrice),
      openingShares: [0, 0, 0, 0],
      lineRent: [0, 0, 0, 0],
      log: [],
      offers: [0, 3, 7],
      used: false,
      traded: false,
      nextAd: 1,
      done: false,
    };
    return s;
  }
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  function neighbors(n) {
    return [n - 4, n + 4, n % 4 ? n - 1 : -1, n % 4 < 3 ? n + 1 : -1].filter(
      (k) => k >= 0 && k < 16,
    );
  }
  function income(p, n) {
    const lot = p.lots[n];
    if (!lot) return 0;
    const f = figures[lot.id];
    return (
      lot.level *
      (f.rent +
        neighbors(n).reduce((v, k) => {
          const other = p.lots[k];
          return v + (!other ? 0 : figures[other.id].line === f.line ? 12 : 4);
        }, 0))
    );
  }
  const revenue = (p) => p.lots.reduce((v, _, n) => v + income(p, n), 0);
  const types = (p) => new Set(p.lots.filter(Boolean).map((l) => l.id));
  function districts(p) {
    const owned = types(p);
    return lines.filter((_, k) =>
      figures.filter((f) => f.line === k).every((f) => owned.has(f.id)),
    );
  }
  function score(s, i) {
    const p = s.players[i];
    return (
      p.cash +
      p.units.reduce((v, q, k) => v + quoteTrade(s, k, -q).total, 0) +
      p.lots.reduce((v, l) => v + (l ? figures[l.id].cost * l.level : 0), 0) +
      types(p).size * 100 +
      districts(p).length * 500
    );
  }
  function trade(s, i, k, q) {
    const p = s.players[i];
    if (
      s.done ||
      !s.dice ||
      s.report ||
      (!i && s.traded) ||
      !lines[k] ||
      !Number.isInteger(q) ||
      !q ||
      Math.abs(q) > 99 ||
      p.units[k] + q < 0
    )
      return false;
    const cost = Math.sign(q) * quoteTrade(s, k, q).total;
    if (cost > p.cash) return false;
    p.cash -= cost;
    p.units[k] += q;
    if (!i) s.traded = true;
    record(
      s,
      names[i] +
        "が" +
        lines[k].name +
        "株を" +
        Math.abs(q) +
        "株" +
        (q > 0 ? "購入" : "売却"),
    );
    return true;
  }
  function build(s, i, n, id) {
    const p = s.players[i],
      lot = p.lots[n],
      f = figures[id];
    if (
      s.done ||
      !s.dice ||
      s.report ||
      (!i && s.used) ||
      !Number.isInteger(n) ||
      n < 0 ||
      n >= 16 ||
      !f ||
      p.cash < f.cost
    )
      return false;
    if (lot ? lot.id !== id || lot.level >= 3 : !s.offers.includes(id))
      return false;
    p.cash -= f.cost;
    p.lots[n] = { id, level: (lot?.level || 0) + 1 };
    changeMarket(s, f.line, 1);
    if (!i) s.used = true;
    record(
      s,
      names[i] +
        "が" +
        f.name +
        "を" +
        (lot ? "増築" : "建設") +
        "。" +
        lines[f.line].name +
        "株 +1円",
    );
    return true;
  }
  function block(s, i) {
    if (
      s.done ||
      !s.dice ||
      s.report ||
      s.round < s.nextAd ||
      ![1, 2].includes(i) ||
      s.players[0].cash < 80
    )
      return false;
    s.players[0].cash -= 80;
    s.players[i].blocked = true;
    s.nextAd = s.round + 3;
    record(s, names[i] + "の街から観光客を誘致");
    return true;
  }
  function chance(
    s,
    id = Math.floor(Math.random() * 12),
    target = pick([1, 2]),
  ) {
    const me = s.players[0],
      rival = s.players[target],
      name = names[target];
    const cash = (p, v) => (p.cash = Math.max(0, p.cash + v));
    const all = (fn) => s.players.forEach(fn);
    const k = pick([0, 1, 2, 3]);
    const gift = pick(me.lots.filter((l) => l && l.level < 3));
    const cards = [
      ["都市開発助成金", "あなたに300円", () => cash(me, 300)],
      ["東京湾花火大会", "全員に200円", () => all((p) => cash(p, 200))],
      [
        "観光特集",
        "あなたに建物1棟につき35円",
        () => cash(me, typesCount(me) * 35),
      ],
      [
        "再開発決定",
        lines[k].name + "株が3円上昇",
        () => changeMarket(s, k, 3),
      ],
      ["臨時収入", "あなたに180円", () => cash(me, 180)],
      [
        "商店街のお祭り",
        "全員に街の収入の半額",
        () => all((p) => cash(p, Math.floor(revenue(p) / 2))),
      ],
      [
        "街並み大賞",
        "あなたに街にある建物の種類数×30円",
        () => cash(me, types(me).size * 30),
      ],
      ["映画のロケ地", name + "に250円", () => cash(rival, 250)],
      ["水道管の修理", name + "が最大180円を負担", () => cash(rival, -180)],
      ["台風に備えよう", pick([true, false]) ? "全員" : "あなた", null],
      [
        "株主優待",
        lines[k].name + "株をあなたに10株プレゼント",
        () => (me.units[k] += 10),
      ],
      gift
        ? [
            "匠のリフォーム",
            figures[gift.id].name + "を無料で増築",
            () => {
              gift.level++;
              changeMarket(s, figures[gift.id].line, 1);
            },
          ]
        : ["建築賞", "あなたに300円", () => cash(me, 300)],
    ];
    let [title, text, apply] = cards[id];
    if (apply) apply();
    else {
      if (text === "全員") all((p) => cash(p, -90));
      else cash(me, -90);
      text += "が最大90円を負担";
    }
    record(s, title + "・" + text);
    return { title, text };
  }
  const typesCount = (p) => p.lots.filter(Boolean).length;
  function cpu(s, i) {
    const p = s.players[i];
    const choices = [];
    const currentEV = Math.max(
      expected(p, 1),
      diceCount(p) === 2 ? expected(p, 2) : 0,
    );
    p.lots.forEach((lot, n) => {
      for (const id of lot ? [lot.id] : s.offers) {
        const f = figures[id];
        if (p.cash < f.cost || lot?.level === 3) continue;
        const test = { lots: p.lots.slice() };
        test.lots[n] = { id, level: 1 + (lot?.level || 0) };
        choices.push({
          id,
          n,
          v:
            revenue(test) -
            revenue(p) +
            0.6 *
              (Math.max(
                expected(test, 1),
                diceCount(test) === 2 ? expected(test, 2) : 0,
              ) -
                currentEV) +
            (f.effect === "red" ? 12 : 0) +
            (types(p).has(id) ? 0 : i === 1 ? 22 : 9) +
            Math.random() * 9,
        });
      }
    });
    const best = choices.sort((a, b) => b.v - a.v)[0];
    if (best) build(s, i, best.n, best.id);
    const k =
      i === 1
        ? (s.round + 1) % 4
        : best
          ? figures[best.id].line
          : pick([0, 1, 2, 3]);
    if (s.round <= 16 && p.cash > 480)
      trade(s, i, k, affordableShares(s, k, p.cash - 410, i === 1 ? 45 : 60));
    else if (p.cash < 180) {
      const j = p.units.findIndex((x) => x > 0);
      if (j >= 0) trade(s, i, j, -Math.min(20, p.units[j]));
    }
  }
  function end(s) {
    if (s.done || !s.dice || s.report) return false;
    const before = s.players[0].cash;
    cpu(s, 1);
    cpu(s, 2);
    s.players.forEach((p, i) => {
      let total = 0;
      p.lots.forEach((lot, n) => {
        if (!lot) return;
        const rent = income(p, n);
        s.lineRent[figures[lot.id].line] += rent;
        total += rent;
      });
      if (p.blocked) {
        const tourists = Math.floor(total * 0.25);
        s.players[0].cash += tourists;
        total -= tourists;
        p.blocked = false;
        record(s, "観光客の誘致であなたに" + tourists + "円");
      }
      p.cash += total;
    });
    if (s.round % 5 === 0) {
      const host = s.round === 10 ? 2 : 1;
      const rival = [0, 3 - host].sort(
        (a, b) => revenue(s.players[b]) - revenue(s.players[a]),
      )[0];
      const amount = Math.floor(revenue(s.players[rival]) * 0.15);
      s.players[rival].cash -= amount;
      s.players[host].cash += amount;
      record(
        s,
        names[host] +
          "のフェスで" +
          names[rival] +
          "から" +
          amount +
          "円分の観光客が移動",
      );
      s.festival = { host, rival, amount };
    } else s.festival = null;
    if (s.round % dividendInterval === 0) payDividends(s);
    const gain = s.players[0].cash - before;
    const card = chance(s);
    s.report = { round: s.round, gain, dice: s.dice, ...card };
    delete s.dice;
    if (s.round === rounds) {
      s.done = true;
      return;
    }
    s.round++;
    s.used = s.traded = false;
    const pool = figures.map((f) => f.id);
    s.offers = Array.from(
      { length: 3 },
      () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
    );
  }
  window.TokyoRules = {
    create,
    netForecast,
    effects,
    diceCount,
    bonus,
    roll,
    forecast,
    expected,
    figures,
    lines,
    names,
    trade,
    build,
    block,
    score,
    end,
    districts,
    types,
    revenue,
    income,
    stockPrice,
    quoteTrade,
    affordableShares,
    dividend,
    rounds,
    chance,
  };
})();
