(() => {
  const lines = [
    { name: "都心", initialPrice: 20, color: "#f1aa70" },
    { name: "湾岸", initialPrice: 14, color: "#64ddc7" },
    { name: "下町", initialPrice: 10, color: "#a7bcff" },
    { name: "西東京", initialPrice: 16, color: "#f3a2bb" },
  ];
  const shop = (name, business, line, price, rent) => ({ name, business, line, price, rent, type: "shop" });
  const stop = (name, type, business) => ({ name, type, business });
  const board = [
    stop("東京駅", "start", "一周ボーナス"),
    shop("丸の内", "書店", 0, 180, 29),
    shop("銀座", "画廊", 0, 240, 38),
    stop("新橋", "event", "街のニュース"),
    shop("汐留", "ベーカリー", 0, 155, 25),
    shop("豊洲", "朝市", 1, 165, 28),
    stop("お台場", "transfer", "乗り換え"),
    shop("有明", "展示場", 1, 225, 36),
    shop("月島", "もんじゃ屋", 1, 140, 24),
    stop("勝どき", "event", "街のニュース"),
    shop("清澄白河", "焙煎所", 2, 155, 27),
    shop("両国", "ちゃんこ店", 2, 145, 24),
    stop("浅草", "festival", "お祭り"),
    shop("蔵前", "雑貨店", 2, 175, 29),
    shop("上野", "喫茶店", 2, 200, 34),
    stop("秋葉原", "event", "街のニュース"),
    shop("池袋", "映画館", 3, 220, 35),
    shop("新宿", "ライブハウス", 3, 255, 40),
    stop("渋谷", "transfer", "乗り換え"),
    shop("原宿", "古着屋", 3, 175, 30),
    shop("下北沢", "レコード店", 3, 160, 27),
    stop("目黒", "event", "街のニュース"),
    shop("恵比寿", "ビストロ", 0, 215, 35),
    shop("品川", "水辺の食堂", 1, 185, 31),
  ];
  const people = [
    { name: "あなた", color: "#63e8cb", mark: "自" },
    { name: "ミナ", color: "#ffc57f", mark: "ミ" },
    { name: "レン", color: "#f4a8cf", mark: "レ" },
  ];
  const rounds = 16;
  const startBonus = 210;
  const workCost = 110;
  const tradeLimit = 99;
  const sharesPerStep = 20;
  const minimumPrice = 5;
  const dividendInterval = 4;

  function create() {
    return {
      round: 1, active: 0, phase: "roll", dice: null,
      players: people.map(() => ({ cash: 1200, pos: 0, units: lines.map(() => 0) })),
      properties: board.map(tile => tile.type === "shop" ? { owner: null, level: 1 } : null),
      market: lines.map(line => line.initialPrice),
      openingShares: lines.map(() => 0),
      lineRent: lines.map(() => 0),
      log: ["東京駅からスタート。あなたの番です。"],
    };
  }

  function migrate(state) {
    if (!Array.isArray(state.lineRent)) {
      const previousPrices = state.market;
      state.market = lines.map((line, i) =>
        Math.max(minimumPrice, line.initialPrice + Math.round((previousPrices[i] - 50) / 5)));
      state.players.forEach(player => {
        player.cash += player.units.reduce((sum, units, i) =>
          sum + units * (previousPrices[i] - state.market[i]), 0);
      });
      state.lineRent = lines.map(() => 0);
    }
    if (!Array.isArray(state.openingShares)) {
      if (state.phase === "finished") {
        state.finalAssets = people.map((_, owner) => assets(state, owner));
      }
      state.openingShares = lines.map((_, line) => sharesHeld(state, line));
    }
    return state;
  }

  function sharesHeld(state, line) {
    return state.players.reduce((total, player) => total + player.units[line], 0);
  }

  function rawPrice(state, line, shares) {
    return state.market[line] + Math.floor(shares / sharesPerStep)
      - Math.floor(state.openingShares[line] / sharesPerStep);
  }

  function stockPrice(state, line) {
    return Math.max(minimumPrice, rawPrice(state, line, sharesHeld(state, line)));
  }

  function changeMarket(state, line, change) {
    const current = rawPrice(state, line, sharesHeld(state, line));
    const next = Math.max(minimumPrice, Math.max(minimumPrice, current) + change);
    state.market[line] += next - current;
    return next;
  }

  function quoteTrade(state, line, shares) {
    const held = sharesHeld(state, line);
    const after = held + shares;
    let total = 0;
    // Trades on either side of the same price step use the same execution price.
    for (let position = Math.min(held, after); position < Math.max(held, after); position++) {
      total += Math.max(minimumPrice, rawPrice(state, line, position));
    }
    return { total, nextPrice: Math.max(minimumPrice, rawPrice(state, line, after)) };
  }

  function affordableShares(state, line, cash, limit = tradeLimit) {
    const held = sharesHeld(state, line);
    let quantity = 0;
    while (quantity < limit) {
      const price = Math.max(minimumPrice, rawPrice(state, line, held + quantity));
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
    return Math.floor(pool * state.players[owner].units[line] / totalShares);
  }

  function payDividends(state) {
    people.forEach((person, i) => {
      const payout = lines.reduce((total, _, line) => total + dividend(state, i, line), 0);
      if (payout > 0) {
        state.players[i].cash += payout;
        record(state, person.name + "の配当金 +" + payout + "円");
      }
    });
    state.lineRent.fill(0);
  }

  function owned(state, owner, line) {
    return state.properties.reduce((count, prop, i) =>
      count + Number(prop?.owner === owner && board[i].line === line), 0);
  }

  function rent(state, i) {
    const { owner, level } = state.properties[i];
    const tile = board[i];
    const bonus = owner === null ? 1 : 1 + (owned(state, owner, tile.line) - 1) * .25;
    return Math.round(tile.rent * (1 + (level - 1) * .65) * bonus);
  }

  function assets(state, owner) {
    if (state.finalAssets) return state.finalAssets[owner];
    const player = state.players[owner];
    const stockValue = player.units.reduce((sum, units, line) => sum + (state.openingShares
      ? quoteTrade(state, line, -units).total : units * state.market[line]), 0);
    return player.cash + stockValue
      + state.properties.reduce((sum, prop, i) => prop?.owner === owner
        ? sum + board[i].price + (prop.level - 1) * 80 : sum, 0);
  }

  function record(state, message) {
    state.log.unshift(message);
    state.log.length = Math.min(state.log.length, 24);
  }

  function arrive(state, steps, random = Math.random) {
    if (!["roll", "transfer"].includes(state.phase)) return false;
    const player = state.players[state.active];
    const name = people[state.active].name;
    if (state.phase === "roll") state.dice = steps;
    if (player.pos + steps >= board.length) {
      player.cash += startBonus;
      record(state, name + "が東京駅を通過。一周ボーナス +" + startBonus);
    }
    player.pos = (player.pos + steps) % board.length;
    const tile = board[player.pos];
    const prop = state.properties[player.pos];
    state.phase = "manage";
    record(state, name + "が" + tile.name + "に到着。");

    if (prop) {
      if (prop.owner === null && player.cash >= tile.price) state.phase = "buy";
      if (prop.owner !== null && prop.owner !== state.active) {
        const fee = rent(state, player.pos);
        player.cash -= fee;
        state.players[prop.owner].cash += fee;
        state.lineRent[tile.line] += fee;
        record(state, name + "が" + people[prop.owner].name + "に利用料 " + fee + "円を支払い。");
      }
    } else if (tile.type === "transfer") {
      state.phase = "transfer";
    } else if (tile.type === "festival") {
      player.cash += 80;
      record(state, "浅草のお祭りで臨時収入 +80円");
    } else if (tile.type === "event") {
      const line = Math.floor(random() * lines.length);
      const change = random() < .7 ? 2 : -2;
      const previous = stockPrice(state, line);
      const next = changeMarket(state, line, change);
      record(state, lines[line].name + "の株価が " + previous + " → " + next + "円。");
    }
    return true;
  }

  function purchase(state, buy) {
    if (state.phase !== "buy") return false;
    const player = state.players[state.active];
    const tile = board[player.pos];
    if (buy) {
      if (player.cash < tile.price || state.properties[player.pos].owner !== null) return false;
      player.cash -= tile.price;
      state.properties[player.pos].owner = state.active;
      changeMarket(state, tile.line, 1);
      record(state, people[state.active].name + "が" + tile.name + "の" + tile.business + "を購入。");
    }
    state.phase = "manage";
    return true;
  }

  function manage(state, action, i, quantity = 1) {
    if (state.phase !== "manage") return false;
    const player = state.players[state.active];
    const name = people[state.active].name;
    if (action === "upgrade") {
      const prop = state.properties[i];
      if (prop?.owner !== state.active || prop.level >= 3 || player.cash < workCost) return false;
      player.cash -= workCost;
      prop.level++;
      changeMarket(state, board[i].line, 2);
      record(state, name + "が" + board[i].name + "を Lv." + prop.level + " に改装。株価 +2円");
    } else if (action === "invest" || action === "sell") {
      if (!lines[i] || !Number.isInteger(quantity) || quantity < 1 || quantity > tradeLimit) return false;
      const buying = action === "invest";
      if (!buying && player.units[i] < quantity) return false;
      const previous = stockPrice(state, i);
      const shares = buying ? quantity : -quantity;
      const { total, nextPrice } = quoteTrade(state, i, shares);
      if (buying && player.cash < total) return false;
      player.cash += buying ? -total : total;
      player.units[i] += shares;
      record(state, name + "が" + lines[i].name + "の株券を" + quantity + "株"
        + (buying ? "購入。" : "売却。") + "株価 " + previous + " → " + nextPrice + "円");
    } else if (action !== "pass") return false;

    if (state.active === people.length - 1 && state.round % dividendInterval === 0) payDividends(state);
    if (state.active === people.length - 1 && state.round === rounds) {
      state.phase = "finished";
    } else {
      state.active = (state.active + 1) % people.length;
      if (state.active === 0) state.round++;
      state.phase = "roll";
      state.dice = null;
    }
    return true;
  }

  function cpu(state, random = Math.random) {
    const player = state.players[state.active];
    const roll = () => 1 + Math.floor(random() * 6);
    if (state.phase === "roll") return arrive(state, roll(), random);
    if (state.phase === "transfer") {
      const options = [1, 2].map(steps => {
        const i = player.pos + steps;
        const prop = state.properties[i];
        const tile = board[i];
        const value = !prop ? 0 : prop.owner === state.active ? 5
          : prop.owner !== null ? -rent(state, i)
          : player.cash >= tile.price + 45 ? 30 + owned(state, state.active, tile.line) * 15 : 0;
        return { steps, value };
      });
      return arrive(state, options.sort((a, b) => b.value - a.value)[0].steps, random);
    }
    if (state.phase === "buy") {
      const tile = board[player.pos];
      const reserve = owned(state, state.active, tile.line) ? 45 : 95;
      return purchase(state, player.cash >= tile.price + reserve || state.round === rounds);
    }
    if (state.phase !== "manage") return false;
    const upgrades = state.properties.flatMap((prop, i) => prop?.owner === state.active && prop.level < 3 ? [i] : []);
    upgrades.sort((a, b) => rent(state, b) - rent(state, a));
    if (state.round < rounds && player.cash >= workCost + 160 && upgrades.length
        && (state.active === 2 || player.units[board[upgrades[0]].line] >= 5)) {
      return manage(state, "upgrade", upgrades[0]);
    }
    const route = lines.map((_, i) => i).sort((a, b) =>
      (owned(state, state.active, b) - owned(state, state.active, a)) * 8 + stockPrice(state, a) - stockPrice(state, b));
    const buyLine = route.find(i => player.cash >= stockPrice(state, i) + 155);
    const sale = route.filter(i => player.units[i] > 0).sort((a, b) => stockPrice(state, b) - stockPrice(state, a))[0];
    if (player.cash < 100 && sale !== undefined) {
      const quantity = Math.min(tradeLimit, player.units[sale], Math.ceil((100 - player.cash) / stockPrice(state, sale)));
      return manage(state, "sell", sale, quantity);
    }
    if (state.round < rounds && buyLine !== undefined) {
      const quantity = affordableShares(state, buyLine, player.cash - 155, state.active === 1 ? 8 : 5);
      return manage(state, "invest", buyLine, quantity);
    }
    return manage(state, "pass");
  }

  globalThis.TokyoRules = {
    lines, board, people, rounds, workCost, tradeLimit, dividendInterval, sharesPerStep,
    create, migrate, dividend, rent, assets, stockPrice, quoteTrade, affordableShares, arrive, purchase, manage, cpu,
  };
})();
