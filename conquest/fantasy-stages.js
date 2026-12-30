"use strict";

const FANTASY_BASE_TYPES = {
  class: { ...BASE_TYPES.class, name: "砦", icon: "⚑", desc: "兵を補充しながら前線を広げる基本拠点。" },
  club: { ...BASE_TYPES.club, name: "兵舎", icon: "⚔", desc: "兵の補充が速く、部隊を継続して送り出せる。" },
  fort: { ...BASE_TYPES.fort, name: "城", icon: "♜", desc: "防御と駐留上限が高い。城壁を強化して守りを固めよう。" },
  tower: { ...BASE_TYPES.tower, name: "弓塔", icon: "➶", desc: "射程に入った敵部隊を弓で自動迎撃する。" },
};

const FANTASY_WALL_LEVELS = [
  { label: "城壁 Lv.1", upgradeCost: 16, prodMul: 1, maxMul: 1, defMul: 1 },
  { label: "城壁 Lv.2", upgradeCost: 28, prodMul: 1.14, maxMul: 1.20, defMul: 1.28 },
  { label: "城壁 Lv.3", upgradeCost: null, prodMul: 1.30, maxMul: 1.45, defMul: 1.60 },
];

const FANTASY_TRAINING = [
  { title: "歩兵", upgradeCost: 14, attack: 1, speed: 1 },
  { title: "熟練兵", upgradeCost: 24, attack: 1.18, speed: 1.10 },
  { title: "精鋭兵", upgradeCost: null, attack: 1.36, speed: 1.20 },
];

const DRAGON_TYPES = ["fire_dragon", "ice_dragon", "storm_dragon"];

function isDragonTroop(id) {
  return id === "fire_dragon" || id === "ice_dragon" || id === "storm_dragon" || id === "dragon";
}

const FANTASY_TROOPS = {
  infantry: { name: "歩兵", speed: 1, siege: 1, counters: "cavalry", color: "#e0dcc9", detail: "騎馬の突撃を受け止める。攻城も得意な基本兵種。" },
  archer: { name: "弓兵", speed: 1.04, siege: 0.90, counters: "mage", color: "#c9e889", detail: "矢で魔法使い・炎竜を牽制。城壁への攻撃はやや苦手。" },
  cavalry: { name: "騎馬兵", speed: 1.26, siege: 0.84, counters: "archer", color: "#ffce8d", detail: "最速で進軍し、弓兵の隊列を突撃で崩す。" },
  mage: { name: "魔法使い", speed: 0.86, siege: 1.15, counters: "infantry", color: "#baa9ff", detail: "歩兵・氷竜・城壁に強い。行軍は遅め。" },
  fire_dragon: {
    name: "炎竜", dragon: true, element: "fire", speed: 1.22, siege: 1.45, color: "#ff8c52",
    short: "炎竜", detail: "紅蓮のブレスで歩兵と城壁を焼き払う攻城竜。弓兵・弓塔・氷竜に弱い。",
  },
  ice_dragon: {
    name: "氷竜", dragon: true, element: "ice", speed: 1.15, siege: 1.18, color: "#7ce8ff",
    short: "氷竜", detail: "吹雪で騎馬兵と炎竜を凍らせ、命中した敵拠点の生産を4.5秒間凍結！魔法使い・雷竜に弱い。",
  },
  storm_dragon: {
    name: "雷竜", dragon: true, element: "storm", speed: 1.38, siege: 1.22, color: "#ffd966",
    short: "雷竜", detail: "最速飛翔＆連鎖雷撃で弓兵・魔法使い・弓塔・氷竜を撃ち抜く！歩兵・炎竜に弱い。",
  },
};

const FANTASY_GARRISONS = { class: "infantry", club: "cavalry", fort: "infantry", tower: "archer" };
const DRAGON_SORTIE = { wall: 3, training: 2, cost: 36, health: 28, attack: 1.48, occupiesWith: 12 };

const DRAGON_MATCHUPS = {
  fire_dragon:  { infantry: 1.55, cavalry: 1.20, archer: 1 / 1.75, mage: 1.00, fire_dragon: 1, ice_dragon: 1 / 1.35, storm_dragon: 1.35 },
  ice_dragon:   { infantry: 1.15, cavalry: 1.55, archer: 1 / 1.40, mage: 1 / 1.65, fire_dragon: 1.35, ice_dragon: 1, storm_dragon: 1 / 1.35 },
  storm_dragon: { infantry: 1 / 1.45, cavalry: 1.05, archer: 1.45, mage: 1.45, fire_dragon: 1 / 1.35, ice_dragon: 1.35, storm_dragon: 1 },
};

function fantasyMatchup(attacker, defender) {
  const atk = attacker === "dragon" ? "fire_dragon" : attacker;
  const def = defender === "dragon" ? "fire_dragon" : defender;
  if (DRAGON_MATCHUPS[atk]) return DRAGON_MATCHUPS[atk][def] ?? 1;
  if (DRAGON_MATCHUPS[def]) return 1 / (DRAGON_MATCHUPS[def][atk] ?? 1);
  if (FANTASY_TROOPS[atk]?.counters === def) return 1.35;
  if (FANTASY_TROOPS[def]?.counters === atk) return 1 / 1.35;
  return 1;
}

function fantasySiegePower(troop, base) {
  const key = troop === "dragon" ? "fire_dragon" : troop;
  const fortified = base.type === "fort" || base.level > 1;
  return fantasyMatchup(key, base.garrison) * (fortified ? FANTASY_TROOPS[key].siege : 1);
}

const FANTASY_FACTION_NAMES = ["中立", "蒼の同盟（あなた）", "紅の王国", "霧の公国", "金獅子騎士団"];
const FANTASY_SKILL_NAMES = ["蒼旗の号令", "疾風の突撃", "王盾の守護", "氷霧の封陣", "彩火の流星"];
const FANTASY_ALTERNATE_SKILLS = [
  { name: "追い風の軍歌", description: "6秒間、全味方の行軍速度＋75%。弓兵と魔法使いの攻撃力＋20%。", duration: 6, cooldown: 24, speed: 1.75, troopAttack: { archer: 1.2, mage: 1.2 } },
  { name: "騎槍の先陣", description: "7秒間、騎馬兵の攻撃力＋60%、行軍速度＋45%。", duration: 7, cooldown: 22, troopAttack: { cavalry: 1.6 }, troopSpeed: { cavalry: 1.45 } },
  { name: "城壁の誓い", description: "全自拠点に兵力＋6。8秒間、自拠点の防御力＋60%、弓塔の連射速度＋35%。", duration: 8, cooldown: 27, reinforcements: 6, defense: 1.6, turretRate: 1.35 },
  { name: "霜渡りの術", description: "6秒間、敵の行軍速度−65%、移動中の敵部隊の攻撃力−15%。", duration: 6, cooldown: 24, enemySpeed: 0.35, enemyAttack: 0.85 },
  { name: "竜紋の火雨", description: "移動中の敵全隊に最大8ダメージ。6秒間、味方の魔法使いと全ドラゴンの攻撃力＋35%。", duration: 6, cooldown: 26, squadDamage: 8, troopAttack: { mage: 1.35, fire_dragon: 1.35, ice_dragon: 1.35, storm_dragon: 1.35 } },
];

const FANTASY_STAGES = [
  {
    id: 1, code: "01", name: "黄金の渡し場", theme: "ford",
    subtitle: "川辺の兵舎を確保して、対岸の城に進軍しよう。",
    enemyCount: 1, aiInterval: 2.45, aiAggression: 0.54, aiProdMul: 0.88,
    hint: "自拠点をタップすると城壁や兵を強化できます。まずは中央の兵舎を狙いましょう。",
    bases: [
      { id: 0, x: 82,  y: 206, owner: 1, type: "fort",  pop: 34, name: "蒼旗の城" },
      { id: 1, x: 206, y: 114, owner: 0, type: "class", pop: 11, name: "石橋の砦" },
      { id: 2, x: 206, y: 297, owner: 0, type: "class", pop: 10, name: "河原の砦" },
      { id: 3, x: 320, y: 200, owner: 0, type: "club",  pop: 13, name: "川辺の兵舎" },
      { id: 4, x: 444, y: 106, owner: 0, type: "tower", pop: 12, name: "北の弓塔" },
      { id: 5, x: 443, y: 292, owner: 0, type: "class", pop: 10, name: "麦畑の砦" },
      { id: 6, x: 554, y: 201, owner: 2, type: "fort",  pop: 31, name: "赤土の城" },
    ],
  },
  {
    id: 2, code: "02", name: "霧杉の聖堂跡", theme: "ruins",
    subtitle: "霧の森で三つ巴。弓塔を確保して味方の進軍を援護しよう。",
    enemyCount: 2, aiInterval: 2.15, aiAggression: 0.64, aiProdMul: 0.95,
    hint: "弓塔が周囲の敵兵を自動迎撃します。訓練した部隊は敵の前線を素早く突けます。",
    bases: [
      { id: 0, x: 87,  y: 305, owner: 1, type: "fort",  pop: 36, name: "森番の城" },
      { id: 1, x: 180, y: 251, owner: 0, type: "club",  pop: 11, name: "杉林の兵舎" },
      { id: 2, x: 182, y: 129, owner: 0, type: "tower", pop: 14, name: "梟の弓塔" },
      { id: 3, x: 321, y: 82,  owner: 2, type: "fort",  pop: 31, name: "聖堂の城" },
      { id: 4, x: 320, y: 207, owner: 0, type: "fort",  pop: 18, name: "聖堂跡の城" },
      { id: 5, x: 320, y: 313, owner: 0, type: "class", pop: 10, name: "森門の砦" },
      { id: 6, x: 463, y: 129, owner: 0, type: "class", pop: 11, name: "霧路の砦" },
      { id: 7, x: 465, y: 250, owner: 0, type: "club",  pop: 14, name: "巡礼の兵舎" },
      { id: 8, x: 554, y: 305, owner: 3, type: "fort",  pop: 32, name: "霧の古城", garrison: "mage" },
    ],
  },
  {
    id: 3, code: "03", name: "赤岩の関門", theme: "pass",
    subtitle: "山あいの城壁戦。精鋭兵をまとめて敵の門を突破しよう。",
    enemyCount: 2, aiInterval: 1.88, aiAggression: 0.74, aiProdMul: 1.02,
    hint: "城壁をLv.3・訓練Lv.2まで育てると、炎竜・氷竜・雷竜から選んで出撃できます！",
    bases: [
      { id: 0,  x: 79,  y: 190, owner: 1, type: "fort",  pop: 36, name: "西関の城" },
      { id: 1,  x: 161, y: 295, owner: 1, type: "club",  pop: 18, name: "谷の兵舎" },
      { id: 2,  x: 183, y: 100, owner: 0, type: "class", pop: 11, name: "松明の砦" },
      { id: 3,  x: 240, y: 207, owner: 0, type: "tower", pop: 16, name: "西の弓塔" },
      { id: 4,  x: 320, y: 103, owner: 0, type: "fort",  pop: 17, name: "北門の城" },
      { id: 5,  x: 320, y: 316, owner: 0, type: "fort",  pop: 18, name: "南門の城" },
      { id: 6,  x: 401, y: 214, owner: 0, type: "club",  pop: 18, name: "赤岩の兵舎" },
      { id: 7,  x: 479, y: 104, owner: 2, type: "fort",  pop: 37, name: "紅の関城" },
      { id: 8,  x: 479, y: 312, owner: 3, type: "fort",  pop: 37, name: "岩肌の城" },
      { id: 9,  x: 555, y: 201, owner: 0, type: "tower", pop: 17, name: "東の弓塔" },
    ],
  },
  {
    id: 4, code: "04", name: "月影の王城", theme: "citadel",
    subtitle: "月夜の四つ巴。各軍の本城を落として王城を制覇しよう。",
    enemyCount: 3, aiInterval: 1.61, aiAggression: 0.82, aiProdMul: 1.10,
    hint: "城壁と精鋭兵を組み合わせ、味方の城を起点に複数の部隊で攻め込みましょう。",
    bases: [
      { id: 0,  x: 80,  y: 92,  owner: 1, type: "fort",  pop: 39, name: "蒼月の本城" },
      { id: 1,  x: 563, y: 92,  owner: 2, type: "fort",  pop: 38, name: "紅冠の本城" },
      { id: 2,  x: 80,  y: 313, owner: 3, type: "fort",  pop: 38, name: "霧冠の本城" },
      { id: 3,  x: 563, y: 313, owner: 4, type: "fort",  pop: 38, name: "金獅子の城" },
      { id: 4,  x: 190, y: 94,  owner: 0, type: "club",  pop: 13, name: "北西の兵舎" },
      { id: 5,  x: 450, y: 94,  owner: 0, type: "club",  pop: 13, name: "北東の兵舎" },
      { id: 6,  x: 190, y: 313, owner: 0, type: "class", pop: 13, name: "回廊の砦" },
      { id: 7,  x: 450, y: 313, owner: 0, type: "class", pop: 13, name: "庭園の砦" },
      { id: 8,  x: 143, y: 199, owner: 0, type: "tower", pop: 15, name: "西壁の弓塔" },
      { id: 9,  x: 497, y: 199, owner: 0, type: "tower", pop: 15, name: "東壁の弓塔" },
      { id: 10, x: 320, y: 95,  owner: 0, type: "tower", pop: 16, name: "月見の弓塔" },
      { id: 11, x: 320, y: 210, owner: 0, type: "fort",  pop: 23, name: "月影の王城", garrison: "mage" },
      { id: 12, x: 320, y: 318, owner: 0, type: "club",  pop: 16, name: "近衛の兵舎" },
    ],
  },
  {
    id: 5, code: "05", name: "氷河の双城", theme: "glacier",
    subtitle: "極寒の騎馬決戦！氷竜の凍結ブレスで敵の進軍を封じよ。",
    enemyCount: 2, aiInterval: 1.56, aiAggression: 0.80, aiProdMul: 1.08,
    hint: "騎馬兵が多い戦場。歩兵や氷竜をぶつけ、敵の主城を凍らせて一気に落とそう！",
    bases: [
      { id: 0,  x: 82,  y: 200, owner: 1, type: "fort",  pop: 40, name: "蒼氷の本城" },
      { id: 1,  x: 184, y: 104, owner: 0, type: "club",  pop: 13, name: "雪原の兵舎N", garrison: "cavalry" },
      { id: 2,  x: 184, y: 296, owner: 0, type: "club",  pop: 13, name: "雪原の兵舎S", garrison: "cavalry" },
      { id: 3,  x: 274, y: 200, owner: 0, type: "fort",  pop: 20, name: "西の氷城", garrison: "cavalry" },
      { id: 4,  x: 366, y: 200, owner: 0, type: "fort",  pop: 20, name: "東の氷城", garrison: "cavalry" },
      { id: 5,  x: 320, y: 82,  owner: 0, type: "tower", pop: 16, name: "オーロラ弓塔" },
      { id: 6,  x: 320, y: 318, owner: 0, type: "tower", pop: 16, name: "氷柱の弓塔" },
      { id: 7,  x: 458, y: 104, owner: 0, type: "club",  pop: 15, name: "凍土の兵舎N", garrison: "cavalry" },
      { id: 8,  x: 458, y: 296, owner: 0, type: "club",  pop: 15, name: "凍土の兵舎S", garrison: "cavalry" },
      { id: 9,  x: 558, y: 112, owner: 2, type: "fort",  pop: 38, name: "紅蓮の北城", garrison: "cavalry" },
      { id: 10, x: 558, y: 288, owner: 3, type: "fort",  pop: 38, name: "霧氷の南城", garrison: "mage" },
    ],
  },
  {
    id: 6, code: "06", name: "灼熱の溶岩砦", theme: "volcano",
    subtitle: "黒曜石の重城壁が立ち塞がる！炎竜と魔法使いで焼き抜け。",
    enemyCount: 3, aiInterval: 1.50, aiAggression: 0.83, aiProdMul: 1.12,
    hint: "堅固な城が並ぶ攻城戦。魔法使いと炎竜が城壁・歩兵に対して圧倒的火力を発揮！",
    bases: [
      { id: 0,  x: 78,  y: 200, owner: 1, type: "fort",  pop: 42, name: "蒼炎の本城" },
      { id: 1,  x: 162, y: 100, owner: 1, type: "club",  pop: 18, name: "鍛冶兵舎W" },
      { id: 2,  x: 162, y: 300, owner: 0, type: "class", pop: 14, name: "火山灰の砦" },
      { id: 3,  x: 256, y: 144, owner: 0, type: "fort",  pop: 21, name: "北溶岩城", garrison: "infantry" },
      { id: 4,  x: 256, y: 256, owner: 0, type: "fort",  pop: 21, name: "南溶岩城", garrison: "infantry" },
      { id: 5,  x: 346, y: 80,  owner: 2, type: "fort",  pop: 38, name: "紅玉の火山城", garrison: "infantry" },
      { id: 6,  x: 356, y: 200, owner: 0, type: "club",  pop: 22, name: "黒曜の兵舎", garrison: "infantry" },
      { id: 7,  x: 346, y: 320, owner: 3, type: "fort",  pop: 38, name: "紫煙の火山城", garrison: "mage" },
      { id: 8,  x: 458, y: 120, owner: 0, type: "tower", pop: 18, name: "北火口弓塔" },
      { id: 9,  x: 458, y: 280, owner: 0, type: "tower", pop: 18, name: "南火口弓塔" },
      { id: 10, x: 560, y: 200, owner: 4, type: "fort",  pop: 44, name: "灼熱王城", garrison: "infantry" },
    ],
  },
  {
    id: 7, code: "07", name: "嵐の浮遊神殿", theme: "stormpeak",
    subtitle: "弓塔と魔道士がひしめく天空決戦！雷竜で制空権を奪え。",
    enemyCount: 3, aiInterval: 1.44, aiAggression: 0.85, aiProdMul: 1.15,
    hint: "弓塔と弓兵・魔法使いが密集！雷竜なら弓塔にも有利＆最速で敵の要を撃ち抜ける。",
    bases: [
      { id: 0,  x: 78,  y: 96,  owner: 1, type: "fort",  pop: 42, name: "西翼の神殿城" },
      { id: 1,  x: 78,  y: 304, owner: 0, type: "club",  pop: 15, name: "雲海の兵舎W" },
      { id: 2,  x: 196, y: 84,  owner: 0, type: "tower", pop: 16, name: "風見の弓塔NW" },
      { id: 3,  x: 196, y: 200, owner: 0, type: "class", pop: 14, name: "西回廊の砦", garrison: "mage" },
      { id: 4,  x: 196, y: 316, owner: 0, type: "tower", pop: 16, name: "風見の弓塔SW" },
      { id: 5,  x: 320, y: 112, owner: 0, type: "tower", pop: 19, name: "雷鳴の北弓塔" },
      { id: 6,  x: 320, y: 200, owner: 0, type: "fort",  pop: 26, name: "天空の中央神殿", garrison: "mage" },
      { id: 7,  x: 320, y: 288, owner: 0, type: "tower", pop: 19, name: "雷鳴の南弓塔" },
      { id: 8,  x: 444, y: 84,  owner: 2, type: "fort",  pop: 38, name: "紅雷の神殿城", garrison: "archer" },
      { id: 9,  x: 444, y: 200, owner: 0, type: "club",  pop: 18, name: "雲海の兵舎E" },
      { id: 10, x: 444, y: 316, owner: 3, type: "fort",  pop: 38, name: "紫電の神殿城", garrison: "mage" },
      { id: 11, x: 562, y: 200, owner: 4, type: "fort",  pop: 44, name: "金翼の大神殿", garrison: "archer" },
    ],
  },
  {
    id: 8, code: "08", name: "竜王の玉座", theme: "dragonkeep",
    subtitle: "中世ファンタジー最終決戦！3属性の竜を操り大陸を統一せよ。",
    enemyCount: 3, aiInterval: 1.35, aiAggression: 0.89, aiProdMul: 1.19,
    hint: "最終決戦！炎・氷・雷の3竜を相手の守備兵種に合わせて使い分け、中央の竜王城を落とせ！",
    bases: [
      { id: 0,  x: 74,  y: 82,  owner: 1, type: "fort",  pop: 44, name: "蒼竜の王城" },
      { id: 1,  x: 566, y: 82,  owner: 2, type: "fort",  pop: 44, name: "紅竜の王城", garrison: "infantry" },
      { id: 2,  x: 74,  y: 318, owner: 3, type: "fort",  pop: 44, name: "霧竜の王城", garrison: "mage" },
      { id: 3,  x: 566, y: 318, owner: 4, type: "fort",  pop: 44, name: "金竜の王城", garrison: "cavalry" },
      { id: 4,  x: 184, y: 82,  owner: 0, type: "club",  pop: 15, name: "竜騎士兵舎NW" },
      { id: 5,  x: 456, y: 82,  owner: 0, type: "club",  pop: 15, name: "竜騎士兵舎NE" },
      { id: 6,  x: 184, y: 318, owner: 0, type: "club",  pop: 15, name: "竜騎士兵舎SW" },
      { id: 7,  x: 456, y: 318, owner: 0, type: "club",  pop: 15, name: "竜騎士兵舎SE" },
      { id: 8,  x: 128, y: 200, owner: 0, type: "tower", pop: 18, name: "西竜門の弓塔" },
      { id: 9,  x: 512, y: 200, owner: 0, type: "tower", pop: 18, name: "東竜門の弓塔" },
      { id: 10, x: 320, y: 82,  owner: 0, type: "tower", pop: 19, name: "北竜門の弓塔" },
      { id: 11, x: 320, y: 318, owner: 0, type: "tower", pop: 19, name: "南竜門の弓塔" },
      { id: 12, x: 236, y: 154, owner: 0, type: "class", pop: 16, name: "炎の祭壇", garrison: "infantry" },
      { id: 13, x: 404, y: 154, owner: 0, type: "class", pop: 16, name: "氷の祭壇", garrison: "cavalry" },
      { id: 14, x: 236, y: 246, owner: 0, type: "class", pop: 16, name: "雷の祭壇", garrison: "archer" },
      { id: 15, x: 404, y: 246, owner: 0, type: "class", pop: 16, name: "魔の祭壇", garrison: "mage" },
      { id: 16, x: 320, y: 200, owner: 0, type: "fort",  pop: 32, name: "竜王の玉座", garrison: "mage" },
    ],
  },
];
