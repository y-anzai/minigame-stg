"use strict";

const TD_COLS = 15;
const TD_ROWS = 9;
const TILE_SIZE = 32;
const MAP_WIDTH = TD_COLS * TILE_SIZE;  // 480
const MAP_HEIGHT = TD_ROWS * TILE_SIZE; // 288

const BASE_START_GOLD = 200;
const RANK_REWARDS = {
  S: { bonus: 200, label: "S", title: "伝説の防衛指揮", color: "#ffd16b" },
  A: { bonus: 130, label: "A", title: "見事な防衛戦", color: "#c0adf3" },
  B: { bonus: 80,  label: "B", title: "安定した防衛", color: "#86d6b2" },
  C: { bonus: 30,  label: "C", title: "ギリギリ防衛", color: "#9fa8bc" },
};

const TERRAIN_INFO = {
  highground: {
    name: "高台・教壇",
    kind: "build",
    color: "#ffd16b",
    desc: "ここに設置した施設の射程 +22%",
    rangeMul: 1.22,
  },
  power: {
    name: "実験電源床",
    kind: "build",
    color: "#c0adf3",
    desc: "ここに設置した施設の攻撃速度 +25%",
    rateMul: 1.25,
  },
  spotlight: {
    name: "スポットライト床",
    kind: "build",
    color: "#ff9b85",
    desc: "ここに設置した施設の攻撃力 +25%",
    dmgMul: 1.25,
  },
  wax: {
    name: "ワックス床",
    kind: "path",
    color: "#7ad7f0",
    desc: "敵が滑りやすい通路。減速効果が1.4倍になる",
  },
  acid: {
    name: "薬品こぼれ通路",
    kind: "path",
    color: "#67e0a3",
    desc: "通過する敵の被ダメージ1.25倍＆継続ダメージ",
  },
  cursed: {
    name: "魔方陣通路",
    kind: "path",
    color: "#e06697",
    desc: "悪魔の紋章。敵が一時的に加速＆微回復する危険地帯",
  },
};

const COMMANDERS = [
  {
    id: 0,
    name: "スミレ",
    role: "放送委員",
    portrait: "../assets/hero-0.webp",
    colors: ["#38203f", "#793966", "#ffd1b1", "#804785", "#502357", "#ffaece"],
    passiveName: "校内スピーカー連動",
    passiveDesc: "全施設の射程 +12%",
    skillName: "超音速チャイム共鳴",
    skillDesc: "音波3連発！8秒間、飛行敵含む全敵を45%減速＆全施設の攻撃速度 +35%",
    skillColor: "#c0adf3",
    skillCooldown: 25,
    bonuses: { rangeMul: 1.12, rateMul: 1, dmgMul: 1, aoeMul: 1, startGold: 0, killGoldMul: 1, upgradeDiscount: 0, slowDurMul: 1 },
  },
  {
    id: 1,
    name: "ハル",
    role: "陸上部",
    portrait: "../assets/hero-1.webp",
    colors: ["#492039", "#b35425", "#ffcd96", "#ffb324", "#214957", "#ef5546"],
    passiveName: "ハイテンポ指揮",
    passiveDesc: "全施設の攻撃速度 +15%",
    skillName: "全力スプリント補給",
    skillDesc: "部費 +110 獲得＆7秒間、全施設の攻撃力 +35%・連射 +20%",
    skillColor: "#ffd16b",
    skillCooldown: 27,
    bonuses: { rangeMul: 1, rateMul: 1.15, dmgMul: 1, aoeMul: 1, startGold: 0, killGoldMul: 1, upgradeDiscount: 0, slowDurMul: 1 },
  },
  {
    id: 2,
    name: "ミオ",
    role: "生徒会",
    portrait: "../assets/hero-2.webp",
    colors: ["#172744", "#147876", "#ffd0af", "#fff1ed", "#204768", "#59dace"],
    passiveName: "生徒会特別予算",
    passiveDesc: "初期部費 +45、撃破ボーナス +10%",
    skillName: "絶対防衛バリア＆聖光",
    skillDesc: "拠点HP+4＆全装備を50%修理復旧！さらに全敵に装甲無視の聖光ダメージ（悪魔・幽霊1.5倍）",
    skillColor: "#59dace",
    skillCooldown: 28,
    bonuses: { rangeMul: 1, rateMul: 1, dmgMul: 1, aoeMul: 1, startGold: 45, killGoldMul: 1.1, upgradeDiscount: 0, slowDurMul: 1 },
  },
  {
    id: 3,
    name: "ソウ",
    role: "図書委員",
    portrait: "../assets/hero-3.webp",
    colors: ["#212039", "#38456a", "#ffd3b5", "#9ba45a", "#393348", "#bb784b"],
    passiveName: "綿密な設計図",
    passiveDesc: "強化コスト -15%、減速効果時間 +25%",
    skillName: "絶対静粛フリーズ",
    skillDesc: "5秒間、全敵を完全凍結停止（ボス3秒）＆継続ダメ＋悪魔の再生を封印",
    skillColor: "#7ad7f0",
    skillCooldown: 26,
    bonuses: { rangeMul: 1, rateMul: 1, dmgMul: 1, aoeMul: 1, startGold: 0, killGoldMul: 1, upgradeDiscount: 0.15, slowDurMul: 1.25 },
  },
  {
    id: 4,
    name: "アカリ",
    role: "美術部",
    portrait: "../assets/hero-4.webp",
    colors: ["#622a44", "#e7673b", "#ffccac", "#ff946c", "#65478d", "#ffcb55"],
    passiveName: "特製ペイント配合",
    passiveDesc: "範囲攻撃と通路罠のダメージ +22%",
    skillName: "レインボーペイントメテオ",
    skillDesc: "極彩ボム一斉投下！全敵に大ダメ＋10秒間、被ダメ1.45倍＆装甲破壊",
    skillColor: "#ff946c",
    skillCooldown: 27,
    bonuses: { rangeMul: 1, rateMul: 1, dmgMul: 1, aoeMul: 1.22, startGold: 0, killGoldMul: 1, upgradeDiscount: 0, slowDurMul: 1 },
  },
];

const LEVEL_TITLES = ["標準", "強化", "改", "極", "★覚醒"];

const TOWERS = [
  {
    id: "chalk",
    key: "1",
    name: "チョーク砲台",
    short: "速射・対空OK",
    desc: "チョークを連射する基本砲台。炎・悪魔系にも安定火力。Lv.5覚醒で黄金バースト連射！",
    cost: 55,
    baseHp: 120,
    placement: "build",
    color: "#ffd16b",
    levels: [
      { dmg: 16, range: 92, rate: 1.9, crit: 0.05, upgradeCost: 60 },
      { dmg: 25, range: 102, rate: 2.3, crit: 0.1, upgradeCost: 95 },
      { dmg: 38, range: 112, rate: 2.75, crit: 0.16, upgradeCost: 145 },
      { dmg: 56, range: 124, rate: 3.3, crit: 0.24, upgradeCost: 215 },
      { dmg: 84, range: 138, rate: 4.1, crit: 0.35, upgradeCost: 0 },
    ],
  },
  {
    id: "spray",
    key: "2",
    name: "消火器スプレイヤー",
    short: "冷却減速(上限あり)",
    desc: "冷却泡で減速する支援施設（同時対象数に上限あり）。炎・悪魔系は冷却耐性を持つため火力役と組もう！",
    cost: 85,
    baseHp: 125,
    placement: "build",
    color: "#7ad7f0",
    levels: [
      { dmg: 6, range: 74, rate: 0.95, slow: 0.62, slowDur: 2.3, maxTargets: 3, upgradeCost: 75 },
      { dmg: 10, range: 82, rate: 1.08, slow: 0.55, slowDur: 2.7, maxTargets: 3, upgradeCost: 115 },
      { dmg: 15, range: 90, rate: 1.22, slow: 0.48, slowDur: 3.1, maxTargets: 4, upgradeCost: 170 },
      { dmg: 21, range: 100, rate: 1.38, slow: 0.41, slowDur: 3.6, maxTargets: 5, upgradeCost: 245 },
      { dmg: 29, range: 112, rate: 1.56, slow: 0.34, slowDur: 4.2, maxTargets: 6, upgradeCost: 0 },
    ],
  },
  {
    id: "barricade",
    key: "3",
    name: "机＆画びょう罠",
    short: "通路設置・高耐久",
    desc: "通路に直接置ける高耐久の足止め罠。Lv.5覚醒で黄金トゲ要塞となり敵の進行を食い止める！",
    cost: 65,
    baseHp: 190,
    placement: "path",
    color: "#e6a468",
    levels: [
      { dmg: 16, range: 22, rate: 1.25, slow: 0.54, slowDur: 1.5, upgradeCost: 65 },
      { dmg: 27, range: 24, rate: 1.48, slow: 0.46, slowDur: 1.85, upgradeCost: 100 },
      { dmg: 42, range: 26, rate: 1.75, slow: 0.38, slowDur: 2.2, upgradeCost: 150 },
      { dmg: 64, range: 28, rate: 2.05, slow: 0.3, slowDur: 2.6, upgradeCost: 215 },
      { dmg: 98, range: 30, rate: 2.45, slow: 0.24, slowDur: 3.1, upgradeCost: 0 },
    ],
  },
  {
    id: "tesla",
    key: "4",
    name: "理科室テスラコイル",
    short: "電撃連鎖・貫通",
    desc: "装甲を貫通する高圧電撃が連鎖。ゴーレムや悪魔・竜にも高火力！Lv.5覚醒で最大7体プラズマ連鎖！",
    cost: 110,
    baseHp: 120,
    placement: "build",
    color: "#c0adf3",
    pierceArmor: true,
    levels: [
      { dmg: 25, range: 98, rate: 1.05, chains: 3, crit: 0.08, upgradeCost: 110 },
      { dmg: 38, range: 108, rate: 1.2, chains: 4, crit: 0.12, upgradeCost: 160 },
      { dmg: 56, range: 118, rate: 1.38, chains: 5, crit: 0.18, upgradeCost: 225 },
      { dmg: 82, range: 130, rate: 1.6, chains: 6, crit: 0.25, upgradeCost: 310 },
      { dmg: 122, range: 145, rate: 1.88, chains: 7, crit: 0.35, upgradeCost: 0 },
    ],
  },
  {
    id: "cannon",
    key: "5",
    name: "黒板消しキャノン",
    short: "長射程・範囲爆発",
    desc: "特大チョーク粉ボムで範囲爆発。Lv.5覚醒で超広範囲メテオ粉塵爆撃！",
    cost: 125,
    baseHp: 130,
    placement: "build",
    color: "#ff9b85",
    levels: [
      { dmg: 42, range: 134, rate: 0.6, splash: 44, slow: 0.78, slowDur: 1.3, crit: 0.08, upgradeCost: 125 },
      { dmg: 68, range: 146, rate: 0.68, splash: 50, slow: 0.74, slowDur: 1.55, crit: 0.14, upgradeCost: 180 },
      { dmg: 104, range: 158, rate: 0.78, splash: 56, slow: 0.68, slowDur: 1.85, crit: 0.2, upgradeCost: 250 },
      { dmg: 154, range: 172, rate: 0.9, splash: 64, slow: 0.62, slowDur: 2.2, crit: 0.28, upgradeCost: 340 },
      { dmg: 230, range: 188, rate: 1.08, splash: 74, slow: 0.52, slowDur: 2.6, crit: 0.38, upgradeCost: 0 },
    ],
  },
  {
    id: "speaker",
    key: "6",
    name: "放送アンプ塔",
    short: "周囲強化+部費",
    desc: "周囲施設の火力と連射を強化＋部費生成。Lv.5覚醒で黄金フェス会場化！",
    cost: 90,
    baseHp: 110,
    placement: "build",
    color: "#86d6b2",
    levels: [
      { dmg: 0, range: 78, rate: 0.2, buffDmg: 1.18, buffRate: 1.15, income: 5, upgradeCost: 95 },
      { dmg: 0, range: 88, rate: 0.24, buffDmg: 1.28, buffRate: 1.24, income: 8, upgradeCost: 140 },
      { dmg: 0, range: 98, rate: 0.28, buffDmg: 1.4, buffRate: 1.35, income: 12, upgradeCost: 205 },
      { dmg: 0, range: 110, rate: 0.33, buffDmg: 1.55, buffRate: 1.48, income: 17, upgradeCost: 285 },
      { dmg: 0, range: 126, rate: 0.4, buffDmg: 1.75, buffRate: 1.65, income: 24, upgradeCost: 0 },
    ],
  },
];

const ENEMIES = {
  zombie: {
    id: "zombie",
    name: "放課後ゾンビ",
    family: "undead",
    hp: 62,
    speed: 31,
    reward: 9,
    damage: 1,
    radius: 8,
    color: "#7cb36f",
  },
  runner: {
    id: "runner",
    name: "陸上部ゾンビ",
    family: "undead",
    hp: 46,
    speed: 52,
    reward: 11,
    damage: 1,
    radius: 7,
    color: "#e6865c",
  },
  slime: {
    id: "slime",
    name: "理科室スライム",
    family: "monster",
    hp: 108,
    speed: 25,
    reward: 13,
    damage: 1,
    radius: 9,
    color: "#6ad19c",
    splitInto: "miniSlime",
    splitCount: 2,
  },
  miniSlime: {
    id: "miniSlime",
    name: "ミニスライム",
    family: "monster",
    hp: 30,
    speed: 40,
    reward: 4,
    damage: 1,
    radius: 5.5,
    color: "#9ef0c0",
  },
  golem: {
    id: "golem",
    name: "モップ甲冑ゴーレム",
    family: "golem",
    hp: 255,
    speed: 19,
    reward: 22,
    damage: 2,
    radius: 11,
    color: "#9fa8bc",
    armor: 0.18,
    towerAtk: 22,
    towerRange: 54,
    towerInterval: 2.8,
    towerAtkKind: "smash",
  },
  ironGolem: {
    id: "ironGolem",
    name: "黒板アイアンゴーレム",
    family: "golem",
    hp: 410,
    speed: 15,
    reward: 32,
    damage: 3,
    radius: 12.5,
    color: "#6f8099",
    armor: 0.35, // テスラコイルや必殺技で装甲貫通
    towerAtk: 34,
    towerRange: 56,
    towerInterval: 2.6,
    towerAtkKind: "smash",
  },
  ghost: {
    id: "ghost",
    name: "黒板ゴースト",
    family: "undead",
    hp: 94,
    speed: 44,
    reward: 15,
    damage: 1,
    radius: 8,
    color: "#c8b3ff",
  },
  imp: {
    id: "imp",
    name: "放課後インプ",
    family: "demon",
    hp: 76,
    speed: 49,
    reward: 14,
    damage: 1,
    radius: 7.5,
    color: "#e6536e",
    flying: true,
    dashInterval: 3.2,
  },
  bomberImp: {
    id: "bomberImp",
    name: "爆弾インプ",
    family: "demon",
    hp: 96,
    speed: 36,
    reward: 18,
    damage: 1,
    radius: 8.5,
    color: "#ff7847",
    coldResist: true, // 消火器の冷却に強い
    towerAtk: 26,
    towerRange: 78,
    towerInterval: 2.5,
    towerAtkKind: "bomb",
  },
  demon: {
    id: "demon",
    name: "紅蓮デーモン",
    family: "demon",
    hp: 260,
    speed: 27,
    reward: 27,
    damage: 2,
    radius: 10.5,
    color: "#b83b6e",
    regen: 7, // 毎秒HP回復
    coldResist: true,
    towerAtk: 20,
    towerRange: 84,
    towerInterval: 2.9,
    towerAtkKind: "fire",
  },
  wyvern: {
    id: "wyvern",
    name: "屋上ワイバーン",
    family: "dragon",
    hp: 165,
    speed: 42,
    reward: 23,
    damage: 2,
    radius: 10,
    color: "#56a8d6",
    flying: true, // 通路罠を飛び越える
  },
  drake: {
    id: "drake",
    name: "フレイムドレイク",
    family: "dragon",
    hp: 340,
    speed: 24,
    reward: 34,
    damage: 3,
    radius: 12,
    color: "#e86a42",
    armor: 0.2,
    coldResist: true,
    breathInterval: 3.6, // 周囲施設に炎ブレス攻撃＆ひるませる
    towerAtk: 30,
    towerRange: 96,
    towerInterval: 3.4,
    towerAtkKind: "fire",
  },
  bossPrincipal: {
    id: "bossPrincipal",
    name: "校長ゾンビ・ロード",
    family: "undead",
    hp: 1050,
    speed: 17.5,
    reward: 82,
    damage: 5,
    radius: 14,
    color: "#d45a79",
    boss: true,
    armor: 0.12,
    towerAtk: 28,
    towerRange: 68,
    towerInterval: 3.2,
    towerAtkKind: "smash",
  },
  bossDemon: {
    id: "bossDemon",
    name: "魔王・教頭ディアブロ",
    family: "demon",
    hp: 1780,
    speed: 18.5,
    reward: 115,
    damage: 6,
    radius: 15.5,
    color: "#cc3366",
    boss: true,
    armor: 0.16,
    regen: 18,
    coldResist: true,
    auraInterval: 4.8, // 周囲の味方敵を回復
    towerAtk: 36,
    towerRange: 100,
    towerInterval: 3.0,
    towerAtkKind: "fire",
  },
  bossDragon: {
    id: "bossDragon",
    name: "校舎の覇者・エンシェントドラゴン",
    family: "dragon",
    hp: 2950,
    speed: 16.5,
    reward: 155,
    damage: 8,
    radius: 17,
    color: "#e67b3c",
    boss: true,
    flying: true,
    armor: 0.28,
    coldResist: true,
    breathInterval: 3.2,
    towerAtk: 46,
    towerRange: 112,
    towerInterval: 3.2,
    towerAtkKind: "fire",
  },
};

const STAGES = [
  {
    id: 0,
    name: "1F 教室と廊下",
    subtitle: "高台＆ワックス床・基礎防衛",
    theme: "classroom",
    difficultyMul: 1.08,
    startGold: BASE_START_GOLD,
    lives: 12,
    hint: "黄枠の「高台」に置くと射程+22%！高ランク（S〜B）でクリアすると次ステージの部費ボーナスが増える。",
    paths: [
      [[0, 2], [4, 2], [4, 6], [9, 6], [9, 2], [14, 2]],
    ],
    terrain: [
      { type: "highground", c: 3, r: 3 }, { type: "highground", c: 5, r: 4 },
      { type: "highground", c: 8, r: 4 }, { type: "highground", c: 10, r: 3 },
      { type: "wax", c: 4, r: 4 }, { type: "wax", c: 6, r: 6 }, { type: "wax", c: 9, r: 4 },
    ],
    props: [
      { type: "desk", c: 1, r: 0 }, { type: "desk", c: 2, r: 0 }, { type: "desk", c: 6, r: 1 },
      { type: "podium", c: 7, r: 0 }, { type: "locker", c: 12, r: 0 }, { type: "plant", c: 0, r: 7 },
      { type: "desk", c: 1, r: 8 }, { type: "desk", c: 6, r: 8 }, { type: "locker", c: 12, r: 7 },
    ],
    waves: [
      { label: "放課後ゾンビ接近", groups: [{ type: "zombie", count: 8, interval: 1.1 }] },
      { label: "小悪魔インプ飛来", groups: [{ type: "zombie", count: 7, interval: 0.95 }, { type: "imp", count: 6, interval: 0.88, delay: 3.2 }] },
      { label: "スライム＆爆弾インプ", groups: [{ type: "slime", count: 5, interval: 1.4 }, { type: "bomberImp", count: 2, interval: 2.2, delay: 1.8 }, { type: "golem", count: 3, interval: 2.3, delay: 3.0 }] },
      { label: "屋上ワイバーン襲来", groups: [{ type: "wyvern", count: 5, interval: 1.35 }, { type: "runner", count: 8, interval: 0.72, delay: 2.0 }, { type: "golem", count: 3, interval: 2.2, delay: 5.5 }] },
      { label: "紅蓮デーモン＆爆弾部隊", groups: [{ type: "ironGolem", count: 3, interval: 2.6 }, { type: "bomberImp", count: 4, interval: 1.7, delay: 1.5 }, { type: "demon", count: 4, interval: 1.7, delay: 2.8 }, { type: "imp", count: 7, interval: 0.75, delay: 5.5 }] },
      { label: "最終波・校長ゾンビ＆竜の衛兵", groups: [{ type: "ironGolem", count: 2, interval: 2.3 }, { type: "bomberImp", count: 3, interval: 1.8, delay: 1.8 }, { type: "bossPrincipal", count: 1, interval: 1, delay: 3.2 }, { type: "wyvern", count: 5, interval: 1.25, delay: 5.0 }, { type: "demon", count: 3, interval: 1.6, delay: 7.5 }] },
    ],
  },
  {
    id: 1,
    name: "理科室・渡り廊下",
    subtitle: "実験電源床＆薬品通路・難関合流戦",
    theme: "science",
    difficultyMul: 1.28,
    startGold: BASE_START_GOLD,
    lives: 12,
    hint: "紫枠の「実験電源床」は攻撃速度+25%！緑の「薬品通路」とテスラコイルで重装甲を突破しよう。",
    paths: [
      [[0, 2], [5, 2], [5, 4], [10, 4], [10, 2], [14, 2]],
      [[0, 6], [5, 6], [5, 4], [10, 4], [10, 6], [14, 6]],
    ],
    terrain: [
      { type: "power", c: 6, r: 3 }, { type: "power", c: 8, r: 3 },
      { type: "power", c: 6, r: 5 }, { type: "power", c: 8, r: 5 },
      { type: "acid", c: 6, r: 4 }, { type: "acid", c: 7, r: 4 }, { type: "acid", c: 8, r: 4 },
    ],
    props: [
      { type: "lab", c: 2, r: 0 }, { type: "lab", c: 7, r: 1 }, { type: "lab", c: 12, r: 0 },
      { type: "lab", c: 2, r: 8 }, { type: "lab", c: 7, r: 7 }, { type: "plant", c: 13, r: 4 },
    ],
    waves: [
      { label: "両廊下から偵察", groups: [{ type: "zombie", count: 8, interval: 1.0, path: 0 }, { type: "imp", count: 6, interval: 0.95, path: 1, delay: 1.0 }] },
      { label: "スライム＆爆弾インプ", groups: [{ type: "slime", count: 6, interval: 1.3, path: 0 }, { type: "bomberImp", count: 3, interval: 1.8, path: 1, delay: 1.0 }, { type: "wyvern", count: 5, interval: 1.2, path: 1, delay: 2.4 }] },
      { label: "紅蓮デーモン進軍", groups: [{ type: "demon", count: 5, interval: 1.6, path: 0 }, { type: "ghost", count: 8, interval: 0.8, path: 1, delay: 1.5 }] },
      { label: "アイアンゴーレム＆爆弾隊", groups: [{ type: "ironGolem", count: 3, interval: 2.4, path: 0 }, { type: "bomberImp", count: 4, interval: 1.5, path: 0, delay: 1.2 }, { type: "ironGolem", count: 3, interval: 2.4, path: 1, delay: 1.4 }, { type: "imp", count: 8, interval: 0.65, path: 1, delay: 4.5 }] },
      { label: "フレイムドレイク出現", groups: [{ type: "drake", count: 4, interval: 2.2, path: 0 }, { type: "wyvern", count: 7, interval: 1.0, path: 1, delay: 1.0 }, { type: "demon", count: 4, interval: 1.5, path: 0, delay: 5.0 }] },
      { label: "魔軍総攻撃", groups: [{ type: "ironGolem", count: 4, interval: 2.0, path: 0 }, { type: "bomberImp", count: 5, interval: 1.4, path: 1, delay: 0.6 }, { type: "demon", count: 6, interval: 1.3, path: 1, delay: 1.2 }, { type: "drake", count: 4, interval: 1.9, path: 0, delay: 4.0 }] },
      { label: "最終波・魔王教頭ディアブロ", groups: [{ type: "demon", count: 5, interval: 1.35, path: 1 }, { type: "bossDemon", count: 1, interval: 1, path: 0, delay: 2.8 }, { type: "drake", count: 3, interval: 2.0, path: 1, delay: 5.0 }, { type: "wyvern", count: 6, interval: 1.0, path: 0, delay: 7.5 }] },
    ],
  },
  {
    id: 2,
    name: "夜の体育館",
    subtitle: "スポットライト＆魔方陣・超高難度決戦",
    theme: "gym",
    difficultyMul: 1.52,
    startGold: BASE_START_GOLD,
    lives: 14,
    hint: "高難度！持ち越し部費・地形ボーナス・Lv.5覚醒・指揮官必殺技を総動員して竜王を迎え撃とう。",
    paths: [
      [[0, 4], [4, 4], [4, 7], [10, 7], [10, 4], [14, 4]],
      [[7, 0], [7, 3], [10, 3], [10, 4], [14, 4]],
    ],
    terrain: [
      { type: "spotlight", c: 5, r: 5 }, { type: "spotlight", c: 8, r: 5 }, { type: "spotlight", c: 11, r: 5 },
      { type: "highground", c: 5, r: 2 }, { type: "highground", c: 8, r: 2 },
      { type: "power", c: 11, r: 3 },
      { type: "cursed", c: 7, r: 7 }, { type: "cursed", c: 9, r: 3 }, { type: "cursed", c: 11, r: 4 },
    ],
    props: [
      { type: "hoop", c: 1, r: 1 }, { type: "mat", c: 2, r: 6 }, { type: "locker", c: 12, r: 1 },
      { type: "mat", c: 12, r: 7 }, { type: "plant", c: 0, r: 0 }, { type: "plant", c: 14, r: 0 },
    ],
    waves: [
      { label: "二方向からの前衛", groups: [{ type: "zombie", count: 10, interval: 0.85, path: 0 }, { type: "imp", count: 8, interval: 0.8, path: 1, delay: 1.5 }] },
      { label: "ワイバーン＆爆弾インプ", groups: [{ type: "wyvern", count: 7, interval: 1.05, path: 1 }, { type: "bomberImp", count: 4, interval: 1.6, path: 0, delay: 0.8 }, { type: "slime", count: 6, interval: 1.15, path: 0, delay: 1.4 }] },
      { label: "鉄甲ゴーレム軍団", groups: [{ type: "ironGolem", count: 4, interval: 2.1, path: 0 }, { type: "demon", count: 5, interval: 1.45, path: 1, delay: 1.5 }] },
      { label: "火竜ドレイク＆爆破隊", groups: [{ type: "drake", count: 4, interval: 2.0, path: 0 }, { type: "bomberImp", count: 5, interval: 1.35, path: 1, delay: 0.8 }, { type: "wyvern", count: 8, interval: 0.9, path: 1, delay: 1.5 }, { type: "imp", count: 9, interval: 0.62, path: 0, delay: 4.5 }] },
      { label: "悪魔と巨兵の猛攻", groups: [{ type: "ironGolem", count: 5, interval: 1.85, path: 0 }, { type: "demon", count: 6, interval: 1.25, path: 1, delay: 1.0 }, { type: "drake", count: 4, interval: 1.9, path: 0, delay: 4.0 }] },
      { label: "魔王ディアブロ再臨", groups: [{ type: "bossDemon", count: 1, interval: 1, path: 0 }, { type: "bomberImp", count: 4, interval: 1.5, path: 1, delay: 1.2 }, { type: "drake", count: 4, interval: 1.9, path: 1, delay: 2.0 }, { type: "wyvern", count: 7, interval: 0.95, path: 0, delay: 4.5 }] },
      { label: "竜とゴーレムの総攻撃", groups: [{ type: "ironGolem", count: 6, interval: 1.65, path: 0 }, { type: "drake", count: 6, interval: 1.65, path: 1, delay: 1.2 }, { type: "demon", count: 6, interval: 1.2, path: 0, delay: 4.0 }] },
      { label: "最終波・エンシェントドラゴン降臨", groups: [{ type: "ironGolem", count: 4, interval: 1.8, path: 1 }, { type: "bomberImp", count: 5, interval: 1.5, path: 0, delay: 1.2 }, { type: "bossDragon", count: 1, interval: 1, path: 0, delay: 2.6 }, { type: "drake", count: 5, interval: 1.75, path: 1, delay: 4.8 }, { type: "bossDemon", count: 1, interval: 1, path: 1, delay: 9.5 }, { type: "wyvern", count: 8, interval: 0.9, path: 0, delay: 11 }] },
    ],
  },
];

function buildStageGrid(stage) {
  // 0 = buildable, 1 = path, 2 = prop/blocked, 3 = spawn, 4 = goal
  const grid = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(0));
  for (const path of stage.paths) {
    for (let i = 0; i < path.length - 1; i++) {
      let [c, r] = path[i];
      const [tc, tr] = path[i + 1];
      grid[r][c] = 1;
      while (c !== tc || r !== tr) {
        if (c !== tc) c += Math.sign(tc - c);
        else if (r !== tr) r += Math.sign(tr - r);
        grid[r][c] = 1;
      }
    }
  }
  for (const path of stage.paths) {
    const [sc, sr] = path[0];
    const [gc, gr] = path[path.length - 1];
    grid[sr][sc] = 3;
    grid[gr][gc] = 4;
  }
  for (const prop of stage.props) {
    if (grid[prop.r]?.[prop.c] === 0) grid[prop.r][prop.c] = 2;
  }
  return grid;
}

function buildTerrainMap(stage) {
  const map = Array.from({ length: TD_ROWS }, () => Array(TD_COLS).fill(null));
  for (const t of stage.terrain || []) {
    if (map[t.r] && t.c >= 0 && t.c < TD_COLS) map[t.r][t.c] = t.type;
  }
  return map;
}

function pathToPixels(path) {
  return path.map(([c, r]) => ({
    x: c * TILE_SIZE + TILE_SIZE / 2,
    y: r * TILE_SIZE + TILE_SIZE / 2,
  }));
}
