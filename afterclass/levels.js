"use strict";

const MAP_WIDTH = 480;
const MAP_HEIGHT = 288;
const BOUNDS = { x: 22, y: 40, w: 436, h: 226 };

const ITEMS = [
  { name: "チョーク", art: "chalk" },
  { name: "ねむりミスト", art: "mist" },
  { name: "上ばき", art: "shoe" },
  { name: "ストップウォッチ", art: "watch", hint: "6秒間、巡回をスローに" },
  { name: "体育館シューズ", art: "runner", hint: "6秒間、走る速さアップ" },
  { name: "黒板消し", art: "eraser", hint: "粉で追跡と警戒を解除" },
];

const obstacle = (type, x, y, w, h, variant = 0) => ({ type, x, y, w, h, variant });
const wall = (left, right, y = 191) => obstacle("wall", left, y, right - left, 11);
const patrol = (role, facing, speed, points) => ({ role, facing, speed, points });

const LEVELS = [
  {
    name: "2年B組の教室",
    plate: "2-B",
    theme: "classroom",
    start: [40, 154],
    key: [410, 73],
    exit: [440, 238],
    keyText: "教室の鍵を拾う",
    exitText: "廊下の出口を開ける",
    guidance: "窓際の鍵を拾い、廊下の出口を開けよう。",
    inventory: [3, 2, 1],
    corridor: 191,
    walls: [wall(22, 59), wall(95, 377), wall(414, 458)],
    furniture: [
      obstacle("cabinet", 29, 48, 34, 13),
      obstacle("podium", 209, 55, 59, 18),
      obstacle("plant", 438, 48, 14, 12),
      ...[91, 126, 161].flatMap((y, row) => [111, 181, 251, 321].map((x, col) =>
        obstacle("desk", x, y, 29, 13, (row * 2 + col) % 5))),
      obstacle("hallLockers", 46, 251, 73, 12),
      obstacle("hallLockers", 243, 251, 83, 12, 1),
      obstacle("plant", 30, 244, 14, 12, 1),
    ],
    boxes: [
      { x: 58, y: 148, variant: 0, mobile: true },
      { x: 393, y: 146, variant: 1, mobile: false },
      { x: 157, y: 244, variant: 2, mobile: false },
    ],
    supplies: [{ x: 90, y: 66, item: 0 }, { x: 303, y: 224, item: 1 }],
    guards: [
      patrol("teacher", 2.45, 21, [[355, 68], [285, 68], [285, 114], [355, 114], [375, 114], [375, 68]]),
      patrol("student", 2.95, 19, [[235, 149], [160, 149], [160, 116], [236, 116]]),
    ],
  },
  {
    name:"夕暮れ商店街", theme:"street", start:[46,187], key:[416,60], exit:[440,238],
    inventory:[2,2,1], walls:[],
    furniture:[
      obstacle("shop",80,52,83,46,0), obstacle("shop",190,52,102,46,1),
      obstacle("shop",330,52,61,46,2), obstacle("van",111,158,66,29,0),
      obstacle("van",279,158,74,29,1), obstacle("stall",181,210,99,19),
    ],
    boxes:[{x:62,y:187,mobile:true,variant:0},{x:312,y:77,mobile:false,variant:1},{x:370,y:207,mobile:false,variant:2}],
    supplies:[{x:97,y:202,item:3},{x:236,y:174,item:2},{x:428,y:178,item:5}],
    guards:[
      patrol("teacher",0,27,[[49,109],[425,109]]),
      patrol("student",Math.PI,24,[[408,200],[74,200],[74,145],[408,145]]),
      patrol("student2",0,26,[[210,189],[210,109],[308,109],[308,146]]),
    ],
  },
  {
    name:"夜の貨物港", theme:"port", start:[44,61], key:[422,178], exit:[440,238],
    inventory:[2,1,1], walls:[],
    furniture:[
      obstacle("cargo",91,48,47,90,0), obstacle("cargo",174,83,112,35,1),
      obstacle("cargo",325,48,49,89,2), obstacle("cargo",68,169,111,32,1),
      obstacle("cargo",218,145,42,69,2), obstacle("cargo",303,170,89,31,0),
    ],
    boxes:[{x:60,y:61,mobile:true,variant:2},{x:197,y:178,mobile:false,variant:1},{x:393,y:68,mobile:false,variant:0}],
    supplies:[{x:155,y:73,item:4},{x:285,y:197,item:1},{x:344,y:250,item:5}],
    guards:[
      patrol("teacher",Math.PI,32,[[420,132],[154,132],[154,60],[304,60],[304,132]]),
      patrol("student",0,27,[[47,152],[198,152],[198,226],[47,226]]),
      patrol("student2",0,30,[[277,152],[423,152],[423,221],[277,221]]),
      patrol("teacher",Math.PI,26,[[397,246],[62,246]]),
    ],
  },
];

const ROOMS = [
  { name:"きしむ床", hint:"黄の床は忍び足で。走ると音が響く。", color:"#ffdb78", spots:[[75,112],[289,114],[410,169]] },
  { name:"横断信号", hint:"横断歩道の赤い光が消えたら渡ろう。箱も感知される。", color:"#ff8376", spots:[[49,65],[241,112],[412,190]] },
  { name:"巡回灯", hint:"黄色い光が動く方向を見て進もう。箱の中でも照らされると巡回が来る。", color:"#ffe479", spots:[[46,156],[300,60],[413,91]] },
];
const ROUNDS = ["下見", "逆ルート", "配電盤", "連続解除"];

function makeRound(index, round) {
  const base = LEVELS[index];
  const room = ROOMS[index];
  const level = { ...base };
  const [west, middle, east] = room.spots;
  const westExit = [43,235];
  level.key = [base.key, west, middle, east][round];
  level.exit = round % 2 ? westExit : base.exit;
  level.keyText = "金色の鍵を拾う";
  level.exitText = "緑の扉を開ける";
  level.guards = base.guards.map((guard, i) => ({
    ...guard, speed:guard.speed * (.77 + .075 * round + .038 * index),
    points: (round + i) % 2 ? [...guard.points].reverse() : guard.points,
  }));
  if (round === 3) level.guards.push(patrol("student2", Math.PI, 22+index, [[388,240],[91,240]]));
  level.panels = round === 3 ? [middle, [390,221]] : round === 2 ? [[85,221]] : [];
  level.zones = [west, [208,231], middle, [351,225]].slice(0,round+1);
  if (round === 1) level.zones[0] = east;
  if (index === 1) level.zones = [[411,129],[57,129],[239,129],[310,129]].slice(0,round+1);
  if (index === 2) level.zones = [[407,151],[159,151],[298,67],[344,226]].slice(0,round+1);
  level.guidance = room.hint;
  return level;
}

const HEROES = [
  {name:"スミレ", role:"放送委員", colors:["#38203f","#793966","#ffd1b1","#804785","#502357","#ffaece"]},
  {name:"ハル", role:"陸上部", colors:["#492039","#b35425","#ffcd96","#ffb324","#214957","#ef5546"]},
  {name:"ミオ", role:"生徒会", colors:["#172744","#147876","#ffd0af","#fff1ed","#204768","#59dace"]},
  {name:"ソウ", role:"図書委員", colors:["#212039","#38456a","#ffd3b5","#9ba45a","#393348","#bb784b"]},
  {name:"アカリ", role:"美術部", colors:["#622a44","#e7673b","#ffccac","#ff946c","#65478d","#ffcb55"]},
];
