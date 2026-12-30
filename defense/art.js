"use strict";

const TDArt = (() => {
  const BACKDROP_SCALE = 3;
  const INK = "#22172b";
  const classroomOak = new Image();
  const classroomOakReady = new Promise(resolve => {
    classroomOak.addEventListener("load", () => resolve(true), { once: true });
    classroomOak.addEventListener("error", () => resolve(false), { once: true });
  });
  classroomOak.src = "assets/classroom-oak.webp";

  const COMMANDER_CASTLE_THEMES = [
    { rim: "#e88fff", roof: "#7c3f8a", roofLight: "#b868cc", flag: "#ff8cc6", stone: "#d6cfe0", stoneDark: "#9b91ad", trim: "#ffd16b" }, // スミレ
    { rim: "#ffbe42", roof: "#c95a28", roofLight: "#ff904d", flag: "#ffe066", stone: "#e3d6c8", stoneDark: "#a89582", trim: "#fff0a6" }, // ハル
    { rim: "#5cebd9", roof: "#1a7a85", roofLight: "#49c6cf", flag: "#7ef5e8", stone: "#d2e0e3", stoneDark: "#8fa7b0", trim: "#e6fffb" }, // ミオ
    { rim: "#91b0ff", roof: "#3a4f7a", roofLight: "#6987c2", flag: "#b2c76b", stone: "#d5d8e0", stoneDark: "#8e96ab", trim: "#d4e2ff" }, // ソウ
    { rim: "#ff8a6b", roof: "#d4533f", roofLight: "#ff886b", flag: "#ffda66", stone: "#e6d5d0", stoneDark: "#ad938d", trim: "#ffe8a3" }, // アカリ
  ];

  const THEMES = {
    classroom: {
      floor: "#9e7a5c",
      floorAlt: "#926f53",
      groove: "#7e5e46",
      path: "#676073",
      pathTile: "#5b5568",
      pathEdge: "#8b8199",
      wall: "#534857",
      trim: "#b89f82",
    },
    science: {
      floor: "#677c7b",
      floorAlt: "#5d7171",
      groove: "#4f6263",
      path: "#495663",
      pathTile: "#414c59",
      pathEdge: "#7793a0",
      wall: "#3a4954",
      trim: "#8eb2ab",
    },
    gym: {
      floor: "#ad8056",
      floorAlt: "#a1764e",
      groove: "#8a623f",
      path: "#594f66",
      pathTile: "#4e445c",
      pathEdge: "#8a78a1",
      wall: "#433a52",
      trim: "#d4b07e",
    },
  };

  function setupCanvas(canvas, scale = 1) {
    const width = Math.round(MAP_WIDTH * scale);
    const height = Math.round(MAP_HEIGHT * scale);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(width / MAP_WIDTH, 0, 0, height / MAP_HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(Math.round(x * 3) / 3, Math.round(y * 3) / 3, Math.round(w * 3) / 3, Math.round(h * 3) / 3);
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function paintRoomLight(ctx, theme) {
    const lab = theme === "science";
    const gym = theme === "gym";
    const length = gym ? 145 : lab ? 68 : 105;
    const opening = lab ? 34 : gym ? 58 : 44;
    const lit = lab ? "#d6fcff45" : gym ? "#fff2c353" : "#ffe2a66b";
    const slant = lab ? 6 : gym ? 23 : 42;
    for (let x = 17; x + opening < MAP_WIDTH - 9; x += gym ? 108 : 89) {
      const light = ctx.createLinearGradient(x, 4, x + slant, length);
      light.addColorStop(0, lit);
      light.addColorStop(1, "#ffffff00");
      ctx.fillStyle = light;
      const paneWidth = (opening - 3) / 2;
      for (const pane of [0, paneWidth + 3]) {
        const left = x + pane;
        ctx.beginPath();
        ctx.moveTo(left, 4);
        ctx.lineTo(left + paneWidth, 4);
        ctx.lineTo(left + paneWidth + slant, length);
        ctx.lineTo(left + slant, length);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function paintRoomEdges(ctx, stage, theme) {
    rect(ctx, 0, 0, MAP_WIDTH, 4, theme.wall);
    rect(ctx, 0, MAP_HEIGHT - 3, MAP_WIDTH, 3, theme.wall);
    rect(ctx, 0, 4, 3, MAP_HEIGHT - 7, theme.wall);
    rect(ctx, MAP_WIDTH - 3, 4, 3, MAP_HEIGHT - 7, theme.wall);
    const gym = stage.theme === "gym";
    const opening = stage.theme === "science" ? 34 : gym ? 58 : 44;
    for (let x = 17; x + opening < MAP_WIDTH - 9; x += gym ? 108 : 89) {
      rect(ctx, x, 1, opening, 2.5, theme.trim);
      rect(ctx, x + opening / 2 - 1, 1, 2, 3, theme.wall);
    }
  }

  function paintWoodFloor(ctx, theme, gym) {
    const boardHeight = gym ? 5 : 8;
    const boardLength = gym ? 126 : 76;
    rect(ctx, 0, 0, MAP_WIDTH, MAP_HEIGHT, theme.floor);
    for (let row = 0; row * boardHeight < MAP_HEIGHT; row++) {
      const y = row * boardHeight;
      const offset = (row * 29 + (row % 3) * 11) % boardLength;
      for (let index = 0, x = -offset; x < MAP_WIDTH; x += boardLength, index++) {
        const grain = (row * 107 + index * 73) % 131;
        const w = boardLength - 1;
        if (grain % 7 < 3) rect(ctx, x, y, w, boardHeight - .5, theme.floorAlt);
        rect(ctx, x + 1, y, w - 1, .6, "#ffecce29");
        rect(ctx, x, y + boardHeight - .65, w, .65, theme.groove);
        rect(ctx, x + boardLength - 1, y, .8, boardHeight, "#39251a73");
        for (let thread = 0; thread < 3; thread++) {
          const start = (grain + thread * 13) % (boardLength - 30);
          rect(ctx, x + start, y + 1.2 + thread, 9 + (grain * (thread + 1)) % 21, .33,
            thread % 2 ? "#fbd1ad29" : "#452d1c29");
        }
        if (!gym && grain % 13 === 0) {
          ctx.strokeStyle = "#60463164";
          ctx.lineWidth = .6;
          ctx.beginPath();
          ctx.ellipse(x + 20, y + 4, 4 + grain % 4, 1.3, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
  }

  function buildStageBackdrop(stage, grid, terrainMap) {
    const off = document.createElement("canvas");
    const ctx = setupCanvas(off, BACKDROP_SCALE);
    const t = THEMES[stage.theme] || THEMES.classroom;
    const lab = stage.theme === "science";
    if (stage.theme === "classroom" && classroomOak.complete && classroomOak.naturalWidth) {
      rect(ctx, 0, 0, MAP_WIDTH, MAP_HEIGHT, t.floor);
      ctx.save();
      ctx.globalAlpha = .72;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(classroomOak, 0, 0, MAP_WIDTH, MAP_HEIGHT);
      ctx.restore();
    } else if (!lab) {
      paintWoodFloor(ctx, t, stage.theme === "gym");
    }

    // Base floor tiles
    for (let r = 0; r < TD_ROWS; r++) {
      for (let c = 0; c < TD_COLS; c++) {
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const cell = grid[r][c];
        if (cell === 1 || cell === 3 || cell === 4) {
          rect(ctx, x, y, TILE_SIZE, TILE_SIZE, t.path);
          rect(ctx, x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4, t.pathTile);
          rect(ctx, x + 2, y + 2, TILE_SIZE - 4, 1.5, t.pathEdge + "44");
          rect(ctx, x + TILE_SIZE / 2, y + 2, 1, TILE_SIZE - 4, "#00000018");
          rect(ctx, x + 2, y + TILE_SIZE / 2, TILE_SIZE - 4, 1, "#00000018");
        } else {
          if (lab) {
            rect(ctx, x, y, TILE_SIZE, TILE_SIZE, (r + c) % 2 ? t.floor : t.floorAlt);
            rect(ctx, x, y + TILE_SIZE - 1, TILE_SIZE, 1, t.groove);
            rect(ctx, x + TILE_SIZE - 1, y, 1, TILE_SIZE, t.groove);
            rect(ctx, x + 1, y + 1, TILE_SIZE - 2, 1, "#ffffff14");
          }
          if (cell === 0) {
            rect(ctx, x + 4, y + 4, 3, 1, "#ffffff22");
            rect(ctx, x + 4, y + 4, 1, 3, "#ffffff22");
            rect(ctx, x + TILE_SIZE - 7, y + TILE_SIZE - 5, 3, 1, "#ffffff22");
            rect(ctx, x + TILE_SIZE - 5, y + TILE_SIZE - 7, 1, 3, "#ffffff22");
          }
        }
        // Short scuffs follow the grain on wood and vary in direction on tile.
        for (let mark = 0; mark < 5; mark++) {
          const seed = (r * 977 + c * 353 + mark * 103) % 997;
          const u = x + 3 + seed % (TILE_SIZE - 9);
          const v = y + 3 + (seed * 17) % (TILE_SIZE - 7);
          const tiled = lab || cell === 1;
          rect(ctx, u, v, tiled ? 1.2 : 3 + seed % 3, tiled ? 1.4 : .5,
            mark % 2 ? "#fff1d229" : "#120f1a26");
        }
        const terr = terrainMap?.[r]?.[c];
        if (terr) drawTerrainTile(ctx, terr, x, y);
      }
    }

    if (stage.theme === "gym") {
      ctx.strokeStyle = "#f4e6c844";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(18, 18, MAP_WIDTH - 36, MAP_HEIGHT - 36);
      ctx.beginPath();
      ctx.arc(MAP_WIDTH / 2, MAP_HEIGHT / 2, 42, 0, Math.PI * 2);
      ctx.stroke();
    }

    const daylight = ctx.createLinearGradient(0, 0, MAP_WIDTH * .7, MAP_HEIGHT);
    daylight.addColorStop(0, stage.theme === "science" ? "#dbf7ff30" : "#ffdfa449");
    daylight.addColorStop(.55, "#ffffff00");
    daylight.addColorStop(1, "#272b6424");
    ctx.fillStyle = daylight;
    ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    paintRoomLight(ctx, stage.theme);
    paintRoomEdges(ctx, stage, t);

    // Path border edges
    for (let r = 0; r < TD_ROWS; r++) {
      for (let c = 0; c < TD_COLS; c++) {
        const cell = grid[r][c];
        if (cell !== 1 && cell !== 3 && cell !== 4) continue;
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;
        const isPath = (rr, cc) => {
          const v = grid[rr]?.[cc];
          return v === 1 || v === 3 || v === 4;
        };
        if (!isPath(r - 1, c)) rect(ctx, x, y, TILE_SIZE, 2, t.pathEdge);
        if (!isPath(r + 1, c)) rect(ctx, x, y + TILE_SIZE - 2, TILE_SIZE, 2, "#241d2e88");
        if (!isPath(r, c - 1)) rect(ctx, x, y, 2, TILE_SIZE, t.pathEdge);
        if (!isPath(r, c + 1)) rect(ctx, x + TILE_SIZE - 2, y, 2, TILE_SIZE, "#241d2e88");
      }
    }

    // Directional arrows along paths
    ctx.fillStyle = "#ffd16b33";
    for (const path of stage.paths) {
      for (let i = 0; i < path.length - 1; i++) {
        const [c1, r1] = path[i];
        const [c2, r2] = path[i + 1];
        const dx = Math.sign(c2 - c1);
        const dy = Math.sign(r2 - r1);
        const midC = (c1 + c2) / 2;
        const midR = (r1 + r2) / 2;
        const cx = midC * TILE_SIZE + TILE_SIZE / 2;
        const cy = midR * TILE_SIZE + TILE_SIZE / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.atan2(dy, dx));
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-4, -4);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Draw cast shadows first so they never cover adjacent furniture.
    for (const prop of stage.props) {
      drawPropShadow(ctx, prop.type, prop.c * TILE_SIZE, prop.r * TILE_SIZE, stage.theme);
    }
    for (const prop of stage.props) {
      drawProp(ctx, prop.type, prop.c * TILE_SIZE, prop.r * TILE_SIZE);
    }

    // Spawn & Goal pads
    for (const path of stage.paths) {
      const [sc, sr] = path[0];
      const [gc, gr] = path[path.length - 1];
      drawSpawnPad(ctx, sc * TILE_SIZE, sr * TILE_SIZE);
      drawGoalPad(ctx, gc * TILE_SIZE, gr * TILE_SIZE);
    }

    return off;
  }

  function drawTerrainTile(ctx, type, x, y) {
    if (type === "highground") {
      // Raised wooden platform with amber trim
      rect(ctx, x + 2, y + 26, 28, 4, "#2c203355");
      rect(ctx, x + 2, y + 2, 28, 25, "#c99b63");
      rect(ctx, x + 3, y + 3, 26, 22, "#dfb57c");
      ctx.strokeStyle = "#ffd16b";
      ctx.lineWidth = 1.3;
      ctx.strokeRect(x + 2.5, y + 2.5, 27, 24);
      // Small range-up chevron
      ctx.fillStyle = "#5c3d1e88";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("▲射程", x + 16, y + 17);
    } else if (type === "power") {
      // Purple lab power floor
      rect(ctx, x + 2, y + 2, 28, 28, "#3e3359");
      rect(ctx, x + 4, y + 4, 24, 24, "#524375");
      ctx.strokeStyle = "#c0adf3";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2.5, y + 2.5, 27, 27);
      ctx.fillStyle = "#e4d8ff";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚡連射", x + 16, y + 18);
    } else if (type === "spotlight") {
      // Warm spotlight floor
      circle(ctx, x + 16, y + 16, 14, "#ffd16b33");
      circle(ctx, x + 16, y + 16, 10, "#ff9b8544");
      ctx.strokeStyle = "#ff9b85";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 2.5, y + 2.5, 27, 27);
      ctx.fillStyle = "#ffe5cc";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★火力", x + 16, y + 18);
    } else if (type === "wax") {
      // Slippery waxed hallway
      rect(ctx, x + 3, y + 3, 26, 26, "#7ad7f033");
      rect(ctx, x + 6, y + 7, 9, 2, "#d4f7ff66");
      rect(ctx, x + 14, y + 21, 10, 2, "#d4f7ff55");
    } else if (type === "acid") {
      // Bubbling lab chemical spill
      circle(ctx, x + 16, y + 16, 11, "#3eb87966");
      circle(ctx, x + 12, y + 14, 5, "#74f2af66");
      circle(ctx, x + 20, y + 19, 3.5, "#b2ffd488");
      circle(ctx, x + 18, y + 11, 2, "#d4ffe8aa");
    } else if (type === "cursed") {
      // Demon magic circle on path
      ctx.strokeStyle = "#e06697aa";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 6);
      ctx.lineTo(x + 24, y + 22);
      ctx.lineTo(x + 8, y + 22);
      ctx.closePath();
      ctx.stroke();
    }
  }

  function drawPropShadow(ctx, type, x, y, theme) {
    const height = { mat: 3, desk: 16, podium: 24, locker: 32, lab: 20, plant: 14, hoop: 31 }[type] ?? 12;
    const side = theme === "science" ? .12 : theme === "gym" ? .25 : .47;
    const length = height * (theme === "science" ? .35 : .68);
    const reach = height * side;
    const foot = y + 22;
    const shade = ctx.createLinearGradient(x + 14, foot, x + 14 + reach, foot + length);
    shade.addColorStop(0, "#251b2b70");
    shade.addColorStop(1, "#251b2b00");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(x + 4, foot);
    ctx.lineTo(x + 27, foot);
    ctx.lineTo(x + 25 + reach, foot + length);
    ctx.lineTo(x + 7 + reach, foot + length);
    ctx.closePath();
    ctx.fill();
  }

  function drawProp(ctx, type, x, y) {
    rect(ctx, x + 4, y + 6, 25, 22, "#23192944");
    if (type === "desk") {
      rect(ctx, x + 3, y + 5, 26, 17, INK);
      rect(ctx, x + 4, y + 6, 24, 11, "#d9a973");
      rect(ctx, x + 4, y + 6, 24, 3, "#f0c994");
      rect(ctx, x + 4, y + 17, 24, 4, "#9c6d48");
      rect(ctx, x + 9, y + 23, 14, 5, INK);
      rect(ctx, x + 10, y + 24, 12, 3, "#7c8d9e");
    } else if (type === "podium") {
      rect(ctx, x + 2, y + 4, 28, 22, INK);
      rect(ctx, x + 3, y + 5, 26, 14, "#c08959");
      rect(ctx, x + 3, y + 19, 26, 6, "#85593b");
      rect(ctx, x + 7, y + 8, 12, 6, "#f4eedc");
    } else if (type === "locker") {
      rect(ctx, x + 3, y + 3, 26, 24, INK);
      rect(ctx, x + 4, y + 4, 24, 22, "#7f8f9e");
      rect(ctx, x + 4, y + 4, 24, 4, "#a6b6c4");
      rect(ctx, x + 15, y + 8, 1.5, 18, "#4b5968");
      rect(ctx, x + 7, y + 10, 5, 2, "#4b5968");
      rect(ctx, x + 19, y + 10, 5, 2, "#4b5968");
    } else if (type === "lab") {
      rect(ctx, x + 2, y + 4, 28, 22, INK);
      rect(ctx, x + 3, y + 5, 26, 16, "#373c4a");
      rect(ctx, x + 3, y + 21, 26, 4, "#586275");
      rect(ctx, x + 7, y + 8, 5, 7, "#67e0a3");
      rect(ctx, x + 15, y + 9, 4, 6, "#ffd16b");
      rect(ctx, x + 21, y + 7, 5, 8, "#c0adf3");
    } else if (type === "plant") {
      circle(ctx, x + 16, y + 16, 11, INK);
      circle(ctx, x + 16, y + 16, 9, "#488f64");
      circle(ctx, x + 13, y + 13, 5, "#74c287");
      circle(ctx, x + 19, y + 18, 4, "#60ab74");
    } else if (type === "mat") {
      rect(ctx, x + 2, y + 5, 28, 22, INK);
      rect(ctx, x + 3, y + 6, 26, 20, "#6f8db8");
      rect(ctx, x + 5, y + 8, 22, 16, "#87a7d4");
      rect(ctx, x + 3, y + 15, 26, 2, "#57729c");
    } else if (type === "hoop") {
      rect(ctx, x + 4, y + 4, 24, 10, INK);
      rect(ctx, x + 5, y + 5, 22, 8, "#f0ebe3");
      rect(ctx, x + 11, y + 7, 10, 5, "#d65d5d");
      circle(ctx, x + 16, y + 18, 6, "#e67b45");
      circle(ctx, x + 16, y + 18, 4, "#3b2c3d");
    }
  }

  function drawSpawnPad(ctx, x, y) {
    rect(ctx, x + 2, y + 2, 28, 28, "#4c2234");
    rect(ctx, x + 4, y + 4, 24, 24, "#85314d");
    rect(ctx, x + 7, y + 7, 18, 18, "#c74864");
    ctx.fillStyle = "#ffe5ec";
    ctx.font = "bold 7px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IN", x + 16, y + 18.5);
  }

  function drawGoalPad(ctx, x, y) {
    // Ornate stone courtyard beneath the player's castle
    rect(ctx, x + 0.5, y + 0.5, 31, 31, "#241d2e");
    rect(ctx, x + 1.5, y + 1.5, 29, 29, "#3d364d");
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        rect(ctx, x + 2.5 + c * 6.8, y + 2.5 + r * 6.8, 6.1, 6.1, (r + c) % 2 ? "#4e4661" : "#443d57");
      }
    }
    ctx.strokeStyle = "#ffd16b88";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1.5, y + 1.5, 29, 29);
  }

  function drawBaseEmblem(ctx, x, y, hpRatio, time, commander = null, hitFlash = 0, showLabel = true) {
    // Castle & Dragon inspired Ultra-HD miniature fortress colored & rimmed by Commander!
    const theme = COMMANDER_CASTLE_THEMES[commander?.id ?? 0] || COMMANDER_CASTLE_THEMES[0];
    const danger = hpRatio <= 0.35;
    const damaged = hpRatio <= 0.72;
    const pulse = Math.sin(time * (danger ? 11 : 4.5));
    const shakeX = hitFlash > 0 ? Math.sin(time * 95) * 1.8 : 0;
    const rimColor = hitFlash > 0 ? "#ffffff" : (danger && pulse > 0 ? "#ff4d6d" : theme.rim);

    ctx.save();
    ctx.translate(x + shakeX, y);

    // Commander ownership glowing color rim (ground aura + silhouette halo)
    ctx.save();
    ctx.strokeStyle = rimColor;
    ctx.globalAlpha = danger ? 0.28 : 0.22;
    ctx.lineWidth = danger ? 5.6 : 4.6;
    ctx.beginPath();
    ctx.ellipse(0, 7.5, 16.5 + pulse * 0.8, 9.2 + pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = danger ? 2.4 : 2.0;
    ctx.beginPath();
    ctx.ellipse(0, 7.5, 16.5 + pulse * 0.8, 9.2 + pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Base shadow
    ctx.fillStyle = "#140d1d88";
    ctx.beginPath();
    ctx.ellipse(0, 10.5, 15.5, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thick colored outer silhouette glow around entire castle (shows whose castle it is!)
    ctx.save();
    ctx.globalAlpha = hitFlash > 0 ? 0.36 : 0.2;
    rect(ctx, -16, -10.5, 32, 23, rimColor);
    rect(ctx, -11, -18, 22, 13, rimColor);
    ctx.globalAlpha = 1;
    rect(ctx, -14.5, -9, 29, 20, rimColor);
    rect(ctx, -9.5, -16.5, 19, 10, rimColor);
    ctx.restore();

    // Dark ink silhouette
    rect(ctx, -13.8, -8.5, 27.6, 19.2, INK);
    rect(ctx, -8.8, -16, 17.6, 9, INK);

    // --- Left & Right Twin Watchtowers ---
    const stoneCol = hitFlash > 0 ? "#ffe6eb" : (danger ? "#b399a3" : theme.stone);
    const stoneDark = hitFlash > 0 ? "#ffc2cc" : (danger ? "#7d626e" : theme.stoneDark);
    for (const side of [-1, 1]) {
      const tx = side < 0 ? -13 : 6.2;
      rect(ctx, tx, -7.6, 6.8, 17.4, stoneCol);
      rect(ctx, tx + (side < 0 ? 4.8 : 0), -7.6, 2, 17.4, stoneDark);
      // Brick courses on towers
      for (let by = -4; by <= 7; by += 3.2) {
        rect(ctx, tx, by, 6.8, 0.7, stoneDark + "aa");
      }
      // Battlement crenellations
      rect(ctx, tx - 0.6, -10, 8, 2.8, INK);
      rect(ctx, tx, -9.4, 2.1, 1.8, stoneCol);
      rect(ctx, tx + 4.7, -9.4, 2.1, 1.8, stoneCol);
      // Conical colored turret roofs
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(tx - 1, -9.8); ctx.lineTo(tx + 3.4, -16.2); ctx.lineTo(tx + 7.8, -9.8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = hitFlash > 0 ? "#ffffff" : theme.roof;
      ctx.beginPath();
      ctx.moveTo(tx - 0.1, -10.3); ctx.lineTo(tx + 3.4, -15.1); ctx.lineTo(tx + 6.9, -10.3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = theme.roofLight;
      ctx.beginPath();
      ctx.moveTo(tx + 0.6, -10.5); ctx.lineTo(tx + 3.4, -14.7); ctx.lineTo(tx + 3.4, -10.5);
      ctx.closePath(); ctx.fill();
      // Arrow slit window
      rect(ctx, tx + 2.6, -3.5, 1.6, 4.2, "#241930");
      rect(ctx, tx + 2.9, -3.1, 1.0, 1.6, danger ? "#ff6b7b" : "#ffe699");
    }

    // --- Center Keep & Main Rampart ---
    rect(ctx, -6.5, -5.5, 13, 15.3, stoneCol);
    rect(ctx, -6.5, -5.5, 13, 2, "#ffffff55");
    for (let by = -2.5; by <= 7; by += 3.2) {
      rect(ctx, -6.5, by, 13, 0.7, stoneDark + "99");
    }
    // Keep upper tower
    rect(ctx, -7.2, -14.5, 14.4, 9.2, stoneCol);
    rect(ctx, 4.2, -14.5, 3, 9.2, stoneDark);
    // Keep grand gabled roof in Commander color!
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-9.2, -14.2); ctx.lineTo(0, -22.2); ctx.lineTo(9.2, -14.2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = hitFlash > 0 ? "#ffffff" : theme.roof;
    ctx.beginPath();
    ctx.moveTo(-8.1, -14.7); ctx.lineTo(0, -21.1); ctx.lineTo(8.1, -14.7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = theme.roofLight;
    ctx.beginPath();
    ctx.moveTo(-7.2, -14.9); ctx.lineTo(0, -20.6); ctx.lineTo(0, -14.9);
    ctx.closePath(); ctx.fill();
    // Gold roof trim
    rect(ctx, -8.2, -15.0, 16.4, 1.3, theme.trim);

    // Waving Commander Flag on spire!
    const wave = Math.sin(time * 9) * 1.4;
    rect(ctx, -0.5, -27.5, 1.1, 6.2, "#f7ebd0");
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0.4, -27.4); ctx.lineTo(8.8, -25.4 + wave * 0.5); ctx.lineTo(0.4, -22.6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = theme.flag;
    ctx.beginPath();
    ctx.moveTo(0.6, -26.8); ctx.lineTo(7.6, -25.2 + wave * 0.5); ctx.lineTo(0.6, -23.3);
    ctx.closePath(); ctx.fill();
    circle(ctx, 0, -27.6, 1.1, "#ffd16b");

    // Commander Crest Shield on keep front
    circle(ctx, 0, -9.8, 3.4, INK);
    circle(ctx, 0, -9.8, 2.6, theme.rim);
    drawStar(ctx, 0, -9.8, 1.9, "#ffffff");

    // Heavy Arched Wooden Castle Gate with iron studs
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 3.2, 4.8, Math.PI, 0);
    ctx.lineTo(4.8, 9.8); ctx.lineTo(-4.8, 9.8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = danger ? "#3d1e24" : "#75462e";
    ctx.beginPath();
    ctx.arc(0, 3.4, 3.9, Math.PI, 0);
    ctx.lineTo(3.9, 9.4); ctx.lineTo(-3.9, 9.4); ctx.closePath(); ctx.fill();
    // Gate vertical planks & iron bands
    rect(ctx, -0.4, -0.3, 0.8, 9.7, "#3b2016");
    rect(ctx, -3.7, 3.4, 7.4, 1.0, "#4a4f63");
    rect(ctx, -3.7, 6.8, 7.4, 1.0, "#4a4f63");

    // --- Progressive Visual Damage on Castle (Castle & Dragon style!) ---
    if (damaged) {
      // Deep jagged wall cracks
      ctx.strokeStyle = "#1f121a";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-11, -5); ctx.lineTo(-9, -1); ctx.lineTo(-10.5, 3);
      ctx.moveTo(8, -3); ctx.lineTo(10, 1); ctx.lineTo(8.5, 5);
      ctx.moveTo(-4, -13); ctx.lineTo(-1, -10); ctx.lineTo(-3, -7);
      ctx.stroke();
      // Rising smoke puffs
      for (let i = 0; i < (danger ? 4 : 2); i++) {
        const p = ((time * 0.9 + i * 0.37) % 1);
        const sx = (i % 2 ? 7 : -7) + Math.sin(time * 4 + i) * 2.5;
        const sy = -10 - p * 14;
        circle(ctx, sx, sy, 2.2 + p * 2.8, `rgba(42, 34, 48, ${(1 - p) * 0.65})`);
      }
    }
    if (danger) {
      // Blazing fire tongues on damaged towers & gate!
      for (const [fx, fy] of [[-9.5, -6], [9.5, -5], [0, 3]]) {
        const fh = 4.5 + Math.sin(time * 18 + fx) * 1.8;
        ctx.fillStyle = "#ff4d36";
        ctx.beginPath();
        ctx.moveTo(fx - 3, fy); ctx.lineTo(fx, fy - fh); ctx.lineTo(fx + 3, fy);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffe066";
        ctx.beginPath();
        ctx.moveTo(fx - 1.6, fy); ctx.lineTo(fx, fy - fh * 0.65); ctx.lineTo(fx + 1.6, fy);
        ctx.closePath(); ctx.fill();
      }
    }

    // Commander ownership nameplate under the castle
    if (commander && showLabel) {
      const label = `${commander.name}の城`;
      ctx.font = "bold 5.5px sans-serif";
      const tw = ctx.measureText(label).width + 6;
      rect(ctx, -tw / 2, 11.2, tw, 7.2, "#161120ee");
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 0.85;
      ctx.strokeRect(-tw / 2, 11.2, tw, 7.2);
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, 16.6);
    }

    ctx.restore();
  }

  function drawStar(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.38;
      const px = x + Math.cos(ang) * rad;
      const py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  const towerShadow = document.createElement("canvas");
  towerShadow.width = towerShadow.height = 64;
  const towerShadowContext = towerShadow.getContext("2d");
  const towerShadowInk = towerShadowContext.createRadialGradient(30, 28, 8, 32, 32, 31);
  towerShadowInk.addColorStop(0, "#15121cc4");
  towerShadowInk.addColorStop(.45, "#15121c85");
  towerShadowInk.addColorStop(1, "#15121c00");
  towerShadowContext.fillStyle = towerShadowInk;
  towerShadowContext.fillRect(0, 0, 64, 64);

  const lightStamps = new Map();

  function drawLocalLight(ctx, x, y, radius, color, intensity) {
    if (!lightStamps.has(color)) {
      const stamp = document.createElement("canvas");
      stamp.width = stamp.height = 64;
      const lightContext = stamp.getContext("2d");
      const light = lightContext.createRadialGradient(32, 32, 1, 32, 32, 32);
      light.addColorStop(0, color);
      light.addColorStop(.32, color + "80");
      light.addColorStop(1, color + "00");
      lightContext.fillStyle = light;
      lightContext.fillRect(0, 0, 64, 64);
      lightStamps.set(color, stamp);
    }
    ctx.save();
    ctx.globalAlpha *= intensity;
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(lightStamps.get(color), x - radius, y - radius * .56, radius * 2, radius * 1.12);
    ctx.restore();
  }

  function drawTower(ctx, tower, time, buffed, canUpgrade = false) {
    const x = tower.x;
    const y = tower.y;
    const lv = tower.level; // 0..4 (Lv.1..Lv.5)
    const isMax = lv >= 4;
    const hasHp = typeof tower.hp === "number" && tower.maxHp > 0;
    const hpRatio = hasHp ? Math.max(0, Math.min(1, tower.hp / tower.maxHp)) : 1;
    const isBroken = !!tower.broken || (hasHp && tower.hp <= 0);
    const isDamaged = hasHp && tower.hp < tower.maxHp;
    const bounce = tower.levelUpAnim > 0 ? 1 + Math.sin(tower.levelUpAnim * Math.PI) * 0.32 : 1;
    const hitShake = tower.hitFlash > 0 ? Math.sin(time * 95) * 1.6 : 0;

    ctx.drawImage(towerShadow, x - 13, y - 3, 32 + lv * 2, 18 + lv);
    ctx.save();
    ctx.translate(x + hitShake, y);
    ctx.scale(bounce, bounce);

    if (isBroken) {
      // Charred scorch mark underneath broken tower
      ctx.fillStyle = "#16101acc";
      ctx.beginPath();
      ctx.ellipse(0, 3, 13.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lv.4 & Lv.5 Awakening ground aura (hidden while broken)
    if (lv >= 3 && !isBroken) {
      const auraColor = isMax ? "#ffd16b" : "#c0adf3";
      const auraR = 14 + Math.sin(time * 6) * 1.4;
      ctx.strokeStyle = auraColor + (isMax ? "cc" : "77");
      ctx.lineWidth = isMax ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.stroke();
      if (isMax) {
        // Rotating golden energy dots around Lv.5 MAX tower
        for (let i = 0; i < 4; i++) {
          const a = time * 2.8 + (i * Math.PI) / 2;
          drawStar(ctx, Math.cos(a) * 14.5, Math.sin(a) * 14.5, 2.6, "#ffe89e");
        }
      }
    }

    if (buffed && tower.type !== "speaker" && !isBroken) {
      ctx.strokeStyle = "#86d6b288";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5 + Math.sin(time * 5) * 1.1, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (tower.jamTimer > 0 && !isBroken) {
      ctx.strokeStyle = "#ff7854cc";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isBroken) ctx.globalAlpha = 0.52;

    if (tower.type === "barricade") {
      const wood = ["#b87f4f", "#c78e58", "#d89f62", "#e8b46b", "#ffd16b"][lv];
      const trim = lv >= 3 ? "#fff0b3" : "#f5d09a";
      rect(ctx, -12, -10, 24, 20, "#2c203344");
      rect(ctx, -11.5, -7.5, 23, 15, isMax ? "#ffd16b" : INK);
      rect(ctx, -10.5, -6.5, 21, 13, wood);
      rect(ctx, -10.5, -6.5, 21, 3, trim);
      if (lv >= 2) {
        // Steel corner reinforcements
        rect(ctx, -10.5, -6.5, 3, 13, "#6d7d94");
        rect(ctx, 7.5, -6.5, 3, 13, "#6d7d94");
      }
      const spikeColor = isMax ? "#fff29e" : lv >= 2 ? "#ffd16b" : "#dce6f2";
      const spikes = lv >= 3
        ? [[-7, -3], [-2, -3], [3, -3], [7, -3], [-6, 3], [0, 3], [6, 3]]
        : [[-7, -2], [0, -2], [7, -2], [-5, 3], [5, 3]];
      for (const [sx, sy] of spikes) {
        rect(ctx, sx - 1.5, sy - 1.5, 3, 3, INK);
        rect(ctx, sx - 1, sy - 1, 2, 2, spikeColor);
      }
      ctx.globalAlpha = 1;
      drawTowerDamageOverlay(ctx, tower, hpRatio, isDamaged, isBroken, time);
      drawLevelPips(ctx, lv, 11.5);
      if (canUpgrade && !isBroken) drawUpgradeBadge(ctx, time);
      if (isBroken || hpRatio < 0.55) drawRepairBadge(ctx, time, isBroken);
      ctx.restore();
      return;
    }

    // Shadow & evolving pedestal (Lv.1 stone -> Lv.3 steel -> Lv.5 royal gold)
    circle(ctx, 0, 3, 12.5, "#1c142466");
    const pedBorder = isMax ? "#ffd16b" : lv >= 3 ? "#c0adf3" : INK;
    const pedOuter = ["#464154", "#4f4a63", "#565a73", "#5a4d7d", "#8a6830"][lv];
    const pedInner = ["#5c556e", "#686180", "#737b96", "#7865a3", "#c49642"][lv];
    const pedTop = ["#827999", "#948cb0", "#a6b1cf", "#b9a6e8", "#ffe28a"][lv];
    rect(ctx, -11, -9, 22, 20, pedBorder);
    rect(ctx, -10, -8, 20, 18, pedOuter);
    rect(ctx, -9, -7, 18, 15, pedInner);
    rect(ctx, -9, -7, 18, 2.5, pedTop);
    if (lv >= 2) {
      // Corner rivets
      rect(ctx, -8.5, 5.5, 2, 2, pedTop);
      rect(ctx, 6.5, 5.5, 2, 2, pedTop);
    }

    const recoil = Math.max(0, tower.recoil || 0) * 3;

    if (tower.type === "chalk") {
      ctx.save();
      ctx.rotate(tower.angle || 0);
      const bodyCol = ["#ffd16b", "#ffca57", "#ffb84d", "#ff9f43", "#ffe680"][lv];
      rect(ctx, -6.5 - recoil, -6.5, 13, 13, INK);
      rect(ctx, -5.5 - recoil, -5.5, 11, 11, bodyCol);
      // Main barrel
      rect(ctx, 2 - recoil, -2.6, 10 + lv * 1.4, 5.2, INK);
      rect(ctx, 2 - recoil, -1.6, 9 + lv * 1.4, 3.2, isMax ? "#fff5b8" : "#f7f3e6");
      // Lv.2+ twin side barrels
      if (lv >= 1) {
        rect(ctx, 2 - recoil, -5.2, 7.5 + lv, 2.2, "#f7f3e6");
        rect(ctx, 2 - recoil, 3.0, 7.5 + lv, 2.2, "#f7f3e6");
      }
      // Lv.4+ glowing core gem
      if (lv >= 3) {
        circle(ctx, -1 - recoil, 0, 2.5, isMax ? "#ffffff" : "#7ad7f0");
      }
      ctx.restore();
    } else if (tower.type === "spray") {
      circle(ctx, 0, 0, 7.8 + lv * 0.3, INK);
      circle(ctx, 0, 0, 6.5 + lv * 0.3, ["#d95b66", "#d95b66", "#64b6e8", "#50d2f0", "#a6f4ff"][lv]);
      circle(ctx, -1.5, -1.5, 2.4, "#ffffffbb");
      ctx.save();
      ctx.rotate(time * (2.2 + lv * 0.7));
      const blades = lv >= 3 ? 6 : 4;
      for (let i = 0; i < blades; i++) {
        ctx.rotate((Math.PI * 2) / blades);
        rect(ctx, 4, -1.2, 5 + lv * 0.9, 2.4, isMax ? "#ffffff" : "#c9f3ff");
      }
      ctx.restore();
    } else if (tower.type === "tesla") {
      rect(ctx, -5.5, -5.5, 11, 11, INK);
      rect(ctx, -4.5, -4.5, 9, 9, lv >= 3 ? "#5a4685" : "#8c6b54");
      rect(ctx, -4.5, -2.5, 9, 1.5, lv >= 3 ? "#c0adf3" : "#d69f69");
      rect(ctx, -4.5, 1, 9, 1.5, lv >= 3 ? "#c0adf3" : "#d69f69");
      // Lv.3+ orbiting arc rings
      if (lv >= 2) {
        ctx.strokeStyle = isMax ? "#ffe89e" : "#d7c7ff";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, -2, 8 + lv * 0.5, 3.5, time * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      const pulse = 4.2 + Math.sin(time * 8) * 0.9 + lv * 0.55;
      circle(ctx, 0, -2, pulse + 1.8, (isMax ? "#ffd16b" : "#c0adf3") + "55");
      circle(ctx, 0, -2, pulse, isMax ? "#fff0a6" : "#c0adf3");
      circle(ctx, -1, -3, 2, "#ffffff");
    } else if (tower.type === "cannon") {
      ctx.save();
      ctx.rotate(tower.angle || 0);
      rect(ctx, -8 - recoil, -7.5, 14.5, 15, INK);
      rect(ctx, -7 - recoil, -6.5, 12.5, 13, lv >= 3 ? "#543248" : "#42394a");
      rect(ctx, 0 - recoil, -5.2 - lv * 0.3, 11.5 + lv * 1.4, 10.4 + lv * 0.6, INK);
      rect(ctx, 1 - recoil, -4.2 - lv * 0.3, 9.5 + lv * 1.4, 8.4 + lv * 0.6, isMax ? "#ffd16b" : "#ff9b85");
      rect(ctx, 1 - recoil, -4.2 - lv * 0.3, 9.5 + lv * 1.4, 2.5, "#ffe4d6");
      if (lv >= 2) {
        // Muzzle ring
        rect(ctx, 9 + lv * 1.2 - recoil, -5.5 - lv * 0.3, 2.5, 11 + lv * 0.6, isMax ? "#fff4bd" : "#ffd16b");
      }
      ctx.restore();
    } else if (tower.type === "speaker") {
      rect(ctx, -7.5, -8.5, 15, 16, INK);
      rect(ctx, -6.5, -7.5, 13, 14, isMax ? "#8c6b26" : "#3c6e5c");
      rect(ctx, -4.5, -5.5, 9, 10, isMax ? "#ffd16b" : "#86d6b2");
      circle(ctx, 0, -0.5, 3 + lv * 0.25, isMax ? "#473014" : "#25453a");
      if (lv >= 2) {
        circle(ctx, 0, -0.5, 1.4, "#ffffff");
      }
      const waveR = 7 + ((time * (12 + lv * 3)) % 11);
      ctx.strokeStyle = (isMax ? "#ffd16b" : "#86d6b2") + Math.floor((1 - (waveR - 7) / 11) * 165).toString(16).padStart(2, "0");
      ctx.lineWidth = isMax ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    drawTowerDamageOverlay(ctx, tower, hpRatio, isDamaged, isBroken, time);
    drawLevelPips(ctx, lv, 11.5);
    if (canUpgrade && !isBroken) drawUpgradeBadge(ctx, time);
    if (isBroken || hpRatio < 0.55) drawRepairBadge(ctx, time, isBroken);
    ctx.restore();
  }

  function drawTowerDamageOverlay(ctx, tower, hpRatio, isDamaged, isBroken, time) {
    if (tower.hitFlash > 0) {
      ctx.strokeStyle = "#fff5cc";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!isDamaged && !isBroken) return;

    // Jagged cracks across damaged/broken tower
    if (isBroken || hpRatio < 0.7) {
      ctx.strokeStyle = "#1a0f1f";
      ctx.lineWidth = isBroken ? 1.5 : 1.0;
      ctx.beginPath();
      ctx.moveTo(-7, -6); ctx.lineTo(-2, -1); ctx.lineTo(-5, 5);
      if (isBroken || hpRatio < 0.45) {
        ctx.moveTo(6, -5); ctx.lineTo(2, 1); ctx.lineTo(7, 6);
      }
      ctx.stroke();
    }

    // Rising smoke puffs when heavily damaged or broken
    if (isBroken || hpRatio < 0.55) {
      const puffs = isBroken ? 3 : 2;
      for (let i = 0; i < puffs; i++) {
        const p = (time * (isBroken ? 1.05 : 0.75) + i * 0.37) % 1;
        const sx = (i % 2 ? 4 : -4) + Math.sin(time * 5 + i) * 2;
        const sy = -4 - p * 12;
        circle(ctx, sx, sy, 2 + p * 2.4, `rgba(38, 30, 44, ${(1 - p) * (isBroken ? 0.75 : 0.52)})`);
      }
    }

    // Small glowing sparks on broken tower
    if (isBroken) {
      const sp = Math.sin(time * 16);
      if (sp > 0.25) {
        drawStar(ctx, 4.5, -3.5, 2.8, "#ff9b54");
      }
      // Red X mark over broken equipment
      ctx.strokeStyle = "#ff5e7e";
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-5.5, -5.5); ctx.lineTo(5.5, 5.5);
      ctx.moveTo(5.5, -5.5); ctx.lineTo(-5.5, 5.5);
      ctx.stroke();
    }

    // Crisp tower durability HP bar
    const bw = 20;
    const bh = 2.8;
    const bx = -bw / 2;
    const by = -14.8;
    rect(ctx, bx - 0.8, by - 0.8, bw + 1.6, bh + 1.6, "#161020ee");
    if (!isBroken) {
      const barCol = hpRatio > 0.55 ? "#6be8ad" : hpRatio > 0.28 ? "#ffd16b" : "#ff5e7e";
      rect(ctx, bx, by, bw * hpRatio, bh, barCol);
    } else {
      rect(ctx, bx, by, bw, bh, "#702438");
      for (let stripe = 0; stripe < bw; stripe += 4) {
        rect(ctx, bx + stripe, by, 2, bh, "#ff7288");
      }
    }
  }

  function drawRepairBadge(ctx, time, urgent) {
    // Bouncing wrench/cross badge on damaged or broken towers
    const bx = urgent ? 10.5 : -10.5;
    const by = -13.5 + Math.sin(time * (urgent ? 9 : 6)) * 2.0;
    circle(ctx, bx, by, 5.2, INK);
    circle(ctx, bx, by, 4.1, urgent ? "#ff6b85" : "#67e0a3");
    // Crisp white repair cross (+)
    rect(ctx, bx - 2.4, by - 0.85, 4.8, 1.7, "#ffffff");
    rect(ctx, bx - 0.85, by - 2.4, 1.7, 4.8, "#ffffff");
  }

  function drawUpgradeBadge(ctx, time) {
    // Bouncing golden up-arrow badge on towers that can currently be upgraded
    const by = -14 + Math.sin(time * 7.5) * 2.2;
    circle(ctx, 11, by, 5.2, INK);
    circle(ctx, 11, by, 4.1, "#ffd16b");
    ctx.fillStyle = "#261d24";
    ctx.beginPath();
    ctx.moveTo(11, by - 2.6);
    ctx.lineTo(13.6, by + 0.6);
    ctx.lineTo(12, by + 0.6);
    ctx.lineTo(12, by + 2.6);
    ctx.lineTo(10, by + 2.6);
    ctx.lineTo(10, by + 0.6);
    ctx.lineTo(8.4, by + 0.6);
    ctx.closePath();
    ctx.fill();
  }

  function drawLevelPips(ctx, lv, y) {
    if (lv >= 4) {
      // MAX crown star badge
      drawStar(ctx, 0, y, 4.6, INK);
      drawStar(ctx, 0, y, 3.5, "#ffd16b");
      return;
    }
    const count = lv + 1;
    const startX = -((count - 1) * 4.2) / 2;
    const pipColor = lv >= 3 ? "#ff9b85" : lv >= 2 ? "#ffd16b" : "#9de5be";
    for (let i = 0; i < count; i++) {
      rect(ctx, startX + i * 4.2 - 1.7, y - 1.7, 3.4, 3.4, INK);
      rect(ctx, startX + i * 4.2 - 1.0, y - 1.0, 2.0, 2.0, pipColor);
    }
  }

  function drawCuteEye(ctx, x, y, r, pupilDx = 0, pupilDy = 0, angry = false) {
    // Classic Toriyama-inspired expressive big white eye with crisp dark pupil & glint
    circle(ctx, x, y, r + 0.7, INK);
    circle(ctx, x, y, r, "#ffffff");
    circle(ctx, x + pupilDx, y + pupilDy, r * 0.56, "#1f1629");
    circle(ctx, x - r * 0.25, y - r * 0.25, Math.max(0.7, r * 0.25), "#ffffff");
    if (angry) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - r, y - r * 0.9);
      ctx.lineTo(x + r, y - r * 0.4);
      ctx.stroke();
    }
  }

  function drawEnemy(ctx, enemy, time) {
    const x = enemy.x;
    const y = enemy.y;
    const isBoss = !!enemy.boss;
    const r = enemy.radius;
    const walkPhase = time * (enemy.speed * 0.28) + enemy.seed;
    const flyOffset = enemy.flying ? -7 + Math.sin(time * 9.5 + enemy.seed) * 2.4 : 0;
    const hop = enemy.flying ? flyOffset : -Math.abs(Math.sin(walkPhase)) * (isBoss ? 2.4 : 3.2);
    const tilt = enemy.flying ? 0 : Math.sin(walkPhase) * 0.08;

    ctx.save();
    ctx.translate(x, y);

    // Ground shadow
    ctx.fillStyle = enemy.flying ? "#1b132440" : "#1b132458";
    ctx.beginPath();
    ctx.ellipse(0, r * 0.78 + (enemy.flying ? 5 : 0), r * 0.9, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, hop);
    ctx.rotate(tilt);

    // Status rings
    if (enemy.stunTimer > 0) {
      ctx.strokeStyle = "#8de8ff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.2, 0, Math.PI * 2);
      ctx.stroke();
    } else if (enemy.slowTimer > 0) {
      ctx.strokeStyle = "#7ad7f0aa";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 2.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (enemy.vulnTimer > 0) {
      ctx.strokeStyle = "#ff8fa3cc";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    const flash = enemy.hitFlash > 0;
    const recoilX = enemy.hitFlash > 0 ? Math.sin(time * 90 + enemy.seed) * 2.2 : 0;
    const id = enemy.type;
    const flap = Math.sin(time * 17 + enemy.seed) * 4.5;
    const armSwing = Math.sin(walkPhase) * 2.5;
    if (recoilX) ctx.translate(recoilX, 0);
    if (flash) {
      // Crisp hit impact halo
      ctx.strokeStyle = "#fff0a6cc";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r + 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (id === "slime" || id === "miniSlime") {
      // Classic onion-drop DQ-style cheerful slime!
      const s = id === "miniSlime" ? 0.68 : 1.05;
      const squash = 1 + Math.sin(time * 8.5 + enemy.seed) * 0.1;
      ctx.scale(squash, 2 - squash);
      const bodyCol = flash ? "#ffffff" : (id === "miniSlime" ? "#5be3ff" : "#44c8ff");
      // Teardrop silhouette
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(0, -11.5 * s);
      ctx.quadraticCurveTo(3.5 * s, -6 * s, 9.5 * s, 0);
      ctx.quadraticCurveTo(10.5 * s, 8 * s, 0, 8.2 * s);
      ctx.quadraticCurveTo(-10.5 * s, 8 * s, -9.5 * s, 0);
      ctx.quadraticCurveTo(-3.5 * s, -6 * s, 0, -11.5 * s);
      ctx.fill();

      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(0, -9.8 * s);
      ctx.quadraticCurveTo(3 * s, -5 * s, 8.2 * s, 0.2 * s);
      ctx.quadraticCurveTo(9 * s, 6.8 * s, 0, 7 * s);
      ctx.quadraticCurveTo(-9 * s, 6.8 * s, -8.2 * s, 0.2 * s);
      ctx.quadraticCurveTo(-3 * s, -5 * s, 0, -9.8 * s);
      ctx.fill();
      // Glossy highlight
      circle(ctx, -3.5 * s, -2.5 * s, 2.2 * s, "#ffffff99");
      // Big friendly eyes & wide red smile
      drawCuteEye(ctx, -3.1 * s, 0.5 * s, 2.1 * s, 0.3, 0.2);
      drawCuteEye(ctx, 3.1 * s, 0.5 * s, 2.1 * s, -0.3, 0.2);
      ctx.strokeStyle = "#d93b58";
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.arc(0, 2.2 * s, 4.2 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (id === "ghost") {
      // Mischievous RPG wizard-hat ghost with tongue sticking out
      ctx.globalAlpha = 0.94;
      // Wavy bottom robe
      ctx.fillStyle = INK;
      circle(ctx, 0, -1, 8.8, INK);
      ctx.fillStyle = flash ? "#ffffff" : "#efe8ff";
      circle(ctx, 0, -1, 7.6, flash ? "#ffffff" : "#efe8ff");
      rect(ctx, -7, 0, 14, 6.5, flash ? "#ffffff" : "#d8c7ff");
      // Pointy witch hat
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-9, -6); ctx.lineTo(9, -6); ctx.lineTo(2, -16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5c3b99";
      ctx.beginPath();
      ctx.moveTo(-7.5, -6.8); ctx.lineTo(7.5, -6.8); ctx.lineTo(1.5, -14.5); ctx.closePath(); ctx.fill();
      rect(ctx, -5.5, -8.2, 11, 2, "#ffd16b");
      // Cheeky eyes & pink tongue
      drawCuteEye(ctx, -3, -1.5, 2.1, 0.4, 0);
      drawCuteEye(ctx, 3, -1.5, 2.1, -0.4, 0);
      circle(ctx, 0, 3.2, 2.3, "#ff6b93");
      ctx.globalAlpha = 1;
    } else if (id === "golem" || id === "ironGolem") {
      // Chunky brick-built DQ Golem with swinging blocky arms!
      const iron = id === "ironGolem";
      const s = iron ? 1.12 : 1.0;
      const body = flash ? "#ffffff" : (iron ? "#7b8fa8" : "#d98d52");
      const shade = iron ? "#566880" : "#b56936";
      const light = iron ? "#b0c4de" : "#f5bc82";
      // Swinging blocky arms
      rect(ctx, -13.5 * s, (-5 + armSwing) * s, 5 * s, 11 * s, INK);
      rect(ctx, -12.5 * s, (-4 + armSwing) * s, 3.2 * s, 9 * s, body);
      rect(ctx, 8.5 * s, (-5 - armSwing) * s, 5 * s, 11 * s, INK);
      rect(ctx, 9.3 * s, (-4 - armSwing) * s, 3.2 * s, 9 * s, body);
      // Chunky brick torso + head
      rect(ctx, -9.5 * s, -11 * s, 19 * s, 20 * s, INK);
      rect(ctx, -8.5 * s, -10 * s, 17 * s, 18 * s, body);
      rect(ctx, -8.5 * s, -10 * s, 17 * s, 3 * s, light);
      // Brick / rivet lines
      rect(ctx, -8.5 * s, -2 * s, 17 * s, 1.3 * s, shade);
      rect(ctx, -8.5 * s, 3.5 * s, 17 * s, 1.3 * s, shade);
      rect(ctx, 0, -2 * s, 1.3 * s, 5.5 * s, shade);
      // Expressive fierce golem eyes + big boxy jaw
      rect(ctx, -6.5 * s, -7.5 * s, 13 * s, 4.5 * s, "#2b2033");
      circle(ctx, -3.2 * s, -5.2 * s, 1.7 * s, iron ? "#7ad7f0" : "#ffe066");
      circle(ctx, 3.2 * s, -5.2 * s, 1.7 * s, iron ? "#7ad7f0" : "#ffe066");
      if (iron) {
        // Blackboard shield on chest with chalk doodle
        rect(ctx, -7 * s, 0.5 * s, 14 * s, 7.5 * s, "#294f41");
        rect(ctx, -6 * s, 1.5 * s, 12 * s, 5.5 * s, "#3b755f");
        rect(ctx, -7 * s, 0.5 * s, 14 * s, 1.3 * s, "#e3b678");
        rect(ctx, -3.5 * s, 3.2 * s, 7 * s, 1.4 * s, "#f7f3e6aa");
      } else {
        // Goofy toothy grin
        rect(ctx, -4.5 * s, -0.5 * s, 9 * s, 2.2 * s, "#fff7e0");
      }
    } else if (id === "bomberImp") {
      // Mischievous Toriyama-style Bomber Imp carrying a glowing cartoon bomb overhead!
      const s = 0.98;
      const bodyCol = flash ? "#ffffff" : "#ff7043";
      // Little spiky devil tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(4 * s, 5 * s);
      ctx.quadraticCurveTo(10.5 * s, 6 * s, 9.5 * s, 1 * s);
      ctx.stroke();
      // Round mischievous imp body + yellow bandana
      circle(ctx, 0, 2.5 * s, 7.2 * s, INK);
      circle(ctx, 0, 2.5 * s, 6.2 * s, bodyCol);
      rect(ctx, -5.5 * s, 4.8 * s, 11 * s, 2.4 * s, "#ffd16b");
      // Raised arms holding a round bomb above head
      rect(ctx, -8.5 * s, -4.5 * s, 3.2 * s, 7 * s, INK);
      rect(ctx, -7.7 * s, -3.7 * s, 1.8 * s, 5.4 * s, bodyCol);
      rect(ctx, 5.3 * s, -4.5 * s, 3.2 * s, 7 * s, INK);
      rect(ctx, 5.9 * s, -3.7 * s, 1.8 * s, 5.4 * s, bodyCol);
      // Giant round black bomb with sparking fuse!
      circle(ctx, 0, -7.8 * s, 5.4 * s, INK);
      circle(ctx, 0, -7.8 * s, 4.3 * s, "#2d2a3d");
      circle(ctx, -1.6 * s, -9.2 * s, 1.4 * s, "#9ea8c9"); // Bomb specular glint
      rect(ctx, -1.5 * s, -13.6 * s, 3 * s, 1.8 * s, "#8a7558"); // Fuse cap
      // Sparking fuse star
      const sparkR = 2.4 + Math.sin(time * 28 + enemy.seed) * 0.9;
      drawStar(ctx, 3.2 * s, -15.4 * s, sparkR, "#ff5e3a");
      drawStar(ctx, 3.2 * s, -15.4 * s, sparkR * 0.55, "#fff4a3");
      // Pilot goggles + cheeky fanged grin
      drawCuteEye(ctx, -2.6 * s, 1.2 * s, 1.9 * s, 0.3, 0.2, true);
      drawCuteEye(ctx, 2.6 * s, 1.2 * s, 1.9 * s, -0.3, 0.2, true);
      rect(ctx, -3.2 * s, 4.2 * s, 6.4 * s, 1.9 * s, INK);
      rect(ctx, -2.4 * s, 4.2 * s, 1.2 * s, 1.3 * s, "#ffffff");
      rect(ctx, 1.2 * s, 4.2 * s, 1.2 * s, 1.3 * s, "#ffffff");
    } else if (id === "imp" || id === "demon" || id === "bossDemon") {
      // Baby Satan / Archdemon Toriyama style: spiky ears, curved horns, grin with fangs, arrow tail!
      const s = id === "bossDemon" ? 1.42 : id === "demon" ? 1.12 : 0.88;
      const bodyCol = flash ? "#ffffff" : (id === "bossDemon" ? "#d93262" : id === "demon" ? "#c94277" : "#ff637d");
      const wingCol = id === "bossDemon" ? "#571434" : "#6e2347";
      // Curled arrow tail
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(4 * s, 5 * s);
      ctx.quadraticCurveTo(12 * s, 6 * s, 11 * s, 0);
      ctx.stroke();
      ctx.strokeStyle = bodyCol;
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();
      // Flapping bat wings
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -2 * s); ctx.lineTo(-15.5 * s, (-10 + flap * 0.7) * s); ctx.lineTo(-11.5 * s, 3.5 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4 * s, -2 * s); ctx.lineTo(15.5 * s, (-10 + flap * 0.7) * s); ctx.lineTo(11.5 * s, 3.5 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = flash ? "#ffffff" : wingCol;
      ctx.beginPath();
      ctx.moveTo(-4 * s, -1.5 * s); ctx.lineTo(-13.8 * s, (-8.5 + flap * 0.7) * s); ctx.lineTo(-10.5 * s, 2.5 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4 * s, -1.5 * s); ctx.lineTo(13.8 * s, (-8.5 + flap * 0.7) * s); ctx.lineTo(10.5 * s, 2.5 * s); ctx.closePath(); ctx.fill();

      // Boss cape
      if (id === "bossDemon") {
        rect(ctx, -9 * s, 0, 18 * s, 10 * s, "#3d1433");
      }
      // Round mischievous body & belly
      circle(ctx, 0, 0.5 * s, 8.2 * s, INK);
      circle(ctx, 0, 0.5 * s, 7.1 * s, bodyCol);
      circle(ctx, 0, 3.2 * s, 4.2 * s, "#ffd9a8");
      // Curved cream horns
      ctx.fillStyle = "#fff0c2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-5.5 * s, -5 * s); ctx.lineTo(-8.5 * s, -11.5 * s); ctx.lineTo(-2 * s, -6.5 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5.5 * s, -5 * s); ctx.lineTo(8.5 * s, -11.5 * s); ctx.lineTo(2 * s, -6.5 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (id === "bossDemon") {
        // Golden demon crown
        rect(ctx, -4.5 * s, -11 * s, 9 * s, 3.5 * s, "#ffd16b");
      }
      // Cheeky angry eyes & fanged grin
      drawCuteEye(ctx, -3 * s, -1.2 * s, 2.1 * s, 0.4, 0.2, true);
      drawCuteEye(ctx, 3 * s, -1.2 * s, 2.1 * s, -0.4, 0.2, true);
      rect(ctx, -3.8 * s, 2.4 * s, 7.6 * s, 2.4 * s, INK);
      rect(ctx, -3 * s, 2.4 * s, 1.5 * s, 1.6 * s, "#ffffff"); // Left fang
      rect(ctx, 1.5 * s, 2.4 * s, 1.5 * s, 1.6 * s, "#ffffff"); // Right fang
    } else if (id === "wyvern" || id === "drake" || id === "bossDragon") {
      // Toriyama-style Dragon Kids / Great Dragon: round snout, striped cream belly, expressive eyes & fangs!
      const s = id === "bossDragon" ? 1.48 : id === "drake" ? 1.15 : 0.96;
      const bodyCol = flash ? "#ffffff" : (id === "wyvern" ? "#4eb8f0" : id === "bossDragon" ? "#ff773d" : "#f26444");
      const wingCol = id === "wyvern" ? "#2e7fb8" : id === "bossDragon" ? "#b83028" : "#c7442a";
      const bellyCol = id === "wyvern" ? "#d9f4ff" : "#ffe69e";

      // Sweeping dragon wings with dark outline
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-2 * s, 0); ctx.lineTo(-17 * s, (-11 + flap) * s); ctx.lineTo(-13.5 * s, 4.5 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2 * s, 0); ctx.lineTo(17 * s, (-11 + flap) * s); ctx.lineTo(13.5 * s, 4.5 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = flash ? "#ffffff" : wingCol;
      ctx.beginPath();
      ctx.moveTo(-2.5 * s, 0.5 * s); ctx.lineTo(-15 * s, (-9.2 + flap) * s); ctx.lineTo(-12.2 * s, 3.2 * s); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2.5 * s, 0.5 * s); ctx.lineTo(15 * s, (-9.2 + flap) * s); ctx.lineTo(12.2 * s, 3.2 * s); ctx.closePath(); ctx.fill();

      // Plump dragon body + striped belly
      circle(ctx, 0, 2.5 * s, 7.6 * s, INK);
      circle(ctx, 0, 2.5 * s, 6.5 * s, bodyCol);
      circle(ctx, 0, 3.6 * s, 4.6 * s, bellyCol);
      rect(ctx, -3.5 * s, 2.6 * s, 7 * s, 1.1 * s, "#d9a95b");
      rect(ctx, -3.5 * s, 5.2 * s, 7 * s, 1.1 * s, "#d9a95b");

      // Big charismatic dragon head + snout
      circle(ctx, 0, -4.5 * s, 7.2 * s, INK);
      circle(ctx, 0, -4.5 * s, 6.1 * s, bodyCol);
      // Horns & golden crest for Ancient Dragon
      ctx.fillStyle = "#fff2cc";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-4.5 * s, -9 * s); ctx.lineTo(-7.5 * s, -14 * s); ctx.lineTo(-1.5 * s, -9.8 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4.5 * s, -9 * s); ctx.lineTo(7.5 * s, -14 * s); ctx.lineTo(1.5 * s, -9.8 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (id === "bossDragon") {
        drawStar(ctx, 0, -11.5 * s, 3.6 * s, "#ffe88a");
      }
      // Expressive fierce eyes + cute nostrils + grinning fang
      drawCuteEye(ctx, -3 * s, -5.2 * s, 2.1 * s, 0.3, 0.2, true);
      drawCuteEye(ctx, 3 * s, -5.2 * s, 2.1 * s, -0.3, 0.2, true);
      rect(ctx, -4 * s, -1.6 * s, 8 * s, 2.2 * s, INK);
      rect(ctx, -3 * s, -1.6 * s, 1.6 * s, 1.5 * s, "#ffffff");
      rect(ctx, 1.4 * s, -1.6 * s, 1.6 * s, 1.5 * s, "#ffffff");
    } else {
      // Comical Toriyama-style School Zombies & Principal Boss!
      const s = isBoss ? 1.38 : 1.02;
      const skin = flash ? "#ffffff" : (isBoss ? "#d48da6" : "#8fd47f");
      const uniform = flash ? "#ffffff" : (id === "runner" ? "#f05d48" : isBoss ? "#4a274d" : "#3b5685");
      // Boss crimson cape
      if (isBoss) {
        rect(ctx, -9.5 * s, -2 * s, 19 * s, 11 * s, "#b82d4d");
      }
      // Swinging outstretched zombie arms
      rect(ctx, -9.5 * s, (-1 + armSwing) * s, 4 * s, 7 * s, INK);
      rect(ctx, -8.7 * s, (0 + armSwing) * s, 2.5 * s, 5 * s, skin);
      rect(ctx, 5.5 * s, (-1 - armSwing) * s, 4 * s, 7 * s, INK);
      rect(ctx, 6.2 * s, (0 - armSwing) * s, 2.5 * s, 5 * s, skin);

      // Cute chibi uniform body
      rect(ctx, -6 * s, -1 * s, 12 * s, 9.5 * s, INK);
      rect(ctx, -5 * s, 0, 10 * s, 7.5 * s, uniform);
      rect(ctx, -2 * s, 0, 4 * s, 3 * s, "#fff7e6"); // Collar
      // Round expressive head
      circle(ctx, 0, -6.5 * s, 6.8 * s, INK);
      circle(ctx, 0, -6.5 * s, 5.8 * s, skin);
      // Spiky hair / headband / Principal crown
      if (isBoss) {
        rect(ctx, -5.5 * s, -13.5 * s, 11 * s, 3.8 * s, "#ffd16b");
        rect(ctx, -5 * s, -3.2 * s, 10 * s, 2.5 * s, "#f4f1eb"); // Big white mustache!
      } else {
        rect(ctx, -5.5 * s, -12.5 * s, 11 * s, 3.6 * s, "#31243d");
        // Spiky ahoge
        rect(ctx, -1.5 * s, -14.5 * s, 3 * s, 2.5 * s, "#31243d");
        if (id === "runner") {
          rect(ctx, -5.8 * s, -9.8 * s, 11.6 * s, 2 * s, "#ffe066"); // Runner headband
        }
      }
      // Big goofy eyes & goofy mouth
      drawCuteEye(ctx, -2.5 * s, -6.5 * s, 2.0 * s, 0.3, 0.2);
      drawCuteEye(ctx, 2.5 * s, -6.5 * s, 2.0 * s, -0.3, 0.2);
      if (!isBoss) {
        rect(ctx, -2.2 * s, -3.2 * s, 4.4 * s, 1.8 * s, "#5c2438");
      }
    }

    // Comical sweat drop & bruise when enemy is below 55% HP (damage clearly visible!)
    const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
    if (hpRatio < 0.55) {
      const sweatY = -r - 2 + ((time * 12 + enemy.seed) % 4);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(r + 2.5, sweatY - 3.2);
      ctx.quadraticCurveTo(r + 5.2, sweatY + 0.5, r + 2.5, sweatY + 2.2);
      ctx.quadraticCurveTo(r - 0.2, sweatY + 0.5, r + 2.5, sweatY - 3.2);
      ctx.fill();
      ctx.fillStyle = "#7ae6ff";
      ctx.beginPath();
      ctx.moveTo(r + 2.5, sweatY - 2.2);
      ctx.quadraticCurveTo(r + 4.3, sweatY + 0.4, r + 2.5, sweatY + 1.5);
      ctx.quadraticCurveTo(r + 0.7, sweatY + 0.4, r + 2.5, sweatY - 2.2);
      ctx.fill();
      // Small comical X-bandaid on low HP
      if (hpRatio < 0.35) {
        rect(ctx, -r * 0.55, -r * 0.5, 3.8, 1.5, "#ffe4c4");
        rect(ctx, -r * 0.55 + 1.15, -r * 0.5 - 1.15, 1.5, 3.8, "#ffe4c4");
      }
    }

    ctx.restore();

    // Rich HP Bar with white damage flash trail
    if (enemy.hp < enemy.maxHp || isBoss) {
      const bw = isBoss ? 32 : 18;
      const bh = isBoss ? 4.2 : 2.8;
      const bx = x - bw / 2;
      const by = y + hop - r - (isBoss ? 16 : 11);
      rect(ctx, bx - 1, by - 1, bw + 2, bh + 2, "#150f1ee6");
      if (enemy.trailHp && enemy.trailHp > enemy.hp) {
        rect(ctx, bx, by, bw * Math.min(1, enemy.trailHp / enemy.maxHp), bh, "#ffffffcc");
      }
      const barCol = isBoss ? "#ff6b8b" : hpRatio > 0.5 ? "#7ee8b0" : hpRatio > 0.25 ? "#ffd16b" : "#ff6b6b";
      rect(ctx, bx, by, bw * hpRatio, bh, barCol);
      rect(ctx, bx, by, bw * hpRatio, bh * 0.35, "#ffffff44");
    }
  }

  function drawCommanderChibi(ctx, commander, x, y, time) {
    // Chrono Trigger / DQ-inspired lively chibi commander cheering with a mini pennant!
    const [, hair, skin, top, bottom, accent] = commander.colors;
    const bounce = -Math.abs(Math.sin(time * 5.2)) * 2.6;
    const wave = Math.sin(time * 8) * 0.35;

    ctx.save();
    ctx.translate(x, y);
    // Ground aura & shadow
    ctx.fillStyle = "#1b132455";
    ctx.beginPath();
    ctx.ellipse(0, 8.5, 8.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffd16baa";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 4, 11.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.translate(0, bounce);

    // Waving mini flag in right hand!
    ctx.save();
    ctx.translate(7, 1);
    ctx.rotate(wave - 0.25);
    rect(ctx, -0.8, -11, 1.6, 12, "#f4e6c8");
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0.8, -11);
    ctx.lineTo(8.5, -8.5);
    ctx.lineTo(0.8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Cute chibi outfit
    rect(ctx, -6, -1.5, 12, 10, INK);
    rect(ctx, -5, -0.5, 10, 5.2, top);
    rect(ctx, -5, 4.7, 10, 2.8, bottom);
    rect(ctx, -2.5, -0.5, 5, 2.4, accent);
    // Cute shoes
    rect(ctx, -4.5, 8, 3.5, 2.2, INK);
    rect(ctx, 1, 8, 3.5, 2.2, INK);

    // Big Toriyama-style round head & expressive hair
    circle(ctx, 0, -7.5, 7.6, INK);
    circle(ctx, 0, -7.5, 6.5, skin);
    // Spiky / lively hair bangs
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -8.5, 6.8, Math.PI, Math.PI * 2);
    ctx.fill();
    rect(ctx, -7, -9, 2.6, 6.2, hair);
    rect(ctx, 4.4, -9, 2.6, 6.2, hair);
    // Top spiky tuft
    ctx.beginPath();
    ctx.moveTo(-4, -14); ctx.lineTo(-1, -17.2); ctx.lineTo(1.5, -14.2); ctx.lineTo(4.5, -16.8); ctx.lineTo(5, -13);
    ctx.closePath();
    ctx.fill();
    // Rosy cheeks + big sparkling eyes + cheerful smile
    circle(ctx, -4.2, -5.2, 1.3, "#ff99aa88");
    circle(ctx, 4.2, -5.2, 1.3, "#ff99aa88");
    drawCuteEye(ctx, -2.6, -7.2, 2.1, 0.2, 0.1);
    drawCuteEye(ctx, 2.6, -7.2, 2.1, -0.2, 0.1);
    ctx.strokeStyle = "#8a3848";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -4.6, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    ctx.restore();
  }

  function towerIconDataUrl(towerId, level = 0) {
    // High-definition 192x192 Castle & Dragon style framed glossy unit icon
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    const bg = ctx.createRadialGradient(96, 72, 16, 96, 96, 108);
    const tierTop = ["#3d3554", "#364466", "#4f3a6b", "#663a5c", "#7a5824"][level] || "#3d3554";
    bg.addColorStop(0, tierTop);
    bg.addColorStop(1, "#181322");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 192, 192);
    // Subtle diagonal specular sheen
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(130, 0); ctx.lineTo(40, 192); ctx.lineTo(0, 192);
    ctx.closePath();
    ctx.fill();
    // Draw crisp high-res tower
    ctx.save();
    ctx.scale(5.4, 5.4);
    drawTower(ctx, { type: towerId, x: 17.8, y: 18.2, level, angle: -0.45, recoil: 0 }, 0.6, false, false);
    ctx.restore();
    // Ornate inner metallic rim
    ctx.strokeStyle = level >= 4 ? "#ffd16b" : level >= 2 ? "#c0adf3" : "#70658c";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 186, 186);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, 174, 174);
    return canvas.toDataURL();
  }

  function castleIconDataUrl(commander, hpRatio = 1) {
    // High-definition 160x160 Commander Castle icon for HUD meter
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext("2d");
    const theme = COMMANDER_CASTLE_THEMES[commander?.id ?? 0] || COMMANDER_CASTLE_THEMES[0];
    const bg = ctx.createRadialGradient(80, 66, 10, 80, 80, 88);
    bg.addColorStop(0, hpRatio <= 0.35 ? "#5c1f30" : "#2e2542");
    bg.addColorStop(1, "#14101d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 160, 160);
    ctx.save();
    ctx.scale(3.6, 3.6);
    drawBaseEmblem(ctx, 22.2, 27.5, hpRatio, 0.5, commander, 0, false);
    ctx.restore();
    ctx.strokeStyle = hpRatio <= 0.35 ? "#ff5e7e" : theme.rim;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 154, 154);
    return canvas.toDataURL();
  }

  return {
    setupCanvas,
    buildStageBackdrop, drawLocalLight, classroomOakReady,
    drawTower,
    drawEnemy,
    drawCommanderChibi,
    drawBaseEmblem,
    towerIconDataUrl,
    castleIconDataUrl,
    drawStar,
    rect,
    circle,
  };
})();
