// Miniatures use the same 2:1 projection as the island.
window.CityArt = (() => {
  const point = (x, y, z = 0) => [x - y, (x + y) / 2 - z];
  const poly = (points, c) =>
    '<polygon points="' + points.join(" ") + '" fill="' + c + '"/>';
  const dot = (x, y, r, c, h = r) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    r +
    '" ry="' +
    h +
    '" fill="' +
    c +
    '"/>';
  const stroke = (a, b, w, c) =>
    '<path d="M' +
    a +
    "L" +
    b +
    '" fill="none" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round"/>';
  const square = (x, y, z, w, d) => [
    point(x, y, z),
    point(x + w, y, z),
    point(x + w, y + d, z),
    point(x, y + d, z),
  ];
  const cream = ["#fff8dc", "#f9deb4", "#cc9b79"],
    red = ["#ff9872", "#f5533f", "#bc3433"],
    blue = ["#9ee9ec", "#4798b7", "#275477"],
    slate = ["#6887a0", "#405876", "#26395a"],
    gold = ["#fff49b", "#ffc646", "#dd8032"];
  function box(x, y, z, w, d, h, [top, left, right]) {
    const a = square(x, y, z, w, d),
      b = square(x, y, z + h, w, d);
    return (
      poly([a[2], a[3], b[3], b[2]], left) +
      poly([a[1], a[2], b[2], b[1]], right) +
      poly(b, top)
    );
  }
  function tree(x, y, r = 9, pink = false) {
    const [u, v] = point(x, y),
      c = pink
        ? ["#d55880", "#ff92ac", "#ffd1cf"]
        : ["#128574", "#56bf66", "#b3e868"];
    return (
      dot(u + 3, v, r, "#24596c40", r * 0.44) +
      stroke([u, v], [u, v - 14], 3, "#815542") +
      dot(u, v - 16, r, c[0], r * 1.24) +
      dot(u - 2, v - 19, r * 0.88, c[1], r) +
      dot(u - 4, v - 23, r * 0.54, c[2])
    );
  }
  function tower(x, y, w, d, f, wall, glass = blue) {
    let a = box(x, y, 0, w, d, 4, slate);
    for (let n = 0; n < f; n++) {
      let z = 4 + n * 12;
      a +=
        box(x, y, z, w, d, 12, wall) +
        box(x - 0.4, y - 0.4, z + 3, w + 0.8, d + 0.8, 7, glass);
      for (let j = 2; j < w; j += 8)
        a += box(x + j, y + d, z + 3, 1, 1, 7, wall);
      for (let j = 2; j < d; j += 8)
        a += box(x + w, y + j, z + 3, 1, 1, 7, wall);
    }
    const z = 4 + f * 12;
    return (
      a +
      box(x - 1, y - 1, z, w + 2, d + 2, 2, wall) +
      box(x + 4, y + 4, z + 2, w * 0.45, d * 0.4, 5, cream) +
      box(x + 6, y + 6, z + 7, 5, 5, 1, slate)
    );
  }
  function shop(x, y, w, d, z, c, wall = cream) {
    let a =
      box(x, y, 0, w, d, z, wall) +
      box(x - 2, y - 2, z, w + 4, d + 4, 5, c) +
      box(x + 2, y + 2, z + 5, w - 4, d - 4, 1, c);
    for (let i = 2; i < w - 4; i += 7)
      a += box(x + i, y + d, 1, 5, 1, 13, blue);
    for (let i = 0; i < w; i += 5)
      a += box(x + i, y + d, 14, 5, 6, 4, i % 2 ? cream : c);
    for (let i = 2; i < d - 4; i += 8)
      a += box(x + w, y + i, 4, 1, 5, 8, slate);
    return a;
  }
  function model(id, l = 1) {
    let a = dot(6, 0, 46, "#1c496c30", 20) + tree(-29, -19, 12) + tree(27, -22);
    const h = l - 1;
    switch (id) {
      case 0: {
        const peak = -129 - h * 14;
        for (const side of [-1, 1]) {
          const at = (t) => [
            side * (34 * (1 - t) ** 2 + 2),
            10 + t * (peak - 10),
          ];
          for (let n = 0; n < 10; n++) {
            let t = n / 10,
              b = at(t),
              e = at(t + 0.1);
            a += stroke(
              b,
              e,
              7 - 4 * t,
              n === 4 || n === 8 ? "#fffbe3" : "#f74427",
            );
            a += stroke(b, [-e[0], e[1]], 2, n === 4 ? "white" : "#df3d21");
          }
        }
        for (let t of [0.42, 0.77]) {
          const y = 10 + t * (peak - 10),
            w = t < 0.5 ? 20 : 11;
          a +=
            box(-w / 2, -w / 2, -y, w, w, 8, red) +
            box(-w / 2, -w / 2, -y + 2, w, w, 4, slate);
        }
        a +=
          stroke([0, peak], [0, peak - 19], 3, "#e94230") +
          stroke([0, peak - 5], [0, peak - 10], 3, "white") +
          dot(0, peak - 19, 2, "#fff99a");
        break;
      }
      case 1:
        a +=
          tower(-24, -22, 42, 39, 6 + h * 2, cream) +
          tower(4, 8, 24, 20, 2 + h, slate);
        break;
      case 2:
        a +=
          tower(-25, -24, 49, 46, 3 + h, cream, slate) +
          shop(-24, 17, 49, 8, 18, red) +
          box(-17, -10, 43 + h * 12, 34, 3, 13, red);
        for (let i = -14; i < 15; i += 6)
          a += box(i, -7, 46 + h * 12, 4, 1, 7, cream);
        break;
      case 3: {
        let r = 42 + h * 6,
          y = -r - 10;
        for (let dir of [-1, 1])
          a += stroke([dir * 22, 8], [0, y], 6, "#395872");
        a +=
          '<g><animateTransform attributeName="transform" type="rotate" from="0 0 ' +
          y +
          '" to="360 0 ' +
          y +
          '" dur="36s" repeatCount="indefinite"/><circle cx="0" cy="' +
          y +
          '" r="' +
          r +
          '" fill="none" stroke="#d34448" stroke-width="5"/><circle cx="0" cy="' +
          y +
          '" r="' +
          (r - 6) +
          '" fill="none" stroke="#fff9df" stroke-width="2"/>';
        for (let n = 0; n < 14; n++) {
          let t = (n * Math.PI) / 7,
            x = Math.cos(t) * r,
            v = y + Math.sin(t) * r;
          a +=
            stroke([0, y], [x, v], 1.7, "#fffce6") +
            dot(x, v, 6, ["#e94152", "#ffb12f", "#1c94cb"][n % 3]) +
            dot(x, v - 1, 3.6, "#e3ffff", 2.5);
        }
        a += dot(0, y, 10, "#e94354") + dot(0, y, 6, "#ffdc59") + "</g>";
        break;
      }
      case 4:
        for (let i = -26; i < 25; i += 18)
          a += shop(i, -25, 16, 46, 22 + h * 7, blue);
        a += box(-23, 28, 1, 20, 6, 4, gold) + box(5, 28, 1, 12, 6, 5, red);
        break;
      case 5:
        for (let i = 0; i < 7 + h * 2; i++) {
          let w = 17 - i * 0.8;
          a += box(-w / 2, -w / 2, i * 10, w, w, 10, i % 2 ? cream : red);
          if (i === 6 + h * 2)
            a +=
              box(-13, -13, i * 10 + 10, 26, 26, 3, slate) +
              box(-7, -7, i * 10 + 13, 14, 14, 10, gold) +
              box(-10, -10, i * 10 + 23, 20, 20, 4, red);
        }
        a += shop(7, 4, 20, 15, 19, red);
        break;
      case 6: {
        for (let i = 0; i < 5; i++) {
          let z = i * (17 + h * 3),
            w = 42 - i * 4;
          a +=
            box(-w * 0.29, -w * 0.29, z, w * 0.58, w * 0.58, 16 + h * 3, red) +
            box(-w * 0.3, -w * 0.3, z + 6, w * 0.6, w * 0.6, 4, cream);
          for (let j = 0; j < 4; j++) {
            let b = w - j * 6;
            a += box(-b / 2, -b / 2, z + 12 + h * 3 + j * 2, b, b, 2, slate);
          }
        }
        a += stroke([0, -90 - h * 15], [0, -113 - h * 15], 3, "#e9a830");
        break;
      }
      case 7:
        a +=
          shop(-27, -23, 25, 44, 28 + h * 8, slate) +
          shop(1, -18, 24, 40, 20 + h * 9, red);
        for (let x = -40; x <= 0; x += 10)
          a += dot(x, -10 + x * 0.5, 4, "#ff492e", 6);
        break;
      case 8:
        a += dot(0, 1, 36, "#4ec9dc", 17) + dot(-4, 0, 32, "#82e4e1", 13);
        for (let i = -22; i <= 22; i += 5)
          a += box(i, -6, 1, 4, 12, 3 + Math.cos(i / 15) * 5, red);
        a +=
          tree(-24, -6, 17 + h * 2, true) +
          tree(-12, -25, 14, true) +
          tree(25, 5, 12 + h * 3, true);
        break;
      case 9:
        a +=
          tower(-23, -22, 21, 31, 8 + h, blue, slate) +
          tower(2, -22, 21, 31, 8 + h, blue, slate) +
          tower(-19, 9, 40, 16, 3 + h, cream);
        break;
      case 10:
        a +=
          shop(-22, -21, 41, 36, 25 + h * 9, red) +
          box(-12, -11, 30 + h * 9, 9, 9, 12, cream);
        for (let x of [-12, 10])
          a +=
            box(x, 24, 0, 3, 3, 11, cream) +
            box(x - 5, 19, 11, 13, 13, 3, gold);
        break;
      case 11:
        a +=
          shop(-24, -24, 48, 46, 43 + h * 11, slate, red) +
          box(-24, 22, 19, 48, 4, 16, gold);
        for (let i = 0; i < 9; i++)
          a += dot(-46 + i * 5, -40 + i * 2.5, 2, "#fffde4");
        a += box(-20, -12, 48 + h * 11, 39, 4, 18, red);
        for (let i = 0; i < 6; i++)
          a += box(-18 + i * 6, -8, 52 + h * 11, 4, 1, 10, gold);
        break;
    }
    return a + tree(-12, 30, 7) + tree(29, 14, 8) + tree(28, 27, 6);
  }
  const cache = {};
  function sprite(id, l = 1, night = false, thumb = false) {
    let key = [id, l, night, thumb].join(":");
    if (cache[key]) return cache[key];
    const heights = [163, 102, 83, 111, 62, 109, 132, 68, 56, 124, 62, 87];
    const top = heights[id] + (l - 1) * 23;
    const bounds = thumb
      ? [-71, -top, 142, top + 43].join(" ")
      : "-90 -185 180 235";
    let art = model(id, l);
    if (night) {
      art = art
        .replaceAll("#4798b7", "#ffdc80")
        .replaceAll("#275477", "#f4a345")
        .replaceAll("#405876", "#ffc779")
        .replaceAll("#128574", "#245077")
        .replaceAll("#56bf66", "#348088")
        .replaceAll("#b3e868", "#78bba2")
        .replaceAll("#f9deb4", "#eba779")
        .replaceAll("#cc9b79", "#926184");
      for (let x of [-46, 42]) {
        art += dot(x, 9, 9, "#ffdd6766") + dot(x, 9, 4, "#fffaad");
      }
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      art = art.replace(/<animateTransform[^>]+>/g, "");
    return (cache[key] =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
          bounds +
          '">' +
          art +
          "</svg>",
      ));
  }
  function tile(empty) {
    let a =
      box(-46, -46, -26, 92, 92, 21, ["#508299", "#39748a", "#245470"]) +
      box(-46, -46, -6, 92, 92, 6, ["#567185", "#ecbd82", "#c99567"]);
    for (let n = -39; n < 45; n += 14)
      a += box(n, -45, 0, 7, 1, 1, cream) + box(-45, n, 0, 1, 7, 1, cream);
    a +=
      box(-40, -40, 0, 80, 80, 3, ["#f9efd3", "#e8c383", "#cea379"]) +
      box(-36, -36, 3, 72, 72, 1, [
        empty ? "#a8db93" : "#93d588",
        "#92bf76",
        "#76b268",
      ]);
    if (empty) {
      for (let [x, y] of [
        [-33, 0],
        [31, 3],
        [2, 27],
        [5, -30],
      ])
        a += dot(x, y - 4, 4, "#87c678", 2) + dot(x + 5, y - 5, 2, "#faf4a9");
      a +=
        dot(0, -4, 16, "#699e7066", 10) +
        stroke([-8, -4], [8, -4], 4, "white") +
        stroke([0, -10], [0, 2], 4, "white");
    }
    return a;
  }
  function sea() {
    let a = "";
    for (let i = 0; i < 150; i++) {
      let x = (i * 229) % 840,
        y = (i * 71) % 570;
      a += stroke([x, y], [x + 4 + (i % 17), y], 1 + (i % 3), "#dfffff55");
    }
    for (let [x, y] of [
      [114, 158],
      [723, 455],
      [756, 170],
      [160, 467],
    ]) {
      a +=
        '<g transform="translate(' +
        x +
        " " +
        y +
        ')"><g class="boat">' +
        dot(0, 4, 25, "#268fa888", 5) +
        poly(
          [
            [-19, -5],
            [22, -5],
            [12, 3],
            [-11, 3],
          ],
          "#fff3d0",
        ) +
        poly(
          [
            [0, -42],
            [-16, -8],
            [0, -8],
          ],
          "#fffef1",
        ) +
        poly(
          [
            [3, -32],
            [3, -8],
            [17, -8],
          ],
          "#ff7257",
        ) +
        "</g></g>";
    }
    for (let i = 0; i < 5; i++) {
      let x = 548 + i * 28,
        y = 100 + Math.sin(i * 2) * 19;
      a +=
        '<path d="M' +
        x +
        " " +
        y +
        'q8 -3 11 4q3 -8 10 -8" fill="none" stroke="#fff" stroke-width="3"/>';
    }
    return a;
  }
  function harbor(night) {
    let a = "";
    // A local train runs on a viaduct along the sea wall.
    for (let side of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        let x = 420 + side * (9 + 15 * i),
          y = 529 - i * 7.5;
        a += dot(x, y, 8 + (i % 5), night ? "#8dd4e349" : "#ddfff499", 3);
        if (i % 3 === 0)
          a +=
            stroke([x, y - 14], [x, y - 19], 3, "#253d51") +
            dot(x, y - 20, 3, night ? "#fff79e" : "#fffdf3");
        if (night && i % 3 === 0)
          for (let j = 0; j < 5; j++)
            a += dot(x + Math.sin(j) * 3, y + j * 5, 7 - j, "#ffda845c", 1.7);
      }
    }
    a += '<g transform="translate(69 353) skewY(26.565)">';
    for (let x = 8; x < 350; x += 32)
      a += '<rect x="' + x + '" y="0" width="8" height="16" fill="#486b7b"/>';
    a +=
      '<path d="M0 -3H350" stroke="#314c63" stroke-width="8"/><path d="M0 -6H350" stroke="#b7cbcb" stroke-width="3"/>';
    a += '<g class="train">';
    for (let i = 0; i < 3; i++) {
      let x = i * 37;
      a +=
        '<rect x="' +
        x +
        '" y="-21" width="35" height="14" rx="3" fill="#fff7dd"/><rect x="' +
        x +
        '" y="-12" width="35" height="3" fill="#ee523d"/>';
      for (let w = 0; w < 5; w++)
        a +=
          '<rect x="' +
          (x + 2 + w * 6.6) +
          '" y="-19" width="5" height="5" fill="' +
          (night ? "#ffb544" : "#305478") +
          '"/>';
    }
    return a + "</g></g>";
  }
  return { sprite, tile, sea, harbor };
})();
