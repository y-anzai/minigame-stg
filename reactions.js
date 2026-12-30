"use strict";

// Shared Character & CPU Reaction Bubble + Emotion FX + Per-Character Neural Voice Engine
window.GameReactions = (() => {
  const VOICE_STORAGE_KEY = "minigame_voice_v1";
  let voiceEnabled = true;
  try {
    const saved = localStorage.getItem(VOICE_STORAGE_KEY);
    if (saved !== null) voiceEnabled = saved !== "false";
  } catch {}

  let voices = [];
  let audioCtx = null;
  let lastSpeakAt = 0;
  let lastSlotAt = { player: 0, enemy: 0 };
  const lastSituationAt = Object.create(null);
  const lastLineByKey = Object.create(null);
  const audioCache = new Map();
  let currentAudio = null;
  let activeHost = null;
  let layerEl = null;
  const slotTimers = { player: null, enemy: null };
  let styleInjected = false;

  const SITUATION_COOLDOWNS = {
    select: 280,
    start: 2000,
    place: 14000,
    capture: 7500,
    upgrade: 8500,
    awaken: 1200,
    repair: 9500,
    skill: 900,
    pinch: 8000,
    boss: 2000,
    appear: 2000,
    attack: 8500,
    taunt: 9000,
    panic: 9000,
    skillHit: 6000,
    defeated: 1500,
    win: 500,
    lose: 500,
    // AFTER CLASS lively stealth pacing
    ac_hide: 4200,
    ac_unhide: 4800,
    ac_key: 800,
    ac_panel: 1200,
    ac_chalk: 3200,
    ac_mist: 2600,
    ac_dash: 2600,
    ac_eraser: 2400,
    ac_kick: 2200,
    ac_escape: 4200,
    ac_alert: 4200,
    ac_suspicious: 5500,
    ac_sleep: 3200,
    ac_stun: 2800,
    ac_lost: 4800,
    ac_caught: 500,
  };

  const MOOD_FX = {
    select:     { badge: "⭐✨", label: "よろしく！", anim: "rx-jump",  color: "#ffd16b" },
    place:      { badge: "🛠️✨", label: "配置完了！", anim: "rx-pop",   color: "#9ee8ff" },
    repair:     { badge: "🔧✨", label: "修理完了！", anim: "rx-jump",  color: "#67e0a3" },
    awaken:     { badge: "👑⚡", label: "最終覚醒!!", anim: "rx-burst", color: "#ffe066" },
    stealth:    { badge: "📦🤫", label: "潜伏中…",   anim: "rx-pop",   color: "#c0adf3" },
    item:       { badge: "🎒✨", label: "アイテム!",  anim: "rx-jump",  color: "#7ad7f0" },
    key:        { badge: "🔑✨", label: "鍵GET!!",   anim: "rx-burst", color: "#ffd16b" },
    panel:      { badge: "⚡🔓", label: "電源ON!!",  anim: "rx-burst", color: "#67e0a3" },
    escape:     { badge: "💨✨", label: "振り切った!", anim: "rx-jump", color: "#86d6b2" },
    sleep:      { badge: "💤😴", label: "ぐっすり…", anim: "rx-droop", color: "#c0adf3" },
    stun:       { badge: "💫💥", label: "ひるみ!!",  anim: "rx-shake", color: "#ff9b85" },
    suspicious: { badge: "❓👀", label: "不審…",     anim: "rx-smug",  color: "#ffd16b" },
    hyped:      { badge: "🔥✨", label: "ノリノリ！", anim: "rx-jump",  color: "#ffd16b" },
    skill:      { badge: "⚡💥", label: "必殺技!!",   anim: "rx-burst", color: "#ffe066" },
    pinch:      { badge: "💦😱", label: "ピンチ！",   anim: "rx-shake", color: "#ff6b85" },
    smug:       { badge: "😏💢", label: "挑発！",     anim: "rx-smug",  color: "#ff8566" },
    panic:      { badge: "💦❗", label: "焦り！",     anim: "rx-shake", color: "#c0adf3" },
    boss:       { badge: "👑🔥", label: "BOSS降臨",   anim: "rx-burst", color: "#ff4d6d" },
    win:        { badge: "🎉👑", label: "大勝利！",   anim: "rx-jump",  color: "#86d6b2" },
    lose:       { badge: "😢💧", label: "くやしい…",  anim: "rx-droop", color: "#8aa0c2" },
    calm:       { badge: "✨",   label: "作戦開始",   anim: "rx-pop",   color: "#9ee8ff" },
  };

  // Character definitions (5 playable commanders + 3 CPU factions + Boss) with neural voice clips
  const CAST = {
    "hero-0": {
      name: "スミレ",
      role: "放送委員",
      img: "assets/hero-0.webp",
      isHeroSheet: true,
      color: "#e88fff",
      voice: { gender: "female", pitch: 1.24, rate: 1.14, blip: 660 },
      lines: {
        select:  [{ text: "放送委員のスミレだよ！マイクテストよし、みんなを応援するね！", clip: "hero-0-select.mp3" }],
        start:   [{ text: "校内放送、テスト完了！作戦スタートだよ！", clip: "hero-0-start.mp3" }],
        place:   [{ text: "ここに配置だね！いいポジションだよ！", clip: "hero-0-place.mp3" }],
        capture: [
          { text: "ナイス！この調子で一気に広げよう！", clip: "hero-0-capture-0.mp3" },
          { text: "いいリズム！コンボが止まらないね！", clip: "hero-0-capture-1.mp3" },
        ],
        upgrade: [{ text: "設備パワーアップ！出力全開でいくよ！", clip: "hero-0-upgrade.mp3" }],
        awaken:  [{ text: "わぁっ、最終覚醒！まぶしいくらい最強だね！", clip: "hero-0-awaken.mp3" }],
        repair:  [{ text: "修理完了！ピカピカに直ったよ！", clip: "hero-0-repair.mp3" }],
        skill:   [{ text: "校内放送、最大ボリューム！みんな一気にいってー！", clip: "hero-0-skill.mp3" }],
        pinch: [
          { text: "わっ、危ないっ！すぐ立て直さないと！", clip: "hero-0-pinch-0.mp3" },
          { text: "きゃっ、押されてる！防衛ラインを支えて！", clip: "hero-0-pinch-1.mp3" },
        ],
        boss:    [{ text: "緊急放送！すっごく大きい反応が近づいてるよ！", clip: "hero-0-boss.mp3" }],
        win:     [{ text: "やったぁ！大勝利を校内放送で流しちゃお！", clip: "hero-0-win.mp3" }],
        lose:    [{ text: "うぅ、放送が途切れちゃった…次は絶対リベンジしよう！", clip: "hero-0-lose.mp3" }],
        ac_hide:   [{ text: "しーっ！段ボールの中なら絶対バレないよ！", clip: "hero-0-ac_hide.mp3" }],
        ac_unhide: [{ text: "よし、今がチャンス！飛び出すよ！", clip: "hero-0-ac_unhide.mp3" }],
        ac_key:    [{ text: "やったぁ、鍵ゲット！このまま出口へ急ごう！", clip: "hero-0-ac_key.mp3" }],
        ac_panel:  [{ text: "配電盤オン！ロックが外れたよ！", clip: "hero-0-ac_panel.mp3" }],
        ac_chalk:  [{ text: "あっちだよー！チョークの音で誘導しちゃお！", clip: "hero-0-ac_chalk.mp3" }],
        ac_mist:   [{ text: "ふわぁ〜っとねむりミスト！おやすみなさーい！", clip: "hero-0-ac_mist.mp3" }],
        ac_dash:   [{ text: "スピードアップ！風みたいにすり抜けるよ！", clip: "hero-0-ac_dash.mp3" }],
        ac_eraser: [{ text: "黒板消しスモーク！もくもくで撒いちゃお！", clip: "hero-0-ac_eraser.mp3" }],
        ac_kick:   [{ text: "えいっ！今のうちに一気に通り抜けるよ！", clip: "hero-0-ac_kick.mp3" }],
        ac_escape: [{ text: "ふぅ〜、危なかったぁ！ギリギリ振り切ったよ！", clip: "hero-0-ac_escape.mp3" }],
      },
    },
    "hero-1": {
      name: "ハル",
      role: "陸上部",
      img: "assets/hero-1.webp",
      isHeroSheet: true,
      color: "#ffbe42",
      voice: { gender: "male", pitch: 1.04, rate: 1.24, blip: 520 },
      lines: {
        select:  [{ text: "陸上部のハルだ！スピード勝負なら俺に任せろよな！", clip: "hero-1-select.mp3" }],
        start:   [{ text: "よっしゃー！ウォーミングアップ完了、ぶっ飛ばすぜ！", clip: "hero-1-start.mp3" }],
        place:   [{ text: "よし、配置完了！バンバン撃ち込んでやれ！", clip: "hero-1-place.mp3" }],
        capture: [
          { text: "オラァ！スピード勝負なら負けねぇぜ！", clip: "hero-1-capture-0.mp3" },
          { text: "最高だ！この勢いのまま突き進めー！", clip: "hero-1-capture-1.mp3" },
        ],
        upgrade: [{ text: "パワーアップ完了！もっと速く、もっと強く！", clip: "hero-1-upgrade.mp3" }],
        awaken:  [{ text: "うおおお！限界突破のフル覚醒だぜーっ！", clip: "hero-1-awaken.mp3" }],
        repair:  [{ text: "メンテ完了！まだまだ走れるぜ！", clip: "hero-1-repair.mp3" }],
        skill:   [{ text: "全力スプリント発動！誰にも止められねぇぜ！", clip: "hero-1-skill.mp3" }],
        pinch: [
          { text: "くそっ、やられっぱなしじゃ終われねぇ！", clip: "hero-1-pinch-0.mp3" },
          { text: "うおっ、危ねぇ！ここから逆転してやるぜ！", clip: "hero-1-pinch-1.mp3" },
        ],
        boss:    [{ text: "でけぇのが来たな！燃えてきたぜー！", clip: "hero-1-boss.mp3" }],
        win:     [{ text: "ぶっちぎりのゴールイン！最高の勝利だぜ！", clip: "hero-1-win.mp3" }],
        lose:    [{ text: "くっそー、スタミナ切れか…もう一本勝負だ！", clip: "hero-1-lose.mp3" }],
        ac_hide:   [{ text: "ダンボール作戦開始！息を潜めるぜ！", clip: "hero-1-ac_hide.mp3" }],
        ac_unhide: [{ text: "待ってられねぇ！ここから一気に駆け抜けるぜ！", clip: "hero-1-ac_unhide.mp3" }],
        ac_key:    [{ text: "よっしゃ、鍵ゲットだぜ！ゴールまで一直線だ！", clip: "hero-1-ac_key.mp3" }],
        ac_panel:  [{ text: "電源オン！仕掛け突破、絶好調だぜ！", clip: "hero-1-ac_panel.mp3" }],
        ac_chalk:  [{ text: "そっちだぜ！チョークで気を引いてる間に抜ける！", clip: "hero-1-ac_chalk.mp3" }],
        ac_mist:   [{ text: "ねむりミスト炸裂！ぐっすり寝とけよな！", clip: "hero-1-ac_mist.mp3" }],
        ac_dash:   [{ text: "トップスピード突入！誰にも追いつけねぇぜ！", clip: "hero-1-ac_dash.mp3" }],
        ac_eraser: [{ text: "黒板消しの煙幕だ！一瞬でドロンしてやるぜ！", clip: "hero-1-ac_eraser.mp3" }],
        ac_kick:   [{ text: "オラァ！ナイスキック炸裂だぜーっ！", clip: "hero-1-ac_kick.mp3" }],
        ac_escape: [{ text: "ふっ、余裕で振り切ったぜ！スピードの勝利だな！", clip: "hero-1-ac_escape.mp3" }],
      },
    },
    "hero-2": {
      name: "ミオ",
      role: "生徒会",
      img: "assets/hero-2.webp",
      isHeroSheet: true,
      color: "#5cebd9",
      voice: { gender: "female", pitch: 1.12, rate: 1.08, blip: 590 },
      lines: {
        select:  [{ text: "生徒会のミオよ。秩序ある完璧な作戦で勝利へ導くわ。", clip: "hero-2-select.mp3" }],
        start:   [{ text: "生徒会より通達。秩序ある防衛作戦を開始します。", clip: "hero-2-start.mp3" }],
        place:   [{ text: "最適な配置ね。盤面を確実に固めましょう。", clip: "hero-2-place.mp3" }],
        capture: [
          { text: "見事な戦果ね。このまま優位を盤石にするわ。", clip: "hero-2-capture-0.mp3" },
          { text: "計画通り！素晴らしい連携よ。", clip: "hero-2-capture-1.mp3" },
        ],
        upgrade: [{ text: "設備のアップグレード完了。鉄壁の布陣ね。", clip: "hero-2-upgrade.mp3" }],
        awaken:  [{ text: "極限の覚醒ね…これなら誰にも破れないわ。", clip: "hero-2-awaken.mp3" }],
        repair:  [{ text: "修繕完了よ。設備の管理も指揮官の務めね。", clip: "hero-2-repair.mp3" }],
        skill:   [{ text: "生徒会緊急防衛令、発令！一歩も通さないわ！", clip: "hero-2-skill.mp3" }],
        pinch: [
          { text: "まずいわ、防衛線が揺らいでいる…すぐ補強を！", clip: "hero-2-pinch-0.mp3" },
          { text: "落ち着いて！まだ十分に立て直せるわ！", clip: "hero-2-pinch-1.mp3" },
        ],
        boss:    [{ text: "強大な敵性反応を確認。全戦力を集中させて！", clip: "hero-2-boss.mp3" }],
        win:     [{ text: "完璧な勝利ね。生徒会を代表して称賛するわ！", clip: "hero-2-win.mp3" }],
        lose:    [{ text: "申し訳ないわ…作戦を練り直して再挑戦しましょう。", clip: "hero-2-lose.mp3" }],
        ac_hide:   [{ text: "静かに…段ボールで視界を遮断するわ。", clip: "hero-2-ac_hide.mp3" }],
        ac_unhide: [{ text: "安全確認完了。移動を再開するわよ。", clip: "hero-2-ac_unhide.mp3" }],
        ac_key:    [{ text: "鍵を確保したわ。あとは出口へ向かうだけね。", clip: "hero-2-ac_key.mp3" }],
        ac_panel:  [{ text: "配電盤を解除。完璧な手順ね。", clip: "hero-2-ac_panel.mp3" }],
        ac_chalk:  [{ text: "チョークで陽動するわ。今のうちに通過しましょう。", clip: "hero-2-ac_chalk.mp3" }],
        ac_mist:   [{ text: "ねむりミスト展開。少し休んでいてもらうわ。", clip: "hero-2-ac_mist.mp3" }],
        ac_dash:   [{ text: "加速態勢！無駄のない動きで突破するわ！", clip: "hero-2-ac_dash.mp3" }],
        ac_eraser: [{ text: "煙幕で視界を遮断。追跡を解除したわよ。", clip: "hero-2-ac_eraser.mp3" }],
        ac_kick:   [{ text: "そこよ！一瞬の隙を突いて突破するわ！", clip: "hero-2-ac_kick.mp3" }],
        ac_escape: [{ text: "ふぅ…冷静に対処できたわね。続けましょう。", clip: "hero-2-ac_escape.mp3" }],
      },
    },
    "hero-3": {
      name: "ソウ",
      role: "図書委員",
      img: "assets/hero-3.webp",
      isHeroSheet: true,
      color: "#91b0ff",
      voice: { gender: "male", pitch: 0.92, rate: 1.04, blip: 460 },
      lines: {
        select:  [{ text: "図書委員のソウだよ。データ通りにスマートに勝とう。", clip: "hero-3-select.mp3" }],
        start:   [{ text: "戦術シミュレーション完了。静かに片付けよう。", clip: "hero-3-start.mp3" }],
        place:   [{ text: "計算通りの配置だね。効率は申し分ないよ。", clip: "hero-3-place.mp3" }],
        capture: [
          { text: "計算通りだ。効率よく戦線を広げられている。", clip: "hero-3-capture-0.mp3" },
          { text: "いい一手だね。相手の動きが読めてきたよ。", clip: "hero-3-capture-1.mp3" },
        ],
        upgrade: [{ text: "強化完了。費用対効果はバッチリだよ。", clip: "hero-3-upgrade.mp3" }],
        awaken:  [{ text: "理論値を超える覚醒だ…これで盤石だね。", clip: "hero-3-awaken.mp3" }],
        repair:  [{ text: "復旧完了。メンテナンスを怠らないのが勝因だよ。", clip: "hero-3-repair.mp3" }],
        skill:   [{ text: "静粛フィールド展開！全員、動きを止めてもらうよ。", clip: "hero-3-skill.mp3" }],
        pinch: [
          { text: "想定外の突破だ…！早急にリカバリーしないと！", clip: "hero-3-pinch-0.mp3" },
          { text: "まずいな、計算が狂い始めた。立て直そう！", clip: "hero-3-pinch-1.mp3" },
        ],
        boss:    [{ text: "規格外の数値だ…弱点を突いて確実に削ろう。", clip: "hero-3-boss.mp3" }],
        win:     [{ text: "見事な完全勝利だ。記録に残しておこう。", clip: "hero-3-win.mp3" }],
        lose:    [{ text: "うーん、データ不足だったか…次は必ず読み勝つよ。", clip: "hero-3-lose.mp3" }],
        ac_hide:   [{ text: "段ボールに潜伏。死角に入れば完璧だね。", clip: "hero-3-ac_hide.mp3" }],
        ac_unhide: [{ text: "巡回が離れたね。今のうちに進もう。", clip: "hero-3-ac_unhide.mp3" }],
        ac_key:    [{ text: "鍵を入手したよ。脱出ルートを計算しよう。", clip: "hero-3-ac_key.mp3" }],
        ac_panel:  [{ text: "配電盤を操作完了。これで出口が開くはずだ。", clip: "hero-3-ac_panel.mp3" }],
        ac_chalk:  [{ text: "音を立てて誘導するよ。誘導成功だね。", clip: "hero-3-ac_chalk.mp3" }],
        ac_mist:   [{ text: "催眠ミスト散布。これで安全に通過できるよ。", clip: "hero-3-ac_mist.mp3" }],
        ac_dash:   [{ text: "時間と速度をコントロール！計算通りだ。", clip: "hero-3-ac_dash.mp3" }],
        ac_eraser: [{ text: "チョーク粉で煙幕展開！警戒をリセットしたよ。", clip: "hero-3-ac_eraser.mp3" }],
        ac_kick:   [{ text: "隙あり！今のうちに距離を取ろう！", clip: "hero-3-ac_kick.mp3" }],
        ac_escape: [{ text: "危なかった…でも計画通りに振り切れたね。", clip: "hero-3-ac_escape.mp3" }],
      },
    },
    "hero-4": {
      name: "アカリ",
      role: "美術部",
      img: "assets/hero-4.webp",
      isHeroSheet: true,
      color: "#ff8a6b",
      voice: { gender: "female", pitch: 1.32, rate: 1.18, blip: 720 },
      lines: {
        select:  [{ text: "美術部のアカリだよー！ド派手なアートで勝っちゃおっ！", clip: "hero-4-select.mp3" }],
        start:   [{ text: "さあ、校舎をド派手に彩っちゃうよー！", clip: "hero-4-start.mp3" }],
        place:   [{ text: "ここに置いたら映えるねっ！いい感じー！", clip: "hero-4-place.mp3" }],
        capture: [
          { text: "わーい！めっちゃ映える大勝利ムードっ！", clip: "hero-4-capture-0.mp3" },
          { text: "ドッカーンと決まったね！最高のアートだよ！", clip: "hero-4-capture-1.mp3" },
        ],
        upgrade: [{ text: "キラッキラに進化したよ！カッコいいーっ！", clip: "hero-4-upgrade.mp3" }],
        awaken:  [{ text: "うわーっ！伝説級の傑作が完成しちゃったーっ！", clip: "hero-4-awaken.mp3" }],
        repair:  [{ text: "お直し完了っ！新品みたいにピカピカだよ！", clip: "hero-4-repair.mp3" }],
        skill:   [{ text: "レインボーペイント、発射ーっ！ド派手にいくよ！", clip: "hero-4-skill.mp3" }],
        pinch: [
          { text: "うわーん、せっかくの作品が壊されちゃうっ！", clip: "hero-4-pinch-0.mp3" },
          { text: "やばいやばい！すぐ直して反撃しよーっ！", clip: "hero-4-pinch-1.mp3" },
        ],
        boss:    [{ text: "うわっ、すっごいインパクトのボス来たー！", clip: "hero-4-boss.mp3" }],
        win:     [{ text: "大傑作のフィナーレ！やったね、おめでとーっ！", clip: "hero-4-win.mp3" }],
        lose:    [{ text: "あちゃー、描き直しだね…次はもっと派手に決めるぞー！", clip: "hero-4-lose.mp3" }],
        ac_hide:   [{ text: "段ボールハウスにイン！かくれんぼ大作戦だよっ！", clip: "hero-4-ac_hide.mp3" }],
        ac_unhide: [{ text: "じゃじゃーん！こっそり再登場っ！", clip: "hero-4-ac_unhide.mp3" }],
        ac_key:    [{ text: "キラキラの鍵みーっけ！出口へレッツゴー！", clip: "hero-4-ac_key.mp3" }],
        ac_panel:  [{ text: "パチッとスイッチオン！どんどん行っちゃおー！", clip: "hero-4-ac_panel.mp3" }],
        ac_chalk:  [{ text: "そーれっ、チョーク投げ！あっち向いてホイっ！", clip: "hero-4-ac_chalk.mp3" }],
        ac_mist:   [{ text: "ふしぎなねむりミスト！すやすやタイムだよー！", clip: "hero-4-ac_mist.mp3" }],
        ac_dash:   [{ text: "びゅーんとダッシュ！キラキラ残像ついちゃうかもっ！", clip: "hero-4-ac_dash.mp3" }],
        ac_eraser: [{ text: "まっしろ煙幕ドッカーン！ニンジャみたいに逃げちゃお！", clip: "hero-4-ac_eraser.mp3" }],
        ac_kick:   [{ text: "どっかーん！見事な一撃決まったよーっ！", clip: "hero-4-ac_kick.mp3" }],
        ac_escape: [{ text: "わーい、ギリギリセーフ！ドキドキしたねーっ！", clip: "hero-4-ac_escape.mp3" }],
      },
    },
    "cpu-2": {
      name: "風紀・先生軍",
      fantasyName: "紅蓮帝国",
      role: "CPU 紅軍",
      img: "assets/cpu-red.webp",
      isHeroSheet: false,
      color: "#ff5d73",
      voice: { gender: "male", pitch: 0.78, rate: 1.06, blip: 360 },
      lines: {
        start:    [{ text: "こらっ！放課後に勝手に陣取りとは何事だ！指導するぞ！", clip: "cpu-2-start.mp3" }],
        taunt:    [{ text: "ふっ、甘い甘い！その拠点は没収させてもらうぞ！", clip: "cpu-2-taunt.mp3" }],
        panic:    [{ text: "なっ…生徒ごときに押されるとは！立て直せーっ！", clip: "cpu-2-panic.mp3" }],
        skillHit: [{ text: "ぐわっ！？なんだこの威力は…油断したぞ！", clip: "cpu-2-panic.mp3" }],
        defeated: [{ text: "ばかな…完璧な指導計画が…見事だ、降参する！", clip: "cpu-2-defeated.mp3" }],
      },
    },
    "cpu-3": {
      name: "オカルト部",
      fantasyName: "紫紺魔導国",
      role: "CPU 紫軍",
      img: "assets/cpu-purple.webp",
      isHeroSheet: false,
      color: "#b975ff",
      voice: { gender: "male", pitch: 0.9, rate: 0.98, blip: 410 },
      lines: {
        start:    [{ text: "ククク…闇の儀式を始めるよ。邪魔はさせないぜ？", clip: "cpu-3-start.mp3" }],
        taunt:    [{ text: "フフフ、読めていたよ。その拠点はいただくね？", clip: "cpu-3-taunt.mp3" }],
        panic:    [{ text: "ちっ…水晶の予言が外れただと！？まずいな…", clip: "cpu-3-panic.mp3" }],
        skillHit: [{ text: "うぐっ！強烈な光だ…目がくらむっ！", clip: "cpu-3-panic.mp3" }],
        defeated: [{ text: "ぐはっ…闇の力が霧散していく…覚えてろよぉ！", clip: "cpu-3-defeated.mp3" }],
      },
    },
    "cpu-4": {
      name: "暴走運動部",
      fantasyName: "黄金騎士団",
      role: "CPU 橙軍",
      img: "assets/cpu-orange.webp",
      isHeroSheet: false,
      color: "#ff9f43",
      voice: { gender: "male", pitch: 0.85, rate: 1.22, blip: 430 },
      lines: {
        start:    [{ text: "うおおお！筋肉と根性で全部押しつぶしてやるぜー！", clip: "cpu-4-start.mp3" }],
        taunt:    [{ text: "ガハハハ！パワーが違いすぎるぜ！もらったー！", clip: "cpu-4-taunt.mp3" }],
        panic:    [{ text: "うおっ！？なんだこの反撃は！筋トレが足りねぇか！？", clip: "cpu-4-panic.mp3" }],
        skillHit: [{ text: "ぬわぁっ！効いたぜ…だが俺の魂は折れねぇ！", clip: "cpu-4-panic.mp3" }],
        defeated: [{ text: "ぐおおお…完敗だ！いい汗かかせてもらったぜ！", clip: "cpu-4-defeated.mp3" }],
      },
    },
    "cpu-boss": {
      name: "魔王・校長軍",
      role: "BOSS",
      img: "assets/cpu-boss.webp",
      isHeroSheet: false,
      color: "#ff4d6d",
      voice: { gender: "male", pitch: 0.62, rate: 0.92, blip: 240 },
      lines: {
        appear:   [{ text: "ガハハハ！この校舎は我が軍団が支配する！覚悟せよ！", clip: "cpu-boss-appear.mp3" }],
        attack:   [{ text: "フハハハ！貴様らの城など一撃で砕いてくれるわ！", clip: "cpu-boss-attack.mp3" }],
        defeated: [{ text: "グオオオッ！ばかな、生徒ごときにこの我が敗れるとはーっ！", clip: "cpu-boss-defeated.mp3" }],
      },
    },
    "guard-teacher": {
      name: "巡回・先生",
      role: "先生",
      img: "assets/cpu-red.webp",
      isHeroSheet: false,
      color: "#ff6b7d",
      voice: { gender: "male", pitch: 0.78, rate: 1.06, blip: 360 },
      lines: {
        ac_alert:      [{ text: "こらっ！放課後に何をしている！そこを動くなーっ！", clip: "guard-teacher-ac_alert.mp3" }],
        ac_suspicious: [{ text: "ん？今、何か変な音がしなかったか…？", clip: "guard-teacher-ac_suspicious.mp3" }],
        ac_sleep:      [{ text: "ふぁぁ…なんだ急に眠気が…ぐぅ…", clip: "guard-teacher-ac_sleep.mp3" }],
        ac_stun:       [{ text: "うわっ！？な、何をするんだーっ！", clip: "guard-teacher-ac_stun.mp3" }],
        ac_lost:       [{ text: "あれっ？どこへ消えたんだ…気のせいか？", clip: "guard-teacher-ac_lost.mp3" }],
        ac_caught:     [{ text: "はい確保ーっ！職員室まで来なさい！", clip: "guard-teacher-ac_caught.mp3" }],
      },
    },
    "guard-student": {
      name: "風紀・生徒",
      role: "見回り生徒",
      img: "assets/cpu-orange.webp",
      isHeroSheet: false,
      color: "#ffab52",
      voice: { gender: "male", pitch: 0.96, rate: 1.12, blip: 440 },
      lines: {
        ac_alert:      [{ text: "あーっ！見つけたぞ！ちょっと待てーっ！", clip: "guard-student-ac_alert.mp3" }],
        ac_suspicious: [{ text: "あれ？今の段ボール、ちょっと動かなかった？", clip: "guard-student-ac_suspicious.mp3" }],
        ac_sleep:      [{ text: "うぅ…なんだか眠く…おやすみぃ…", clip: "guard-student-ac_sleep.mp3" }],
        ac_stun:       [{ text: "いたっ！？くそっ、やりやがったなー！", clip: "guard-student-ac_stun.mp3" }],
        ac_lost:       [{ text: "あれれ？見失っちゃったよ…どこ行ったんだ？", clip: "guard-student-ac_lost.mp3" }],
        ac_caught:     [{ text: "捕まえたぞーっ！もう逃げられないからな！", clip: "guard-student-ac_caught.mp3" }],
      },
    },
    "guard-security": {
      name: "夜間警備員",
      role: "警備員",
      img: "assets/cpu-purple.webp",
      isHeroSheet: false,
      color: "#b975ff",
      voice: { gender: "male", pitch: 0.72, rate: 0.96, blip: 320 },
      lines: {
        ac_alert:      [{ text: "不審者発見！止まれ、確保する！", clip: "guard-security-ac_alert.mp3" }],
        ac_suspicious: [{ text: "誰かいるのか…ライトで確認する！", clip: "guard-security-ac_suspicious.mp3" }],
        ac_sleep:      [{ text: "ぐっ…ガスか…意識が…", clip: "guard-security-ac_sleep.mp3" }],
        ac_stun:       [{ text: "ぐわっ！不意打ちとは卑怯な！", clip: "guard-security-ac_stun.mp3" }],
        ac_lost:       [{ text: "くそっ、見失ったか…警戒を続ける！", clip: "guard-security-ac_lost.mp3" }],
        ac_caught:     [{ text: "確保完了！観念しなさい！", clip: "guard-security-ac_caught.mp3" }],
      },
    },
  };

  function resolveAssetPrefix() {
    const path = location.pathname || "";
    if (path.includes("/defense/") || path.includes("/conquest/") || path.includes("/afterclass/")) return "../";
    return "";
  }

  function loadVoices() {
    if (!("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    const ja = all.filter((v) => /ja/i.test(v.lang));
    if (ja.length) voices = ja;
  }

  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickVoice(gender) {
    if (!voices.length) loadVoices();
    if (!voices.length) return null;
    const femaleRe = /kyoko|nanami|o-ren|haruka|ayumi|sayaka|female|google 日本語/i;
    const maleRe = /otoya|keita|hattori|ichiro|male/i;
    if (gender === "male") {
      return voices.find((v) => maleRe.test(v.name)) || voices[voices.length - 1] || voices[0];
    }
    return voices.find((v) => femaleRe.test(v.name)) || voices[0];
  }

  function playVoiceBlip(baseFreq = 520, mood = "calm") {
    try {
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;
      const steps = mood === "skill" || mood === "boss" || mood === "awaken"
        ? [1, 1.25, 1.5]
        : mood === "pinch" || mood === "panic"
          ? [1.1, 0.9]
          : [1, 1.18];
      steps.forEach((mul, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(baseFreq * mul, now + i * 0.045);
        gain.gain.setValueAtTime(0.0008, now + i * 0.045);
        gain.gain.linearRampToValueAtTime(0.036, now + i * 0.045 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.045 + 0.065);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.075);
      });
    } catch {}
  }

  function stopCurrentVoice() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch {}
      currentAudio = null;
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  function isSpeakingNow() {
    if (currentAudio && !currentAudio.paused && !currentAudio.ended) return true;
    if ("speechSynthesis" in window && window.speechSynthesis.speaking) return true;
    return false;
  }

  function speakWebSpeech(text, voiceCfg, priority = false, onEnd = null) {
    if (!("speechSynthesis" in window)) {
      if (onEnd) onEnd();
      return false;
    }
    try {
      const synth = window.speechSynthesis;
      if (priority) synth.cancel();
      else if (synth.speaking) return false;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "ja-JP";
      const chosen = pickVoice(voiceCfg.gender);
      if (chosen) utter.voice = chosen;
      utter.pitch = Math.max(0.5, Math.min(1.6, voiceCfg.pitch || 1));
      utter.rate = Math.max(0.8, Math.min(1.4, voiceCfg.rate || 1.1));
      utter.volume = 0.88;
      if (onEnd) {
        utter.onend = onEnd;
        utter.onerror = onEnd;
      }
      synth.speak(utter);
      return true;
    } catch {
      if (onEnd) onEnd();
      return false;
    }
  }

  function speakLine(text, clipName, voiceCfg, mood, priority = false, onEnd = null) {
    if (!voiceEnabled) return false;
    if (!priority && isSpeakingNow()) return false;
    if (priority) stopCurrentVoice();

    // Try pre-generated neural voice clip first for consistent high-quality character voice
    if (clipName) {
      const url = `${resolveAssetPrefix()}assets/voices/${clipName}`;
      try {
        let audio = audioCache.get(url);
        if (!audio) {
          audio = new Audio(url);
          audio.preload = "auto";
          audioCache.set(url, audio);
        }
        audio.currentTime = 0;
        audio.volume = 0.94;
        currentAudio = audio;
        const cleanup = () => {
          if (currentAudio === audio) currentAudio = null;
          if (onEnd) onEnd();
        };
        audio.onended = cleanup;
        audio.onerror = () => {
          if (currentAudio === audio) currentAudio = null;
          playVoiceBlip(voiceCfg.blip || 540, mood);
          speakWebSpeech(text, voiceCfg, priority, onEnd);
        };
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (currentAudio === audio) currentAudio = null;
            playVoiceBlip(voiceCfg.blip || 540, mood);
            if (onEnd) onEnd();
          });
        }
        return true;
      } catch {}
    }

    playVoiceBlip(voiceCfg.blip || 540, mood);
    return speakWebSpeech(text, voiceCfg, priority, onEnd);
  }

  function injectStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const style = document.createElement("style");
    style.textContent = `
      .rx-dock-wrap {
        position: relative;
        width: 100%;
        height: 46px;
        margin: 0 0 6px;
        border-radius: 10px;
        background: linear-gradient(135deg, #181424, #201a2e);
        border: 1px solid #3c3450;
        overflow: hidden;
        flex: none;
      }
      .rx-dock {
        position: relative;
        width: 100%;
        height: 100%;
      }
      .rx-dock .rx-layer {
        position: relative;
        inset: auto;
        width: 100%;
        height: 100%;
        display: flex;
        align-items: stretch;
        gap: 6px;
        padding: 3px;
        pointer-events: auto;
      }
      .rx-dock .rx-layer:empty::before {
        content: "💬 ボイス・セリフ表示エリア";
        margin: auto;
        font-size: .72rem;
        color: rgba(184, 176, 198, 0.42);
        letter-spacing: .06em;
        pointer-events: none;
      }
      .rx-dock .rx-card,
      .rx-dock .rx-card.slot-player,
      .rx-dock .rx-card.slot-enemy {
        position: relative;
        left: auto;
        right: auto;
        top: auto;
        bottom: auto;
        flex: 1 1 0;
        min-width: 0;
        max-width: none;
        height: 100%;
        padding: 3px 24px 3px 5px;
        border-radius: 8px;
        background: rgba(30, 24, 46, 0.94);
        box-shadow: none;
        transform: translateY(4px) scale(0.98);
      }
      .rx-dock .rx-card.show,
      .rx-dock .rx-card.slot-player.show,
      .rx-dock .rx-card.slot-enemy.show {
        transform: translateY(0) scale(1);
      }
      .rx-dock .rx-card.dismissing,
      .rx-dock .rx-card.slot-player.dismissing,
      .rx-dock .rx-card.slot-enemy.dismissing {
        transform: translateY(-4px) scale(0.96) !important;
      }
      .rx-dock-wrap .arena-toast:not([hidden]) {
        position: absolute !important;
        inset: 3px !important;
        left: 3px !important;
        right: 3px !important;
        top: 3px !important;
        bottom: 3px !important;
        transform: none !important;
        width: auto !important;
        max-width: none !important;
        margin: 0 !important;
        border-radius: 7px !important;
        display: flex !important;
        align-items: center;
        justify-content: center;
        z-index: 8;
        font-size: .78rem !important;
        padding: 0 12px !important;
      }
      .rx-dock-wrap .ac-cutin:not([hidden]),
      .rx-dock-wrap .skill-cutin:not([hidden]) {
        position: absolute !important;
        inset: 0 !important;
        top: 0 !important;
        bottom: 0 !important;
        transform: none !important;
        padding: 3px 12px !important;
        z-index: 9 !important;
        animation: rx-dock-flash 1.15s ease forwards !important;
      }
      .rx-dock-wrap .ac-cutin img,
      .rx-dock-wrap .skill-cutin img {
        width: 36px !important;
        height: 36px !important;
        border-radius: 7px !important;
      }
      .rx-dock-wrap .ac-cutin strong,
      .rx-dock-wrap .skill-cutin strong {
        font-size: .95rem !important;
      }
      @keyframes rx-dock-flash {
        0% { opacity: 0; }
        12% { opacity: 1; }
        82% { opacity: 1; }
        100% { opacity: 0; }
      }
      @media (max-width: 680px), (pointer: coarse) {
        .rx-dock-wrap { height: 38px; margin-bottom: 4px; border-radius: 8px; }
        .rx-dock .rx-layer { padding: 2px; }
        .rx-dock .rx-layer:empty::before { font-size: .64rem; }
        .rx-dock-wrap .ac-cutin img,
        .rx-dock-wrap .skill-cutin img { width: 28px !important; height: 28px !important; }
        .rx-dock-wrap .ac-cutin strong,
        .rx-dock-wrap .skill-cutin strong { font-size: .84rem !important; }
        .rx-dock-wrap .arena-toast { font-size: .7rem !important; }
      }
      @media (orientation: landscape) and (max-height: 540px) {
        .rx-dock .rx-card { padding: 1px 20px 1px 4px; gap: 5px; }
        .rx-dock .rx-avatar-wrap { width: 22px; height: 22px; border-width: 1.5px; }
      }
      html[data-force-landscape="true"] .rx-dock .rx-card { padding: 1px 20px 1px 4px; gap: 5px; }
      html[data-force-landscape="true"] .rx-dock .rx-avatar-wrap { width: 22px; height: 22px; border-width: 1.5px; }
      .rx-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        z-index: 6;
      }
      .rx-layer.rx-fixed {
        position: fixed;
        inset: 0;
        z-index: 9999;
      }
      .rx-card {
        position: absolute;
        display: flex;
        align-items: center;
        gap: 7px;
        max-width: min(295px, 46%);
        padding: 4px 24px 4px 5px;
        border-radius: 11px;
        background: rgba(18, 14, 30, 0.74);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        border: 1.5px solid color-mix(in srgb, var(--rx-accent, #ffd16b) 80%, transparent);
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
        color: #f8f3ff;
        opacity: 0;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transform: translateY(-8px) scale(0.95);
        transition: opacity .16s ease, transform .18s cubic-bezier(.2, 1.3, .4, 1);
      }
      .rx-card.show {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
      .rx-card.dismissing {
        opacity: 0 !important;
        transform: translateY(-10px) scale(0.92) !important;
        pointer-events: none;
      }
      .rx-card.slot-player { left: 8px; top: 6px; }
      .rx-card.slot-enemy { right: 8px; top: 6px; }
      .rx-close {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        font-size: .72rem;
        line-height: 1;
        color: rgba(244, 238, 248, 0.62);
        pointer-events: none;
      }
      .rx-avatar-wrap {
        position: relative;
        width: 32px;
        height: 32px;
        border-radius: 8px;
        overflow: hidden;
        flex: none;
        border: 1.5px solid var(--rx-accent, #ffd16b);
        background: #fff4e0;
      }
      .rx-avatar {
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: center 15%;
        image-rendering: pixelated;
        display: block;
      }
      .rx-avatar.hero-crop {
        object-position: 16% 12%;
        transform: scale(1.38);
        transform-origin: 20% 18%;
      }
      .rx-badge {
        display: none;
      }
      .rx-body { display: grid; gap: 1px; min-width: 0; }
      .rx-head {
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: .64rem;
        line-height: 1;
      }
      .rx-name { font-weight: 800; color: var(--rx-accent, #ffd16b); white-space: nowrap; }
      .rx-mood {
        padding: 1px 5px;
        border-radius: 999px;
        font-size: .56rem;
        font-weight: 800;
        background: rgba(255,255,255,0.12);
        color: #fff;
        white-space: nowrap;
      }
      .rx-wave {
        font-size: .64rem;
        color: #86d6b2;
        animation: rx-pulse .6s ease-in-out infinite;
      }
      .rx-text {
        margin: 0;
        font-size: .73rem;
        font-weight: 700;
        line-height: 1.24;
        color: #ffffff;
        text-shadow: 0 1px 3px rgba(0,0,0,0.75);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .rx-card.rx-jump .rx-avatar-wrap { animation: rx-jump .4s ease-in-out 2; }
      .rx-card.rx-burst .rx-avatar-wrap { animation: rx-burst .32s cubic-bezier(.18, 1.4, .4, 1); }
      .rx-card.rx-shake .rx-avatar-wrap { animation: rx-shake .32s ease-in-out 2; }
      .rx-card.rx-smug .rx-avatar-wrap { animation: rx-smug .5s ease-in-out 2; }
      .rx-card.rx-droop .rx-avatar-wrap { filter: saturate(0.65) brightness(0.9); }
      .rx-card.speaking .rx-avatar-wrap { box-shadow: 0 0 10px var(--rx-accent, #ffd16b); }
      @keyframes rx-jump {
        0%, 100% { transform: translateY(0); }
        45% { transform: translateY(-4px) scale(1.06); }
      }
      @keyframes rx-burst {
        0% { transform: scale(0.78); }
        60% { transform: scale(1.08); }
        100% { transform: scale(1); }
      }
      @keyframes rx-shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-3px) rotate(-2deg); }
        75% { transform: translateX(3px) rotate(2deg); }
      }
      @keyframes rx-smug {
        0%, 100% { transform: rotate(0); }
        50% { transform: rotate(-4deg) scale(1.05); }
      }
      @keyframes rx-pulse {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      @media (max-width: 680px), (pointer: coarse) {
        .rx-card.slot-player,
        .rx-card.slot-enemy {
          left: 50%;
          right: auto;
          top: 4px;
          max-width: min(320px, calc(100% - 10px));
          padding: 3px 22px 3px 4px;
          gap: 6px;
          border-radius: 9px;
          transform: translate(-50%, -8px) scale(0.95);
        }
        .rx-card.slot-player.show,
        .rx-card.slot-enemy.show {
          transform: translate(-50%, 0) scale(1);
        }
        .rx-card.slot-player.dismissing,
        .rx-card.slot-enemy.dismissing {
          transform: translate(-50%, -10px) scale(0.92) !important;
        }
        .rx-avatar-wrap { width: 26px; height: 26px; border-radius: 6px; }
        .rx-head { font-size: .58rem; gap: 4px; }
        .rx-mood { font-size: .52rem; padding: 1px 4px; }
        .rx-text { font-size: .67rem; line-height: 1.2; -webkit-line-clamp: 1; }
      }
    `;
    document.head.append(style);
  }

  function ensureLayer(container) {
    injectStyles();
    const isModalOrBody = !container || container === document.body || container.tagName === "DIALOG";
    const dock = !isModalOrBody ? document.getElementById("rx-dock") : null;
    const host = dock || (isModalOrBody ? (container || document.body) : container);
    const isBody = host === document.body;
    if (activeHost === host && layerEl && layerEl.isConnected) return layerEl;
    activeHost = host;
    if (!isBody && !host.classList.contains("rx-dock") && getComputedStyle(host).position === "static") {
      host.style.position = "relative";
    }
    layerEl = host.querySelector(":scope > .rx-layer");
    if (!layerEl) {
      layerEl = document.createElement("div");
      layerEl.className = "rx-layer" + (isBody ? " rx-fixed" : "");
      layerEl.setAttribute("aria-live", "polite");
      host.append(layerEl);
    }
    return layerEl;
  }

  function pickEntry(speakerId, cast, situation, customText) {
    if (customText) return { text: customText, clip: null };
    const pool = cast.lines?.[situation];
    if (!Array.isArray(pool) || !pool.length) return null;
    if (pool.length === 1) return pool[0];
    const key = `${speakerId}:${situation}`;
    const lastIdx = lastLineByKey[key];
    let idx = Math.floor(Math.random() * pool.length);
    if (idx === lastIdx) idx = (idx + 1) % pool.length;
    lastLineByKey[key] = idx;
    return pool[idx];
  }

  function show({
    container,
    speakerId,
    situation = "start",
    mood = "calm",
    text = "",
    slot = "player",
    priority = false,
    fantasy = false,
    duration = 2400,
    customName = "",
  }) {
    const cast = CAST[speakerId];
    if (!cast) return;
    const now = performance.now();

    // Balanced pacing: per-situation cooldown + slot spacing so reactions stay lively without spamming
    const sitKey = `${slot}:${situation}`;
    const sitCd = SITUATION_COOLDOWNS[situation] ?? 6500;
    if (!priority) {
      if (now - (lastSituationAt[sitKey] || 0) < sitCd) return;
      if (now - (lastSlotAt[slot] || 0) < 2000) return;
      if (now - lastSpeakAt < 1000) return;
    } else {
      if (now - (lastSlotAt[slot] || 0) < 260) return;
    }

    const entry = pickEntry(speakerId, cast, situation, text);
    if (!entry || !entry.text) return;

    const layer = ensureLayer(container);
    if (!layer) return;

    lastSlotAt[slot] = now;
    lastSituationAt[sitKey] = now;
    lastSpeakAt = now;

    const fx = MOOD_FX[mood] || MOOD_FX.calm;
    const prefix = resolveAssetPrefix();
    const displayName = customName || (fantasy && cast.fantasyName ? cast.fantasyName : cast.name);

    // On mobile/touch screens, only show ONE slim top banner at a time so bubbles never pile up!
    const compactSingle = window.matchMedia?.("(max-width: 680px), (pointer: coarse)")?.matches;
    if (compactSingle) {
      layer.querySelectorAll(".rx-card").forEach((el) => el.remove());
      for (const k of ["player", "enemy"]) {
        if (slotTimers[k]) { clearTimeout(slotTimers[k]); slotTimers[k] = null; }
      }
    } else {
      const prev = layer.querySelector(`.rx-card.slot-${slot}`);
      if (prev) prev.remove();
      if (slotTimers[slot]) clearTimeout(slotTimers[slot]);
    }

    const card = document.createElement("div");
    card.className = `rx-card slot-${slot} ${fx.anim}`;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "セリフを閉じる");
    card.title = "タップで閉じる";
    card.style.setProperty("--rx-accent", mood === "pinch" ? "#ff5e7e" : (cast.color || fx.color));

    const avatarWrap = document.createElement("div");
    avatarWrap.className = "rx-avatar-wrap";
    const img = document.createElement("img");
    img.className = "rx-avatar" + (cast.isHeroSheet ? " hero-crop" : "");
    img.src = prefix + cast.img;
    img.alt = displayName;
    avatarWrap.append(img);

    const body = document.createElement("div");
    body.className = "rx-body";
    const head = document.createElement("div");
    head.className = "rx-head";
    const nameEl = document.createElement("span");
    nameEl.className = "rx-name";
    nameEl.textContent = displayName;
    const moodEl = document.createElement("span");
    moodEl.className = "rx-mood";
    moodEl.textContent = `${fx.badge} ${fx.label}`;
    head.append(nameEl, moodEl);

    const textEl = document.createElement("p");
    textEl.className = "rx-text";
    textEl.textContent = entry.text;
    body.append(head, textEl);

    const closeHint = document.createElement("span");
    closeHint.className = "rx-close";
    closeHint.setAttribute("aria-hidden", "true");
    closeHint.textContent = "✕";

    card.append(avatarWrap, body, closeHint);
    layer.append(card);

    let dismissed = false;
    const dismiss = (stopVoice = false) => {
      if (dismissed) return;
      dismissed = true;
      if (slotTimers[slot]) { clearTimeout(slotTimers[slot]); slotTimers[slot] = null; }
      if (stopVoice && card.classList.contains("speaking")) stopCurrentVoice();
      card.classList.add("dismissing");
      setTimeout(() => card.remove(), 160);
    };

    card.addEventListener("pointerdown", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      dismiss(true);
    });

    requestAnimationFrame(() => card.classList.add("show"));

    const spoke = speakLine(entry.text, entry.clip, cast.voice, mood, priority, () => {
      card.classList.remove("speaking");
    });
    if (spoke) {
      card.classList.add("speaking");
      const wave = document.createElement("span");
      wave.className = "rx-wave";
      wave.textContent = "🔊";
      head.append(wave);
    }

    slotTimers[slot] = setTimeout(() => dismiss(false), duration);
  }

  function preview(speakerId, container = document.body) {
    show({
      container: container || document.body,
      speakerId,
      situation: "select",
      mood: "select",
      slot: "player",
      priority: true,
      duration: 3200,
    });
  }

  function clear() {
    stopCurrentVoice();
    if (layerEl) layerEl.replaceChildren();
    for (const k of ["player", "enemy"]) {
      if (slotTimers[k]) { clearTimeout(slotTimers[k]); slotTimers[k] = null; }
    }
  }

  function setVoiceEnabled(flag) {
    voiceEnabled = !!flag;
    try { localStorage.setItem(VOICE_STORAGE_KEY, String(voiceEnabled)); } catch {}
    if (!voiceEnabled) stopCurrentVoice();
  }

  function isVoiceEnabled() {
    return voiceEnabled;
  }

  function bindVoiceButton(btn) {
    if (!btn) return;
    const sync = () => {
      btn.textContent = voiceEnabled ? "VOICE ON" : "VOICE OFF";
      btn.setAttribute("aria-pressed", String(voiceEnabled));
    };
    sync();
    btn.addEventListener("click", () => {
      setVoiceEnabled(!voiceEnabled);
      sync();
      if (voiceEnabled) {
        playVoiceBlip(640, "hyped");
      }
    });
  }

  if (document.head) injectStyles();
  else document.addEventListener("DOMContentLoaded", injectStyles, { once: true });

  return {
    show,
    preview,
    clear,
    setVoiceEnabled,
    isVoiceEnabled,
    bindVoiceButton,
  };
})();
