import {Delaunay} from "../src/index.js";

// 六盏灯，下标 0..5 对应第一..第六盏
const lamps = [
  [10, 10], // 0 第一盏
  [80, 12], // 1 第二盏
  [70, 60], // 2 第三盏
  [20, 70], // 3 第四盏
  [40, 36], // 4 第五盏
  [55, 28], // 5 第六盏
];
const name = i => ["第一盏", "第二盏", "第三盏", "第四盏", "第五盏", "第六盏"][i];
const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;

const delaunay = Delaunay.from(lamps);

console.log("=== 1. 凸包（外圈）===");
const hull = [...delaunay.hull];
console.log("hull 下标:", hull.map(i => i + 1).join(" -> "), "-> 回到起点");
console.log("hull 坐标:", hull.map(i => lamps[i].join(",")).join("  ->  "));
// 鞋带公式
let twice = 0;
for (let k = 0; k < hull.length; k++) {
  const [x1, y1] = lamps[hull[k]];
  const [x2, y2] = lamps[hull[(k + 1) % hull.length]];
  twice += x1 * y2 - y1 * x2;
}
console.log("有向双倍面积:", twice, " 面积:", Math.abs(twice) / 2);

console.log("\n=== 2. Delaunay 六块三角形 ===");
const tris = [];
for (let t = 0; t < delaunay.triangles.length; t += 3) {
  const a = delaunay.triangles[t], b = delaunay.triangles[t + 1], c = delaunay.triangles[t + 2];
  tris.push([a, b, c]);
  const area = Math.abs(
    (lamps[b][0] - lamps[a][0]) * (lamps[c][1] - lamps[a][1]) -
    (lamps[c][0] - lamps[a][0]) * (lamps[b][1] - lamps[a][1])
  ) / 2;
  console.log(`三角形 ${[a, b, c].map(i => i + 1).join(",")}  (盏号)  面积=${area}`);
}
const triAreaSum = tris.reduce((s, [a, b, c]) => s + Math.abs(
  (lamps[b][0] - lamps[a][0]) * (lamps[c][1] - lamps[a][1]) -
  (lamps[c][0] - lamps[a][0]) * (lamps[b][1] - lamps[a][1])
) / 2, 0);
console.log("六块三角形面积之和:", triAreaSum);

console.log("\n=== 3. 邻接关系 ===");
for (let i = 0; i < 6; i++) {
  console.log(`${name(i)} 连着:`, [...delaunay.neighbors(i)].map(j => name(j)).join("、") || "（无）");
}

console.log("\n=== 4. 记号归属：库 find() 与暴力穷举双重核对 ===");
const markers = [
  [30, 20, 4], // 期望归第五盏
  [60, 40, 5], // 期望归第六盏
  [15, 65, 3], // 期望归第四盏
  [45, 50, 4], // 期望归第五盏
  [90, 10, 1], // 期望归第二盏
  [40, 36, 4], // 第五盏自身位置
];
for (const [x, y, expected] of markers) {
  const found = delaunay.find(x, y);
  const brute = lamps.map((p, i) => [d2([x, y], p), i]).sort((a, b) => a[0] - b[0]);
  const dists = brute.map(([d, i]) => `${name(i)}=${d}`).join("  ");
  console.log(`记号(${x},${y}): find()=${name(found)}  暴力最近=${name(brute[0][1])}  期望=${name(expected)}  ${found === expected && brute[0][1] === expected ? "✓" : "✗"}`);
  console.log("   各盏平方距离:", dists);
}

console.log("\n=== 5. 你手算的具体平方距离复核 ===");
const checks = [
  [[30, 20], 4, 356], [[30, 20], 0, 500], [[30, 20], 5, 689],
  [[60, 40], 5, 169], [[60, 40], 4, 416], [[60, 40], 2, 500],
  [[15, 65], 3, 50],  [[15, 65], 4, 1466],
  [[45, 50], 4, 221], [[45, 50], 5, 584], [[45, 50], 2, 725],
  [[90, 10], 1, 104], [[90, 10], 5, 1549],
  [[40, 36], 4, 0],   [[40, 36], 5, 289],
];
let allOk = true;
for (const [m, lamp, want] of checks) {
  const got = d2(m, lamps[lamp]);
  const ok = got === want;
  if (!ok) allOk = false;
  console.log(`(${m.join(",")}) 到${name(lamp)}: 算出 ${got}, 你给的 ${want} ${ok ? "✓" : "✗"}`);
}
console.log("全部平方距离:", allOk ? "全部吻合 ✓" : "有出入 ✗");

console.log("\n=== 6. 你列出的六块三角形是否与剖分一致（无序比较）===");
const claimed = [
  [4, 2, 5], [4, 3, 2], [2, 1, 5], [5, 0, 4], [1, 0, 5], [4, 0, 3],
].map(t => [...t].sort((a, b) => a - b).join(","));
const actual = tris.map(t => [...t].sort((a, b) => a - b).join(","));
console.log("你给的:", claimed.join(" | "));
console.log("库算出:", actual.join(" | "));
console.log("集合相等:", JSON.stringify(claimed.sort()) === JSON.stringify(actual.sort()) ? "✓" : "✗");

console.log("\n=== 7. 记号是否在外圈内部 ===");
function inside(px, py) {
  let hit = false;
  for (let k = 0, j = hull.length - 1; k < hull.length; j = k++) {
    const [xi, yi] = lamps[hull[k]], [xj, yj] = lamps[hull[j]];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
for (const [x, y] of markers) {
  console.log(`记号(${x},${y}): ${inside(x, y) ? "外圈内部" : "外圈外部"}`);
}
