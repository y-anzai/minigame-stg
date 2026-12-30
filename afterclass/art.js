"use strict";

const Art = (() => {
  const SCALE = 5;
  const quayConcrete = new Image();
  const quayConcreteReady = new Promise(resolve => {
    quayConcrete.addEventListener("load", () => resolve(true), { once: true });
    quayConcrete.addEventListener("error", () => resolve(false), { once: true });
  });
  quayConcrete.src = "assets/quay-concrete.webp";
  const DOT = 1 / SCALE;
  const colors = { ink: "#342536", amber: "#ffda83", mint: "#9de5be", lavender: "#d5c1ff" };
  const palettes = {
    classroom: { floor: "#a78161", groove: "#89694f", highlight: "#bd9870", wall: "#70655c", crown: "#a39679", frame: "#473940", hall: "#696474", tiles: "#5d596b", tileEdge: "#817a88" },
    library: { floor: "#8c6d6c", groove: "#72575f", highlight: "#a68478", wall: "#665263", crown: "#a38686", frame: "#423344", hall: "#655d75", tiles: "#5d526b", tileEdge: "#7e6e89" },
    entrance: { floor: "#788b83", groove: "#65756f", highlight: "#94a395", wall: "#526c69", crown: "#91a59a", frame: "#35474d", hall: "#68737e", tiles: "#586673", tileEdge: "#818e97" },
  };

  const snap = value => Math.round(value * SCALE) / SCALE;

  function mapContext(canvas) {
    canvas.width = MAP_WIDTH * SCALE;
    canvas.height = MAP_HEIGHT * SCALE;
    const ctx = canvas.getContext("2d");
    ctx.scale(SCALE, SCALE);
    return ctx;
  }

  function rect(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(snap(x), snap(y), snap(w), snap(h));
  }

  function polygon(ctx, points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function shadow(ctx, x, y, w, h) {
    rect(ctx, x + 3, y + 4, w, h, "#382b3e33");
    rect(ctx, x + 2, y + 3, w, h - 1, "#34243642");
  }

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function box(ctx, x, y, variant = 0, occupied = false, mobile = false) {
    const [top, face, light, side] = [
      ["#dba36c", "#aa754f", "#f3c389", "#865638"],
      ["#bda080", "#8d7158", "#dcc4a0", "#705446"],
      ["#ca9568", "#95644e", "#eec092", "#724a44"],
    ][variant];
    shadow(ctx, x - 9, y - 7, 19, 11);
    polygon(ctx, [[x - 10, y - 8], [x - 7, y - 14], [x + 8, y - 14], [x + 12, y - 8], [x + 12, y + 4], [x - 10, y + 4]], occupied ? colors.lavender : colors.ink);
    rect(ctx, x - 8, y - 8, 14, 10, face);
    rect(ctx, x + 6, y - 8, 5, 10, side);
    polygon(ctx, [[x - 9, y - 8], [x - 6, y - 13], [x + 7, y - 13], [x + 11, y - 8]], top);
    rect(ctx, x - 2, y - 13, 3, 7, light);
    rect(ctx, x - 2, y - 13, DOT, 6, "#fce0ac88");
    rect(ctx, x - 8, y - 7, 4, 1, light);
    rect(ctx, x - 6, y - 1, 5, 2, "#f4d5aa");
    rect(ctx, x - 5, y, 3, 1, side);
    rect(ctx, x + 7, y - 5, 3, 1, "#543d3d");
    rect(ctx, x - 7, y - 4, 5, DOT, "#f0c18a66");
    rect(ctx, x - 5, y - 3, 3, DOT, "#7d524a77");
    rect(ctx, x + 7, y - 7, DOT, 8, "#ebc59844");
    if (mobile) {
      rect(ctx, x + 2, y - 4, 3, 3, occupied ? colors.lavender : "#a8dfac");
      rect(ctx, x + 2, y - 4, 3, DOT, "#eef2be");
    }
  }

  function key(ctx, x, y) {
    rect(ctx, x - 6, y - 5, 8, 8, "#6e4a48");
    rect(ctx, x - 5, y - 4, 6, 6, colors.amber);
    rect(ctx, x - 3, y - 2, 2, 2, "#a57855");
    rect(ctx, x + 1, y - 2, 8, 4, "#6e4a48");
    rect(ctx, x + 1, y - 1, 7, 2, "#ffe2a0");
    rect(ctx, x + 4, y + 1, 1, 2, colors.amber);
    rect(ctx, x + 7, y + 1, 1, 3, colors.amber);
  }

  function item(ctx, type, x, y) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (type === "watch") {
      rect(ctx,-2,-11,4,4,"#ede4cb");
      ellipse(ctx,0,1,9,9,"#699eb3");
      ellipse(ctx,0,1,7,7,"#f9efd5");
      rect(ctx,-1,-4,2,6,"#383351");
      rect(ctx,0,0,4,2,"#d36368");
    } else if (type === "eraser") {
      rect(ctx,-9,-5,18,12,"#344766");
      rect(ctx,-9,-6,18,7,"#e88448");
      rect(ctx,-3,-8,6,9,"#f8cd7f");
      rect(ctx,-8,3,16,2,"#7190ac");
    } else if (type === "runner") {
      rect(ctx,-10,-7,7,2,"#ffe495");
      rect(ctx,-11,-3,5,1,"#ffe495");
      rect(ctx,-6,-5,8,10,"#e36663");
      rect(ctx,0,0,9,5,"#ff9b72");
      rect(ctx,-7,5,17,2,"#fff2cb");
      rect(ctx,-4,0,6,2,"#fff2cb");
    } else if (type === "chalk") {
      polygon(ctx, [[-8, 4], [4, -8], [9, -3], [-3, 9]], "#6d4a53");
      polygon(ctx, [[-7, 3], [4, -7], [7, -4], [-4, 7]], "#fff2cd");
      polygon(ctx, [[-6, 6], [6, -5], [8, -3], [-3, 8]], "#e4a989");
      rect(ctx, -10, 6, 2, 2, "#e6b895");
      rect(ctx, -9, 10, 3, 1, "#f8d9ae");
    } else if (type === "mist") {
      rect(ctx, -5, -10, 10, 2, "#b092c3");
      rect(ctx, -4, -11, 6, 3, "#efdcf5");
      rect(ctx, -6, -7, 12, 15, "#2f2250");
      rect(ctx, -5, -6, 10, 13, "#9883c8");
      rect(ctx, -4, -5, 7, 8, "#d5c2f1");
      rect(ctx, -4, -2, 8, 5, "#8068b7");
      rect(ctx, -2, -1, 4, 3, "#ecd6ff");
      rect(ctx, 7, -9, 3, 1, "#e7d3ff");
      rect(ctx, 9, -7, 2, 1, "#cbb4ee");
    } else {
      polygon(ctx, [[-9, -1], [-4, -6], [0, -6], [2, -2], [8, -2], [10, 0], [10, 5], [-9, 5]], "#2f3546");
      polygon(ctx, [[-8, -1], [-4, -5], [-1, -5], [1, -1], [8, -1], [9, 1], [9, 3], [-8, 3]], "#f1e3dd");
      rect(ctx, -7, 0, 7, 2, "#b0cacb");
      rect(ctx, -8, 3, 17, 1, "#75c2b0");
      rect(ctx, 2, -1, 5, 2, "#83baae");
    }
    ctx.restore();
  }

  function windowPanel(ctx, x, w, y = 23, mint = false) {
    rect(ctx, x - 2, y - 2, w + 4, 19, "#473945");
    rect(ctx, x, y, w, 13, mint ? "#93b6b1" : "#dcb999");
    rect(ctx, x, y + 6, w, 7, mint ? "#c1d4ad" : "#efcd9b");
    const skyLine = mint ? "#759a997a" : "#bd8c9a8c";
    for (let offset = 2, index = 0; offset < w - 3; offset += 2.5, index++) {
      const height = 1 + (index * 7 % 9) / 3;
      rect(ctx, x + offset, y + 12 - height, Math.min(2.4, w - offset - 1), height, skyLine);
      rect(ctx, x + offset, y + 12 - height, 1.3, DOT, "#f0ceac9a");
    }
    rect(ctx, x + 2, y + 8, w - 4, 2, "#fbdeb081");
    polygon(ctx, [[x + 5, y + 12], [x + 14, y + 1], [x + 21, y + 1], [x + 13, y + 12]], "#fff0c867");
    polygon(ctx, [[x + w - 20, y + 12], [x + w - 10, y + 1], [x + w - 6, y + 1], [x + w - 16, y + 12]], "#fff0c857");
    rect(ctx, x + Math.floor(w / 2), y, 2, 14, "#64545a");
    rect(ctx, x + Math.floor(w / 2), y, DOT, 14, "#bc9f97");
    rect(ctx, x, y + 7, w, 1, "#9d8586");
    rect(ctx, x - 2, y + 13, w + 4, 3, "#bba393");
    rect(ctx, x - 3, y + 16, w + 6, 1, "#443545");
  }

  function paper(ctx, x, y, w, h, ink, fill) {
    rect(ctx, x + 1, y + 1, w, h, "#51424c");
    rect(ctx, x, y, w, h, fill);
    rect(ctx, x + 1, y + 2, w - 2, 1, ink);
    rect(ctx, x + 1, y + 4, Math.max(2, w - 4), 1, ink);
    if (h > 7) rect(ctx, x + 1, y + 6, w - 3, 1, ink);
  }

  function board(ctx, x, y, w) {
    rect(ctx, x - 2, y - 2, w + 4, 23, "#3f313c");
    rect(ctx, x, y, w, 19, "#6f563e");
    rect(ctx, x + 2, y + 1, w - 4, 16, "#354e49");
    rect(ctx, x + 3, y + 2, w - 6, 1, "#57746a");
    rect(ctx, x + 4, y + 14, w - 8, 1, "#49625c");
    const writing = [[8, 5, 17], [8, 8, 11], [8, 11, 14], [31, 6, 8], [35, 9, 9], [31, 12, 12], [65, 5, 17], [67, 8, 13], [66, 11, 8]];
    for (const [dx, dy, length] of writing) {
      for (let i = 0; i + 1 < length; i += 2.2) {
        rect(ctx, x + dx + i, y + dy, 1.55, DOT, "#c3d6ad9f");
        if ((Math.floor(i) + dx) % 3) rect(ctx, x + dx + i + DOT, y + dy - DOT, DOT, 1, "#aabf9d88");
      }
    }
    for (let at = x + 7; at < x + w - 3; at += 5.6) {
      rect(ctx, at, y + 3 + (Math.floor(at) % 9), 2.3, DOT, "#acc2a828");
    }
    rect(ctx, x + w - 17, y + 4, 1, 10, "#92aa9677");
    rect(ctx, x + w - 15, y + 9, 9, 1, "#92aa9677");
    rect(ctx, x - 1, y + 17, w + 2, 2, "#bb9976");
    rect(ctx, x + 13, y + 17, 5, 1, "#f5e3bb");
    rect(ctx, x + w - 19, y + 16, 7, 2, "#b1a2c0");
  }

  function plant(ctx, x, y, variant) {
    shadow(ctx, x, y + 3, 13, 7);
    polygon(ctx, [[x, y + 4], [x + 14, y + 4], [x + 12, y + 12], [x + 3, y + 12]], variant ? "#735c73" : "#8e544d");
    rect(ctx, x + 1, y + 4, 12, 2, variant ? "#af8aa2" : "#b88168");
    rect(ctx, x + 6, y - 10, 2, 16, "#344e4b");
    const leaves = [[0, 0, 6, 4], [1, -6, 6, 5], [4, -12, 5, 6], [8, -8, 6, 7], [10, -3, 5, 4], [4, 0, 7, 4]];
    leaves.forEach(([dx, dy, w, h], i) => {
      rect(ctx, x + dx, y + dy, w, h, i % 2 ? "#4c7463" : "#577f69");
      rect(ctx, x + dx + 1, y + dy, w - 2, 1, "#88a780");
      rect(ctx, x + dx + w / 2, y + dy + 1, DOT, h - 1, "#a6b99180");
      rect(ctx, x + dx + 1, y + dy + h - DOT, w - 2, DOT, "#354e506b");
    });
  }

  function desk(ctx, { x, y, w, h, variant }, library = false) {
    const edge = library ? "#664456" : "#755039";
    const top = library ? "#ba857c" : "#ca9c69";
    shadow(ctx, x, y, w, h);
    rect(ctx, x + w / 2 - 5, y + h + 2, 11, 7, "#675050");
    rect(ctx, x + w / 2 - 4, y + h + 3, 9, 4, library ? "#aa8cab" : "#a87651");
    rect(ctx, x + w / 2 - 5, y + h + 8, 11, 2, "#513e44");
    rect(ctx, x + w / 2 - 4, y + h + 3, 8, DOT, "#e0b58d88");
    rect(ctx, x + w / 2 + 2, y + h + 8, DOT, 2, "#b0877c");
    rect(ctx, x, y, w, h, "#48343b");
    rect(ctx, x + 1, y, w - 2, h - 3, top);
    rect(ctx, x + 1, y + 1, w - 2, 1, library ? "#d9a38b" : "#e8bd83");
    rect(ctx, x + 2, y + h - 4, w - 4, 1, library ? "#9f6c68" : "#b38155");
    rect(ctx, x + 1, y + h - 3, w - 2, 2, edge);
    rect(ctx, x + 3, y + h - 1, 2, 3, edge);
    rect(ctx, x + w - 5, y + h - 1, 2, 3, edge);
    for (let grain = 0; grain < 6; grain++) {
      const start = 3 + (grain * 11 + variant * 3) % (w - 11);
      rect(ctx, x + start, y + 2 + grain * .9, 2 + grain % 4, DOT, grain % 2 ? "#ffe0ad51" : "#83594746");
    }
    rect(ctx, x + 1, y + h - 2, w - 2, DOT, "#f0c18e73");
    if (variant === 0 || library) {
      paper(ctx, x + 5, y + 3, 8, 5, "#b18d8a", "#f2d9b5");
      if (library) paper(ctx, x + w - 16, y + 6, 10, 8, "#785b80", "#b995b6");
    } else if (variant === 1 || variant === 3) {
      const covers = variant === 1 ? ["#668377", "#97b191"] : ["#815e75", "#ba8e9e"];
      rect(ctx, x + w - 10, y + 2, 7, 6, covers[0]);
      rect(ctx, x + w - 9, y + 3, 4, 1, covers[1]);
      rect(ctx, x + w - 10, y + 7, 7, 1, "#ebcfab");
      rect(ctx, x + w - 7, y + 5, 3, DOT, "#ece3d298");
    } else if (variant === 2) {
      rect(ctx, x + 4, y + 4, 5, 2, "#8f6654");
      rect(ctx, x + 4, y + 4, 3, 1, "#f1c18d");
    }
  }

  function books(ctx, x, y, w, variant) {
    const covers = ["#9e667a", "#bf9769", "#788c81", "#a690b1", "#c8ab95", "#64748c"];
    for (let i = 0; i < w - 4; i += 4) {
      const height = 4 + (i + variant * 2) % 4;
      rect(ctx, x + i, y - height, 3, height, covers[(i / 4 + variant) % covers.length]);
      rect(ctx, x + i, y - 2, 2, 1, "#f4dcb25c");
      rect(ctx, x + i + DOT, y - height + DOT, DOT, height - .67, "#f9dfc867");
      rect(ctx, x + i + 1, y - height + 1.5, 1.35, DOT, "#523e6482");
    }
  }

  function furniture(ctx, piece) {
    const { type, x, y, w, h, variant } = piece;
    if (type === "desk" || type === "libraryTable") {
      desk(ctx, piece, type === "libraryTable");
      return;
    }
    if (type === "plant") {
      plant(ctx, x, y, variant);
      return;
    }
    shadow(ctx, x, y, w, h);
    rect(ctx, x, y, w, h, "#443642");
    if (type === "lab" || type === "paint") {
      rect(ctx,x+1,y+1,w-2,h-4,type === "lab" ? "#426461" : "#c38f6c");
      rect(ctx,x+2,y+2,w-4,1,"#ead6bd99");
      for (let i=0; i<3; i++) {
        const cx = x + (i+1)*w/4;
        const cy = y+h/2;
        const tint = ["#ff8583","#8ce5ce","#ffce62"][i];
        if (type === "lab") {
          rect(ctx,cx-2,cy-8,4,7,"#d7eef0");
          polygon(ctx,[[cx-2,cy-3],[cx+2,cy-3],[cx+6,cy+4],[cx-6,cy+4]],"#d7eef0");
          polygon(ctx,[[cx-2,cy-1],[cx+2,cy-1],[cx+4,cy+3],[cx-4,cy+3]],tint);
          rect(ctx,cx-3,cy-8,6,1,"#a08063");
        } else {
          ellipse(ctx,cx,cy,9,6,"#f1d6aa");
          for (let j=0;j<3;j++) ellipse(ctx,cx-5+j*4,cy-2+j,2,2,["#cc5062","#417da7","#e6aa3a"][j]);
          rect(ctx,cx+5,cy-7,1,12,"#70414c");
        }
      }
    } else if (type === "piano") {
      rect(ctx,x+2,y+2,w-4,h-5,"#30293e");
      rect(ctx,x+3,y+4,w-6,1,"#74637a");
      for (let dx=4;dx<w-5;dx+=3) {
        rect(ctx,x+dx,y+h-12,2.7,9,"#f6e8cf");
        if (dx%7<5) rect(ctx,x+dx+2,y+h-12,1.6,5,"#251e2d");
      }
      if (h>25) paper(ctx,x+w/2-7,y+h-24,14,11,"#665366","#f6e6c6");
    } else if (type === "mat") {
      rect(ctx,x+1,y+1,w-2,h-3,"#4b8297");
      rect(ctx,x+3,y+2,w-6,h-6,"#78b4bc");
      for (const dx of [6,w-9]) rect(ctx,x+dx,y,3,h,"#f6d9a3");
    } else if (type === "podium") {
      rect(ctx, x + 1, y, w - 2, h - 5, "#a87955");
      rect(ctx, x + 2, y + 1, w - 4, 1, "#d8ac79");
      rect(ctx, x + 2, y + h - 5, w - 4, 4, "#795339");
      rect(ctx, x + 4, y + h - 4, 2, 2, "#c39871");
      rect(ctx, x + w - 6, y + h - 4, 2, 2, "#c39871");
      paper(ctx, x + w - 16, y + 3, 10, 8, "#9c7171", "#f1d7ae");
      rect(ctx, x + 5, y + 4, 9, 5, "#5b746f");
      rect(ctx, x + 6, y + 4, 7, 1, "#8fa990");
    } else if (type === "tallShelf") {
      rect(ctx, x + 1, y, w - 2, h - 1, "#986c62");
      rect(ctx, x + 2, y + 2, w - 4, h - 6, "#583e4e");
      for (let row = 0; row < 5; row++) {
        const base = y + 13 + row * 13;
        books(ctx, x + 4, base, w - 7, variant + row);
        rect(ctx, x + 2, base, w - 4, 2, "#bd8c72");
        rect(ctx, x + 2, base + 2, w - 4, 1, "#755062");
      }
      rect(ctx, x + 1, y, 2, h, "#b58976");
      rect(ctx, x + w - 3, y, 2, h, "#a07769");
    } else if (type === "shelf") {
      rect(ctx, x + 1, y + 1, w - 2, h - 3, "#5f4651");
      books(ctx, x + 3, y + h - 4, w - 4, variant);
      rect(ctx, x, y, w, 2, "#a57967");
      rect(ctx, x + 1, y + h - 4, w - 2, 2, "#b38873");
    } else {
      const tones = type === "hallLockers" ? ["#8e869e", "#777183", "#a89fb2"] :
        type === "shoeRack" ? ["#a99b86", "#8a7d72", "#c9b798"] : ["#ae8766", "#886951", "#cfaa86"];
      rect(ctx, x + 1, y, w - 2, h - 1, tones[1]);
      rect(ctx, x + 2, y + 1, w - 4, 3, tones[2]);
      for (let dx = 2; dx < w - 7; dx += 9) {
        rect(ctx, x + dx, y + 4, 7, h - 6, tones[0]);
        rect(ctx, x + dx + 4, y + 6, 2, 1, tones[2]);
        if (type === "shoeRack") rect(ctx, x + dx + 1, y + 10, 5, 2, "#645863");
        else if (type === "hallLockers") {
          rect(ctx, x + dx + 1, y + 8, 3, DOT, "#514c65");
          rect(ctx, x + dx + 1, y + 9, 3, DOT, "#514c65");
        }
        rect(ctx, x + dx, y + 4, DOT, h - 6, "#e9d5bf56");
      }
      rect(ctx, x + 1, y + h - 1, w - 2, 1, "#57444f");
    }
  }

  function floor(ctx, level, palette, random) {
    const corridor = level.corridor;
    rect(ctx, 19, 32, 442, corridor - 32, palette.floor);
    if (level.theme === "entrance") {
      for (let y = 40; y < corridor; y += 14) {
        for (let x = 22; x < 458; x += 16) {
          rect(ctx, x, y, Math.min(16, 458 - x), Math.min(1, corridor - y), palette.groove);
          rect(ctx, x, y, 1, Math.min(14, corridor - y), palette.groove);
          if ((x + y) % 4 === 0) rect(ctx, x + 1, y + 1, 12, 2, "#e2e5c615");
        }
      }
    } else {
      for (let y = 39; y < corridor; y += 7) {
        rect(ctx, 22, y, 436, 2 * DOT, palette.groove);
        rect(ctx, 22, y + 2 * DOT, 436, DOT, palette.highlight);
        let start = 22;
        while (start < 458) {
          const width = Math.min(458 - start, 23 + Math.floor(random() * 33));
          const tint = random() > .49 ? "#fcd2a11a" : "#442b4214";
          const height = Math.min(6, corridor - y - 1);
          if (height <= 0) break;
          rect(ctx, start, y + 1, width, height, tint);
          rect(ctx, start, y + 1, 2 * DOT, height, palette.groove);
          for (let grain = 1; grain < 5 && height > 4; grain++) {
            const offset = Math.min(width, 1 + random() * width);
            const length = Math.min(width - offset, 1 + random() * 7);
            rect(ctx, start + offset, y + 1 + grain, length, DOT, grain % 2 ? "#f8ddb14d" : "#523d4b5a");
          }
          start += width;
        }
      }
    }
    rect(ctx, 21, corridor, 438, 78, palette.hall);
    for (let y = corridor + 2, row = 0; y < 268; y += 11, row++) {
      for (let x = 22, col = 0; x < 458; x += 13, col++) {
        const w = Math.min(13, 458 - x);
        const h = Math.min(11, 268 - y);
        if ((row + col) % 2) rect(ctx, x, y, w, h, palette.tiles);
        rect(ctx, x, y, w, 1, "#302b3b38");
        rect(ctx, x, y, 1, h, "#302b3b38");
        if (w > 3 && h > 3) {
          rect(ctx, x + 1, y + 1, w - 2, DOT, "#e2d8e236");
          rect(ctx, x + 1, y + 1, DOT, h - 2, "#d8c8e32e");
          if ((row + col) % 3) rect(ctx, x + 2, y + 3, 2, DOT, "#e6d4ed43");
          if (w > 7 && h > 6) rect(ctx, x + 6, y + 6, DOT, DOT, "#342b4f44");
        }
      }
    }
    rect(ctx, 22, corridor + 14, 436, 2, "#bdaa9c45");
    rect(ctx, 22, 264, 436, 2, palette.tileEdge);
  }

  const classroomWindows = [[31, 52], [91, 52], [345, 45], [398, 48]];

  function scenery(ctx, level, palette) {
    const library = level.theme === "library";
    const entrance = level.theme === "entrance";
    const windows = entrance ? [[44, 61], [207, 56], [410, 37]] : classroomWindows;
    for (const [x, w] of windows) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(22, 40, 436, level.corridor - 40);
      ctx.clip();
      const light = ctx.createLinearGradient(x, 40, x + 43, 127);
      light.addColorStop(0, "#ffe7ae88");
      light.addColorStop(1, "#ffcb8900");
      for (let pane = 0; pane < 3; pane++) {
        const left = x + pane * w / 3;
        const right = left + w / 3 - 2;
        polygon(ctx, [[left, 38], [right, 38], [right + 43, 127], [left + 43, 127]], light);
      }
      ctx.restore();
      windowPanel(ctx, x, w, 23, entrance || library);
    }
    if (entrance) {
      rect(ctx, 282, 23, 57, 13, "#35474d");
      rect(ctx, 284, 24, 53, 10, "#aac3b0");
      ctx.fillStyle = "#384e54";
      ctx.font = "bold 7px sans-serif";
      ctx.fillText(level.name, 298, 31);
    } else if (library) {
      board(ctx, 180, 20, 110);
      paper(ctx, 309, 22, 17, 13, "#9d7078", "#ddbdad");
    } else {
      board(ctx, 169, 20, 139);
      paper(ctx, 318, 23, 16, 13, "#ab7780", "#e5c4a4");
      paper(ctx, 152, 24, 9, 10, "#678b83", "#b7c5ae");
    }
    rect(ctx, 13, 16, 9, 254, palette.frame);
    rect(ctx, 14, 17, 5, 253, palette.wall);
    rect(ctx, 14, 17, 2, 252, palette.crown);
    rect(ctx, 458, 16, 9, 254, palette.frame);
    rect(ctx, 460, 17, 5, 252, palette.wall);
    rect(ctx, 463, 17, 2, 252, palette.crown);
    rect(ctx, 13, 265, 454, 8, palette.frame);
    rect(ctx, 13, 266, 454, 2, palette.crown);
    rect(ctx, 16, 270, 448, 2, "#242032");
    rect(ctx, 26, 16, 29, 9, "#463743");
    rect(ctx, 27, 17, 27, 6, entrance ? "#a9c3a1" : "#d8b28c");
    ctx.fillStyle = "#4a3540";
    ctx.font = "bold 6px monospace";
    ctx.fillText(level.plate, 33, 22);
  }

  function classroomActorShadow(ctx, actor, corridor, height) {
    const { x, y } = actor;
    const limit = Math.min(127, corridor);
    if (y < 40 || y >= limit) return;
    const reach = (y - 38) / 89;
    const windowX = x - 43 * reach;
    const opening = classroomWindows.find(([left, width]) => windowX >= left && windowX < left + width);
    if (!opening) return;
    const paneWidth = opening[1] / 3;
    if ((windowX - opening[0]) % paneWidth > paneWidth - 2) return;
    const shadowHeight = Math.min(height * (1 - reach * .4), limit - y);
    const dx = shadowHeight * 43 / 89;
    const endX = Math.min(457, x + dx);
    const endY = y + shadowHeight;
    ctx.save();
    ctx.globalAlpha *= (1 - reach) * .4;
    polygon(ctx, [[x - 4, y], [x + 4, y], [endX + 3, endY - 4],
      [endX + 2, endY], [endX - 2, endY], [endX - 4, endY - 4]], "#231929");
    ctx.restore();
  }

  function outdoor(ctx, level) {
    const port = level.theme === "port";
    const random = seededRandom(42);
    const paint = (x,y,w,h,color) => rect(ctx,x,y,w,h,color);
    paint(0,0,480,288,port ? "#173351" : "#613950");
    // Distant skyline, lighted windows and reflections along the quay.
    for (let x=0; x<480; x+=12) {
      const top = Math.floor(random()*21);
      paint(x,top,12,35,port ? "#10243b" : "#462a47");
      for (let y=top+3; y<34; y+=5) {
        if (random()>.35) paint(x+3,y,4,2,port ? "#70bdca" : "#ffb278");
      }
    }
    paint(0,32,480,256,port ? "#154565" : "#362c40");
    for (let i=0;i<480;i++) {
      paint(random()*480,33+random()*255,random()*11,.7,port ? "#71c5d156" : "#e38c6555");
    }
    paint(19,38,442,232,"#211e32");
    paint(22,40,436,226,port ? "#526578" : "#ac786d");
    if (port && quayConcrete.complete && quayConcrete.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = .54;
      ctx.drawImage(quayConcrete, 22, 40, 436, 226);
      ctx.restore();
    } else {
      for (let y=40;y<266;y+=10) {
        paint(22,y,436,.5,"#31253980");
        for (let x=23+(y%20);x<458;x+=20) paint(x,y,.5,10,"#34284465");
      }
    }
    if (port) {
      paintQuayPuddles(ctx);
      for (let x=23;x<455;x+=10) {
        paint(x,40,6,3,"#f1be5a");
        paint(x,262,6,3,"#f1be5a");
      }
      for (let x=25;x<458;x+=60) {
        ellipse(ctx,x,264,4,2,"#162b40");
        paint(x-2,258,4,6,"#26374b");
        paint(x-3,257,6,2,"#9bbcc5");
      }
      for (let x=30;x<450;x+=20) paint(x,153,11,1,"#e5ce95");
    } else {
      paintStreetSurface(ctx);
      for (let x=26;x<447;x+=24) paint(x,128,12,1.5,"#ffe2a2");
      for (const [x] of level.zones) {
        for (let y=109;y<150;y+=6) paint(x-12,y,24,3,"#fff2dcaa");
      }
      for (const x of [32,180,307,447]) {
        paint(x,68,2,29,"#473344");
        paint(x-3,66,8,8,"#513247");
        paint(x-2,67,6,5,"#ffe199");
        ellipse(ctx,x+1,72,14,13,"#ffb44a25");
      }
    }
    floorLighting(ctx, level);
    level.furniture.forEach(piece => contactShadow(ctx, piece));
    for (const {x,y,w,h,type,variant} of level.furniture) {
      shadow(ctx,x,y,w,h);
      paint(x,y,w,h,"#242338");
      if (type === "cargo") {
        const color = ["#be6355","#3f91a1","#cc914d"][variant];
        paint(x+1,y+1,w-2,h-3,color);
        const alongX = w >= h;
        const length = alongX ? w : h;
        const wear = seededRandom(x * 17 + y * 31);
        for (let offset = 4; offset < length - 4; offset += 5) {
          if (alongX) {
            paint(x + offset, y + 3, 2, h - 7, "#241f395c");
            paint(x + offset + 2, y + 3, .7, h - 7, "#ffe2ba84");
          } else {
            paint(x + 3, y + offset, w - 6, 2, "#241f395c");
            paint(x + 3, y + offset + 2, w - 6, .7, "#ffe2ba84");
          }
          const chip = wear();
          if (chip > .68) {
            const chipX = alongX ? x + offset : x + 3 + wear() * (w - 8);
            const chipY = alongX ? y + 3 + wear() * (h - 8) : y + offset;
            paint(chipX, chipY, 1.2, 2.1, "#623831a8");
          }
        }
        paint(x + w - 2.4, y + 2, 1.2, h - 4, "#38253878");
        paint(x + 2, y + h - 3, w - 4, 1.2, "#32243789");
        paint(x+2,y+1,w-4,1,"#f8e9b990");
        paint(x+4,y+5,11,6,"#e1d7af");
        paint(x+6,y+7,7,1,"#3e4057");
        paint(x+6,y+9,4,.5,"#3e4057");
      } else if (type === "van") {
        const roof = ctx.createLinearGradient(x, y + 2, x + w * .25, y + h - 3);
        roof.addColorStop(0, variant ? "#aed3ce" : "#ffe0a3");
        roof.addColorStop(.45, variant ? "#7eacb1" : "#ebae6d");
        roof.addColorStop(1, variant ? "#426e82" : "#ad6e50");
        polygon(ctx, [[x+5,y+2],[x+w-9,y+2],[x+w-2,y+7],[x+w-2,y+h-7],
          [x+w-8,y+h-3],[x+5,y+h-3],[x+2,y+h-7],[x+2,y+6]], roof);
        paint(x+7,y+h-5,w-14,2,variant ? "#304e68" : "#9c4f3a");
        const glass = ctx.createLinearGradient(x+w-22, y+5, x+w-8, y+h-5);
        glass.addColorStop(0, "#899db2");
        glass.addColorStop(.52, "#47566c");
        glass.addColorStop(1, "#282d43");
        polygon(ctx, [[x+w-23,y+5],[x+w-12,y+7],[x+w-10,y+h-8],[x+w-23,y+h-5]], glass);
        paint(x+w-21,y+10,3,4,"#1b23336e");
        paint(x+w-21,y+h-13,3,4,"#1b23336e");
        paint(x+7,y+5,2,h-11,"#465263");
        paint(x+12,y+4,w-40,1,"#fff0c781");
        paint(x+17,y+h-8,w-46,.7,"#281f4043");
        for (const dy of [7,h-10]) paint(x+w-3,y+dy,2,3,"#fff3c0");
        for (const dy of [6,h-9]) paint(x+2,y+dy,1.6,3,"#ee6f5b");
        for (const dx of [9,w-17]) paint(x+dx,y+h-2,8,3,"#242234");
      } else {
        const shade = ["#c45455","#3c8986","#966192"][variant];
        paint(x+2,y+2,w-4,h-4,"#854e49");
        for (let dx=4;dx<w-10;dx+=11) {
          paint(x+dx,y+h-14,9,11,"#ffd797");
          paint(x+dx,y+h-9,9,1,"#b8795d");
        }
        for (let dx=1;dx<w-1;dx+=5) paint(x+dx,y+(type==="shop"?20:1),Math.min(5,w-dx-1),8,dx%10===1?shade:"#ffdda4");
        if (type==="shop") {
          paint(x+2,y+2,w-4,17,shade);
          ctx.fillStyle="#fff0c6";
          ctx.font="bold 9px sans-serif";
          ctx.textAlign="center";
          ctx.fillText(["花屋","パン工房","喫茶店"][variant],x+w/2,y+14);
        }
      }
    }
  }

  function paintStreetSurface(ctx) {
    const asphalt = ctx.createLinearGradient(0, 105, 0, 153);
    asphalt.addColorStop(0, "#403b4b");
    asphalt.addColorStop(.4, "#59515c");
    asphalt.addColorStop(.75, "#4a424e");
    asphalt.addColorStop(1, "#352f40");
    rect(ctx, 22, 105, 436, 48, asphalt);
    const random = seededRandom(363);
    for (let i = 0; i < 280; i++) {
      const x = 23 + random() * 433;
      const y = 108 + random() * 42;
      rect(ctx, x, y, .35 + random() * 1.1, .4, i % 3 ? "#1e1c2a33" : "#e3d8d52b");
    }
    for (const y of [111, 145]) {
      for (let x = 25; x < 455; x += 18) {
        rect(ctx, x, y, 11 + random() * 6, .65, "#221e303c");
      }
    }
    for (const y of [105, 151]) {
      rect(ctx, 22, y - 1, 436, 4, "#2923339c");
      rect(ctx, 22, y - 1, 436, 1.4, "#edc09d");
      rect(ctx, 22, y + 1, 436, .85, "#9d766e");
      for (let x = 37; x < 457; x += 34) rect(ctx, x, y - 1, .65, 2.8, "#3b2e3da8");
    }
    for (const [x, y] of [[77, 108], [263, 148], [417, 108]]) {
      rect(ctx, x, y, 11, 3.2, "#292633");
      for (let slit = 1; slit < 10; slit += 2) rect(ctx, x + slit, y + .6, .6, 1.8, "#b292887d");
    }
  }

  function paintQuayPuddles(ctx) {
    const random = seededRandom(612);
    for (const x of [62, 178, 302, 414]) {
      for (const edge of [47, 249]) {
        const sign = edge < MAP_HEIGHT / 2 ? 1 : -1;
        const patches = 1 + Math.floor(random() * 4);
        for (let i = 0; i < patches; i++) {
          const y = edge + sign * (7 + i * 8 + random() * 7);
          const offset = x + (random() - .5) * 49;
          const width = 4 + random() * 13;
          const depth = 1 + random() * 3;
          const reflectedLight = 1 - Math.min(.65, Math.hypot(x - offset, y - edge) / 54);
          const puddle = [[offset-width,y], [offset-width*.72,y-depth], [offset+width*.45,y-depth*.8],
            [offset+width,y+depth*.1], [offset+width*.68,y+depth], [offset-width*.6,y+depth*.7]];
          polygon(ctx, puddle, "#263d548e");
          const specular = ctx.createLinearGradient(offset-width, y, offset+width, y);
          specular.addColorStop(0, "#bfeaff00");
          specular.addColorStop(Math.max(.16, Math.min(.84, .5 + (x - offset) / (width * 2))), "#d5f6ffb0");
          specular.addColorStop(1, "#bfeaff00");
          ctx.save();
          ctx.globalAlpha *= reflectedLight;
          rect(ctx, offset - width * .8, y - .8, width * 1.6, .8, specular);
          rect(ctx, offset - width * .42, y + 1, width * .87, .6, "#a6cfe943");
          ctx.restore();
        }
      }
    }
  }

  function harborWater(ctx, elapsed) {
    for (const lightX of [35, 86, 147, 226, 287, 352, 436]) {
      for (let ripple = 0; ripple < 3; ripple++) {
        const wave = Math.sin(elapsed * (1.45 + ripple * .36) + lightX * .13 + ripple);
        const x = lightX + wave * (1 + ripple * .65);
        const y = 273 + ripple * 4;
        ctx.fillStyle = wave > .2 ? "#9dd9ee75" : "#62a6c34c";
        ctx.fillRect(x, y, 2 + (wave + 1) * (1.6 + ripple), .6);
      }
    }
  }

  function floorLighting(ctx, level) {
    const port = level.theme === "port";
    ctx.save();
    ctx.beginPath();
    ctx.rect(22, 40, 436, 226);
    ctx.clip();
    for (const x of [62, 178, 302, 414]) {
      for (const y of [47, 249]) {
        const pool = ctx.createRadialGradient(x, y, 3, x, y, port ? 42 : 55);
        pool.addColorStop(0, port ? "#c5efff64" : "#ffc48170");
        pool.addColorStop(.4, port ? "#9fd7fe2a" : "#ff9d4534");
        pool.addColorStop(1, "#ffffff00");
        ctx.fillStyle = pool;
        ctx.fillRect(x - 55, y - 55, 110, 110);
      }
    }
    ctx.restore();
  }

  function contactShadow(ctx, piece) {
    const { x, y, w, h } = piece;
    const shade = ctx.createLinearGradient(x, y + h - 2, x, y + h + 10);
    shade.addColorStop(0, "#1d14297a");
    shade.addColorStop(1, "#1d142900");
    polygon(ctx, [[x, y + h - 2], [x + w, y + h - 2],
      [x + w + 7, y + h + 10], [x + 7, y + h + 10]], shade);
  }

  function makeMap(level) {
    const map = document.createElement("canvas");
    const ctx = mapContext(map);
    if (level.theme !== "classroom") {
      outdoor(ctx,level);
      return map;
    }
    const palette = palettes[level.theme];
    const random = seededRandom(57 + level.corridor);
    rect(ctx, 0, 0, MAP_WIDTH, MAP_HEIGHT, "#1c1926");
    for (let x = 4; x < 478; x += 8) {
      for (let y = 4; y < 287; y += 8) rect(ctx, x, y, 1, 1, "#352e42");
    }
    rect(ctx, 16, 24, 455, 254, "#110e1c");
    rect(ctx, 13, 15, 454, 25, palette.wall);
    rect(ctx, 14, 15, 452, 2, palette.crown);
    floor(ctx, level, palette, random);
    rect(ctx, 21, 39, 438, 1, "#332838");
    rect(ctx, 21, 40, 438, 2, "#33283866");
    scenery(ctx, level, palette);
    let left = 22;
    for (const segment of level.walls) {
      if (segment.x > left) {
        const width = segment.x - left;
        rect(ctx, left, segment.y, width, 11, palette.tileEdge);
        rect(ctx, left, segment.y + 2, width, 7, palette.highlight);
        rect(ctx, left, segment.y + 9, width, 2, "#d3b292");
      }
      rect(ctx, segment.x, segment.y + 9, segment.w, 6, "#2e263a44");
      rect(ctx, segment.x, segment.y, segment.w, 11, palette.frame);
      rect(ctx, segment.x, segment.y, segment.w, 3, palette.crown);
      rect(ctx, segment.x + 1, segment.y + 4, segment.w - 2, 4, palette.wall);
      if (segment.w > 56) {
        const mid = segment.x + Math.floor(segment.w / 2);
        rect(ctx, mid - 23, segment.y - 1, 46, 9, "#453642");
        rect(ctx, mid - 22, segment.y, 44, 7, "#ad927f");
        paper(ctx, mid - 18, segment.y + 1, 8, 6, "#977879", "#e7caa8");
        paper(ctx, mid - 5, segment.y, 8, 7, "#757b93", "#bcb4c8");
        paper(ctx, mid + 8, segment.y + 1, 10, 5, "#68887e", "#c0c3a7");
      }
      left = segment.x + segment.w;
    }
    for (let i = 0; i < 100; i++) {
      const x = 23 + Math.floor(random() * 433);
      const y = 42 + Math.floor(random() * 220);
      if (Math.abs(y - level.corridor) > 12) rect(ctx, x, y, 1, 1, random() > .5 ? "#efe0c029" : "#382a372f");
    }
    ctx.fillStyle = "#efe4ef9e";
    ctx.font = 'bold 7px sans-serif';
    const corridorLabel = { classroom: "廊下", library: "渡り廊下", entrance: "玄関ホール" }[level.theme];
    ctx.fillText(corridorLabel, 27, level.corridor + 29);
    rect(ctx, 27, level.corridor + 32, Math.ceil(ctx.measureText(corridorLabel).width), 1, "#e4d4df53");
    const pieces = [...level.furniture].sort((a, b) => a.y + a.h - b.y - b.h);
    pieces.forEach(piece => contactShadow(ctx, piece));
    pieces.forEach(piece => furniture(ctx, piece));
    return map;
  }

  function exit(ctx, x, y, unlocked, phase) {
    const frame = unlocked ? "#a7e9bb" : "#7db4a0";
    rect(ctx, x - 13, y + 2, 26, 7, "#282a3f44");
    rect(ctx, x - 12, y + 2, 24, 6, "#48615f");
    rect(ctx, x - 11, y + 6, 22, 1, "#86ac98");
    rect(ctx, x - 12, y - 23, 24, 26, "#32434d");
    rect(ctx, x - 10, y - 22, 20, 24, frame);
    rect(ctx, x - 8, y - 20, 16, 21, unlocked ? "#436e65" : "#344f55");
    rect(ctx, x - 7, y - 18, 13, 11, unlocked ? "#a9e8b4" : "#a1c2ac");
    rect(ctx, x - 6, y - 18, 3, 10, "#d9edc1");
    rect(ctx, x, y - 18, 1, 11, "#55746f");
    rect(ctx, x + 5, y - 5, 2, 2, "#dbd5a9");
    rect(ctx, x - 10, y - 29, 20, 5, unlocked ? "#a3e8b7" : "#548b78");
    ctx.font = "bold 5px monospace";
    ctx.fillStyle = unlocked ? "#304d4a" : "#e1f2d2";
    ctx.fillText("EXIT", x - 6, y - 25);
    if (unlocked) ellipse(ctx, x, y + 7, 16 + Math.sin(phase * 4), 3, "#9de5be58");
  }

  function sparkle(ctx, x, y, fill, size) {
    rect(ctx, x - size, y, size * 2 + 1, 1, fill);
    rect(ctx, x, y - size, 1, size * 2 + 1, fill);
  }

  function loot(ctx, pickup, time) {
    const bob = Math.round(Math.sin(time * 3.4 + pickup.x) * 1.2);
    const { x, y } = pickup;
    const isKey = pickup.item === undefined;
    const color = isKey ? "#ffdc84" : "#ded2ff";
    ellipse(ctx, x, y + 3, 8, 3, "#3e30404a");
    ellipse(ctx, x, y + 2, 11, 5, isKey ? "#ffe69938" : "#e2c9ff28");
    if (isKey) {
      key(ctx, x, y - 3 + bob);
      sparkle(ctx, x + 7, y - 10 + bob, "#fff2bd", 2);
    } else {
      ctx.save();
      ctx.translate(x, y - 4 + bob);
      ctx.scale(.56, .56);
      item(ctx, ITEMS[pickup.item].art, 0, 0);
      ctx.restore();
    }
    sparkle(ctx, x - 8, y - 4, color, 1);
  }

  function person(ctx, actor, phase, player) {
    const x = snap(actor.x);
    const y = snap(actor.y);
    const teacher = actor.role === "teacher";
    const hero = player ? actor.hero : -1;
    const colors = player ? HEROES[hero].colors :
      teacher ? ["#46323c", "#75504e", "#edb58f", "#a46b59", "#635061", "#eab993"] :
      actor.role === "student2" ? ["#3d384d", "#674960", "#e6ab96", "#9c85a6", "#56486c", "#dbd7e8"] :
      ["#353446", "#555167", "#e8bcaa", "#858fab", "#4a526f", "#dde0eb"];
    const [ink, hair, skin, fabric, skirt, detail] = colors;
    const disabled = actor.sleep > 0 || actor.stun > 0;

    const side = Math.cos(actor.facing) > .5 ? 1 : Math.cos(actor.facing) < -.5 ? -1 : 0;
    const back = Math.sin(actor.facing) < -.6;
    if (!player) ellipse(ctx, x, y + 1, 8, 3, "#3b2f4888");

    if (disabled) {
      rect(ctx, x - 9, y - 7, 16, 7, ink);
      rect(ctx, x - 8, y - 8, 8, 6, hair);
      rect(ctx, x - 6, y - 7, 5, 4, skin);
      rect(ctx, x + 1, y - 6, 7, 5, fabric);
      rect(ctx, x + 7, y - 4, 3, 3, ink);
      ctx.fillStyle = actor.sleep > 0 ? "#ead6ff" : "#ffdfa0";
      ctx.font = "bold 8px monospace";
      ctx.fillText(actor.sleep > 0 ? "z Z" : "*", x - 2, y - 11 + Math.sin(phase * 5));
      return;
    }

    ctx.save();
    ctx.translate(x, y);
    const stride = actor.moving ? Math.sin((actor.gait || 0) * Math.PI) : 0;
    const pixel = (a, b, w, h, color) => rect(ctx, a, b, w, h, color);
    const shape = (points, color) => polygon(ctx, points, color);
    for (const leg of [-1, 1]) {
      const foot = leg * 2.35 + stride * leg * (side ? 2 : .5);
      const lift = Math.max(0, stride * leg) * 1.8;
      pixel(foot - 1.4, -7, 2.8, 6 - lift, ink);
      pixel(foot - 1, -5, .6, 3 - lift, skirt);
      pixel(foot - 1.8 + side * .6, -2 - lift, 3.6, 2, ink);
      pixel(foot - 1.4 + side * .6, -1.9 - lift, 2.8, 1.25, detail);
      pixel(foot - 1.4 + side * .6, -.9 - lift, 2.8, .4, player ? "#ec729d" : skirt);
    }
    ctx.translate(0, -Math.abs(stride) * .65);
    shape([[-5,-15],[5,-15],[6,-9],[4,-9],[5.6,-5],[-5.6,-5],[-4,-9],[-6,-9]], ink);
    pixel(-4.6,-14,9.2,5.4,fabric);
    pixel(-3.8,-10,7.6,1.6,skirt);
    for (let i = -2; i <= 2; i++) {
      const hem = i * 2;
      shape([[i*1.5-.65,-9],[i*1.5+.65,-9],[hem+.8,-5.6],[hem-.8,-5.6]], skirt);
      pixel(hem-.6,-6.4,1.3,.45,player ? "#bf9eea" : fabric);
    }
    for (const arm of [-1,1]) {
      const hand = -10 + arm * stride * 1.5;
      pixel(arm*5-1.5,hand-3,3,4.8,ink);
      pixel(arm*5-1,hand-3,2,3,fabric);
      pixel(arm*5-1,hand-.8,2,.5,detail);
      pixel(arm*5-.8,hand,1.6,1.3,skin);
    }
    shape([[-4,-14],[4,-14],[0,-10]],detail);
    shape([[-3,-14],[3,-14],[0,-11]],skirt);
    if (!back) {
      pixel(-.8,-12,1.6,3,player ? "#ec537c" : ink);
      if (player) pixel(-2,-12,4,1.3,"#ff92ac");
    }
    // Oversized heads and a soft idle bob keep faces readable at map scale.
    ctx.translate(0, -12 + .38 * Math.sin(phase * 3 + actor.x * .03));
    ctx.scale(player ? 1.45 : 1.29, 1.22);
    ctx.translate(0, 12);
    const locks = ink;
    for (const [width,top,height] of [[6,-24.8,1],[10,-24,1.4],[12,-23,2],[13.6,-21,6],[12,-15,1.8],[9,-13.4,1]]) {
      pixel(-width/2,top,width,height,locks);
    }
    pixel(-5.7,-21.8,11.4,7.7,hair);
    pixel(-4.5,-23,9,3,hair);
    pixel(-3,-24,6,1.6,hair);
    if (!back) {
      ctx.translate(side * 1.25,0);
      pixel(-5,-19,10,4.9,skin);
      pixel(-4.2,-14.5,8.4,1.2,skin);
      pixel(-3.4,-14.5,6.8,1.3,skin);
      pixel(-2,-13.4,4,.6,skin);
      pixel(-4,-18.9,8,.7,"#d99185");
      for (const eye of [-1,1]) {
        if (side && side === eye) continue;
        const offset = eye*2.4 + side;
        pixel(offset-1,-17.8,2,.6,ink);
        const blink = (phase + (player ? 0 : actor.waypoint)) % 4 > 3.84;
        if (!blink) {
          pixel(offset-1,-17.5,2,2.3,ink);
          pixel(offset-.65,-16.1,1.4,.7,player ? "#945595" : "#895951");
          pixel(offset-.7,-17.45,.8,.8,"#fff8ec");
        }
        ellipse(ctx,offset,-14.9,1.25,.5,"#ec9292");

        pixel(offset-.9,-15.4,1.8,.5,"#e68d90");
        if (teacher) {
          pixel(offset-1.6,-18,3.2,.4,ink);
          pixel(offset-1.6,-15.7,3.2,.4,ink);
          pixel(offset-1.6,-18,.4,2.3,ink);
        }
      }
      pixel(-.6+side,-14.3,1.2,.4,"#a45360");
      for (const edge of [-1,1]) pixel(side+edge*.8,-14.7,.4,.4,"#a45360");
      for (let i=-4;i<=4;i+=2) pixel(i-.7,-20,1.6,1.1+(i+4)%3*.4,hair);
      ctx.translate(-side*1.25,0);
    }
    for (let i=-5;i<=5;i++) {
      const edge = Math.abs(i);
      const shine = player ? "#a87aa6" : "#bfa2a080";
      pixel(i-.3,-22.3+edge*.3,.8,i%3 ? .6 : 1.1,shine);
      if (back || edge>=4.8) {
        pixel(i-.45,-19,.8,5.4+Math.cos(i)*.6,hair);
        pixel(i-.35,-18,.3,3.8,locks);
      }
    }
    if (hero === 1) {
      for (let i=-2;i<=2;i++) {
        const a = i*2.5;
        const top = -25 - Math.cos(i*3)*1.3;
        shape([[a-2,-22],[a+1,top],[a+2,-21]],hair);
        pixel(a,-23,1.5,.7,"#ffa04a");
      }
      pixel(-4,-12,8,4,back ? "#253859" : "#ffc334");
      pixel(-1,-12,2,4,back ? "#517293" : "#fff3ce");
    } else if (hero === 2) {
      const tail = side === 1 ? -1 : 1;
      for (let i=0;i<6;i++) {
        const tx = tail*(4 + Math.sin(i*.52)*4 + stride*.65);
        ellipse(ctx,tx,-24+i*2.2,3.4-i*.36,2.7,ink);
        ellipse(ctx,tx,-24+i*2.2,2.8-i*.36,2.1,hair);
        pixel(tx,-25+i*2.2,1,.8,"#53d5ba");
      }
      for (const dx of [-1,1]) ellipse(ctx,tail*4+dx*1.8,-24,2,1.6,"#ffd355");
      pixel(-.7,-12,1.4,3,"#006c71");
    } else if (hero === 3) {
      if (!back) {
        ctx.lineWidth=.65;
        ctx.strokeStyle="#542c2e";
        for (const dx of [-2.6,2.6]) {
          ctx.beginPath();
          ctx.arc(dx+side,-16.7,2.3,0,2*Math.PI);
          ctx.stroke();
        }
        pixel(-.6+side,-17,1.2,.6,ink);
        pixel(-3,-12,6,1.5,"#b45149");
        pixel(-3,-10.5,6,1.5,"#416185");
      }
      pixel(-2,-25.5,2,2,hair);
    } else if (hero === 4) {
      for (const dx of [-6,6]) {
        ellipse(ctx,dx,-23,3.8,3.6,ink);
        ellipse(ctx,dx,-23,3.3,3.1,hair);
        pixel(dx-1.5,-25,3,1,"#ffbc78");
        pixel(dx-1,-21,2,.8,"#fa9dc7");
      }
      pixel(-3,-12,6,5,skirt);
      pixel(2,-10,4,4,"#b48fe2");
      pixel(3,-9,2,1,"#ffe897");
    } else if (hero === 0) {
      ellipse(ctx,4,-22,1.7,1.3,"#ff8ba9");
      ellipse(ctx,6.4,-21,1.5,1.5,"#f26496");
      pixel(4.7,-22,1.3,1.4,"#fff0ad");
      pixel(3.2,-20,3,.8,"#ffe6a6");
      pixel(3.8,-18.7,2.4,.6,"#f9a2ba");
    }
    if (!player && actor.district !== "classroom") {
      const cap = actor.district === "port" ? "#ffc155" : "#426384";
      pixel(-6,-23,12,3.5,cap);
      pixel(-4,-24.5,8,2,cap);
      pixel(-6.5+side,-20,13,1.2,"#23263f");
      pixel(-1,-22.5,2,2,"#fff3bb");
    } else if (actor.role === "student2") {
      for (const edge of [-1,1]) {
        ellipse(ctx,edge*6,-22,2.7,2.6,ink);
        ellipse(ctx,edge*6,-22.5,2,1.6,hair);
        pixel(edge*6-1,-20.8,2,.8,"#f8bf77");
      }
    }
    ctx.restore();
  }

  function playerRing(ctx, player) {
    const x = snap(player.x);
    const y = snap(player.y) + 1;
    const radius = player.box ? 14.2 : 11.5;
    ellipse(ctx, x, y, radius + 1.6, 5.5, "#281c42dd");
    ellipse(ctx, x, y, radius, 4.4, "#ebdcff");
    ellipse(ctx, x, y - DOT, radius - 1.8, 2.8, "#78639aca");
  }

  function prompt(ctx, x, y, label) {
    ctx.font = 'bold 8px "Hiragino Sans", "Yu Gothic UI", sans-serif';
    const w = Math.ceil(ctx.measureText(label).width) + 23;
    const left = Math.max(8, Math.min(MAP_WIDTH - w - 8, Math.round(x - w / 2)));
    const top = Math.max(8, Math.min(MAP_HEIGHT - 16, Math.round(y - 14)));
    rect(ctx, left + 1, top + 1, w, 15, "#2e2336aa");
    rect(ctx, left, top, w, 14, "#ad8fb8");
    rect(ctx, left + 1, top + 1, w - 2, 12, "#2c2135");
    rect(ctx, left + 3, top + 3, 10, 8, "#ffd482");
    ctx.fillStyle = "#352535";
    ctx.font = "bold 7px monospace";
    ctx.fillText("E", left + 6, top + 9);
    ctx.fillStyle = "#fbedff";
    ctx.font = 'bold 8px "Hiragino Sans", "Yu Gothic UI", sans-serif';
    ctx.fillText(label, left + 17, top + 10);
  }

  const iconPaths = {
    help: { lines: [[[9, 8], [9, 6], [11, 5], [14, 5], [16, 7], [16, 9], [14, 11], [12, 12], [12, 14]], [[12, 17.5], [12, 18]]], circles: [[12, 12, 10]] },
    sound: { lines: [[[3, 9], [7, 9], [12, 5], [12, 19], [7, 15], [3, 15], [3, 9]], [[15, 9], [17, 11], [17, 13], [15, 15]], [[18, 5], [21, 8], [22, 12], [21, 16], [18, 19]]] },
    mute: { lines: [[[3, 9], [7, 9], [12, 5], [12, 19], [7, 15], [3, 15], [3, 9]], [[16, 9], [22, 15]], [[22, 9], [16, 15]]] },
    pause: { lines: [[[9, 5], [9, 19]], [[15, 5], [15, 19]]], width: 2.6 },
    clock: { lines: [[[12, 6], [12, 12], [16, 14]]], circles: [[12, 12, 9]] },
    target: { lines: [[[12, 2], [12, 6]], [[12, 18], [12, 22]], [[2, 12], [6, 12]], [[18, 12], [22, 12]]], circles: [[12, 12, 7], [12, 12, 2]], color: "#ffd480" },
    eye: { lines: [[[2, 12], [6, 8], [9, 6], [15, 6], [18, 8], [22, 12], [18, 16], [15, 18], [9, 18], [6, 16], [2, 12]]], circles: [[12, 12, 3]], color: "#cfb5fa" },
    bag: { lines: [[[5, 8], [19, 8], [20, 21], [4, 21], [5, 8]], [[8, 13], [8, 7], [9, 4], [11, 3], [13, 3], [15, 4], [16, 7], [16, 13]]], color: "#9bd9bb" },
    layers: { lines: [[[2, 7], [12, 2], [22, 7], [12, 12], [2, 7]], [[2, 12], [12, 17], [22, 12]], [[2, 17], [12, 22], [22, 17]]] },
    lock: { lines: [[[5, 10], [19, 10], [19, 21], [5, 21], [5, 10]], [[8, 10], [8, 6], [10, 3], [14, 3], [16, 6], [16, 10]], [[12, 14], [12, 17]]] },
    retry: { lines: [[[5, 5], [5, 11], [11, 11]], [[5, 11], [8, 6], [13, 4], [18, 6], [21, 10], [21, 15], [18, 19], [13, 20], [9, 18]]] },
    home: { lines: [[[3, 11], [12, 3], [21, 11]], [[6, 10], [6, 21], [18, 21], [18, 10]], [[10, 21], [10, 15], [14, 15], [14, 21]]] },
    play: { lines: [[[8, 5], [18, 12], [8, 19], [8, 5]]], color: "#3d2929", width: 2.25 },
    arrow: { lines: [[[6, 13], [12, 7], [18, 13]], [[12, 7], [12, 20]]] },
    check: { lines: [[[5, 12], [10, 17], [20, 7]]], color: "#b0efc8", width: 2.4 },
  };

  const images = new Map();

  function imageFor(name, isIcon) {
    const keyName = isIcon ? "icon:" + name : name;
    if (images.has(keyName)) return images.get(keyName);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = isIcon ? 48 : 24 * SCALE;
    const ctx = canvas.getContext("2d");
    if (isIcon) {
      const icon = iconPaths[name];
      ctx.scale(2, 2);
      ctx.lineWidth = icon.width || 1.65;
      ctx.lineJoin = ctx.lineCap = "round";
      ctx.strokeStyle = icon.color || "#dfd2ed";
      for (const line of icon.lines || []) {
        ctx.beginPath();
        line.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.stroke();
      }
      for (const [x, y, r] of icon.circles || []) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (name === "box") {
      ctx.scale(SCALE, SCALE);
      box(ctx, 11, 16, 0, false, true);
    } else {
      ctx.scale(SCALE, SCALE);
      item(ctx, name, 12, 12);
    }
    const url = canvas.toDataURL();
    images.set(keyName, url);
    return url;
  }

  function hydrate(node, name, isIcon) {
    const img = new Image();
    img.alt = "";
    img.draggable = false;
    img.src = imageFor(name, isIcon);
    node.replaceChildren(img);
  }

  return { rect, polygon, ellipse, box, exit, loot, person, playerRing, prompt, sparkle, makeMap, mapContext, hydrate, harborWater, classroomActorShadow, quayConcreteReady };
})();
