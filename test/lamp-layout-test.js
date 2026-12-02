import assert from "node:assert";
import {it} from "vitest";
import {Delaunay} from "../src/index.js";

// 六盏灯，数组下标 0..5 对应第一..第六盏
const lamps = [
  [10, 10], // 0 第一盏
  [80, 12], // 1 第二盏
  [70, 60], // 2 第三盏
  [20, 70], // 3 第四盏
  [40, 36], // 4 第五盏
  [55, 28], // 5 第六盏
];
const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const sortedTris = delaunay => {
  const out = [];
  for (let i = 0; i < delaunay.triangles.length; i += 3) {
    out.push([delaunay.triangles[i], delaunay.triangles[i + 1], delaunay.triangles[i + 2]]
      .sort((a, b) => a - b).join(","));
  }
  return out.sort();
};

const delaunay = Delaunay.from(lamps);

it("外圈凸包是第二、第一、第四、第三，面积 3240", () => {
  const hull = [...delaunay.hull];
  assert.deepStrictEqual(hull.map(i => lamps[i]), [[80, 12], [10, 10], [20, 70], [70, 60]]);
  let twice = 0;
  for (let k = 0; k < hull.length; ++k) {
    const [x1, y1] = lamps[hull[k]];
    const [x2, y2] = lamps[hull[(k + 1) % hull.length]];
    twice += x1 * y2 - y1 * x2;
  }
  assert.strictEqual(Math.abs(twice) / 2, 3240);
});

it("六块三角形与给定剖分完全一致，且铺满外圈", () => {
  assert.deepStrictEqual(sortedTris(delaunay), [
    [4, 2, 5], [4, 3, 2], [2, 1, 5], [5, 0, 4], [1, 0, 5], [4, 0, 3],
  ].map(t => t.sort((a, b) => a - b).join(",")).sort());

  let area = 0;
  for (let i = 0; i < delaunay.triangles.length; i += 3) {
    const [a, b, c] = [delaunay.triangles[i], delaunay.triangles[i + 1], delaunay.triangles[i + 2]];
    area += Math.abs(
      (lamps[b][0] - lamps[a][0]) * (lamps[c][1] - lamps[a][1]) -
      (lamps[c][0] - lamps[a][0]) * (lamps[b][1] - lamps[a][1])
    ) / 2;
  }
  assert.strictEqual(area, 3240);
});

it("邻接关系：第五盏不连第二盏，第六盏不连第四盏", () => {
  const n = i => [...delaunay.neighbors(i)].sort((a, b) => a - b);
  assert.deepStrictEqual(n(4), [0, 2, 3, 5]); // 第五盏：一、三、四、六
  assert.deepStrictEqual(n(5), [0, 1, 2, 4]); // 第六盏：一、二、三、五
  assert.ok(!n(4).includes(1)); // 第五不连第二
  assert.ok(!n(5).includes(3)); // 第六不连第四
});

it("五个记号（含第五盏自身位置）的归属与平方距离", () => {
  // [记号, 最近盏下标, 该盏平方距离, 到次近盏的平方距离]
  const cases = [
    [[30, 20], 4, 356, 500],
    [[60, 40], 5, 169, 416],
    [[15, 65], 3, 50, 1466],
    [[45, 50], 4, 221, 584],
    [[90, 10], 1, 104, 1549],
    [[40, 36], 4, 0, 289], // 第五盏自身
  ];
  for (const [m, nearest, nearestD, secondD] of cases) {
    const found = delaunay.find(m[0], m[1]);
    assert.strictEqual(found, nearest);
    const ranked = lamps.map((p, i) => [d2(m, p), i]).sort((a, b) => a[0] - b[0]);
    assert.strictEqual(ranked[0][0], nearestD);
    assert.strictEqual(ranked[1][0], secondD);
  }
});

it("手算的逐条平方距离全部吻合", () => {
  const checks = [
    [[30, 20], 4, 356], [[30, 20], 0, 500], [[30, 20], 5, 689],
    [[60, 40], 5, 169], [[60, 40], 4, 416], [[60, 40], 2, 500],
    [[15, 65], 3, 50], [[15, 65], 4, 1466],
    [[45, 50], 4, 221], [[45, 50], 5, 584], [[45, 50], 2, 725],
    [[90, 10], 1, 104], [[90, 10], 5, 1549],
    [[40, 36], 4, 0], [[40, 36], 5, 289],
  ];
  for (const [m, lamp, want] of checks) {
    assert.strictEqual(d2(m, lamps[lamp]), want);
  }
});
