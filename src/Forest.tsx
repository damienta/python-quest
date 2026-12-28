import { useEffect, useRef } from "react";

// A small fixed pixel grid keeps the mountain silhouettes crisp at every scale.
function draw(c: CanvasRenderingContext2D) {
  let seed = 71;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string | CanvasGradient,
  ) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  const sky = c.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, "#0c2626");
  sky.addColorStop(0.57, "#498f7e");
  sky.addColorStop(1, "#f9e8a6");
  box(0, 0, 260, 120, sky);
  const glow = c.createRadialGradient(154, 43, 13, 154, 43, 64);
  glow.addColorStop(0, "#fff5b9a0");
  glow.addColorStop(1, "#fff4ac00");
  box(0, 0, 260, 110, glow);
  for (let i = 0; i < 95; i++) {
    const x = rand() * 260,
      y = rand() * 43;
    box(x, y, 1, 1, "#e5ffdc99");
    if (i % 15 === 0) {
      box(x - 1, y, 3, 1, "#fff3b8");
      box(x, y - 1, 1, 3, "#fff3b8");
    }
  }
  for (let i = -16; i <= 16; i++) {
    const w = Math.round(Math.sqrt(16.3 ** 2 - i * i));
    box(154 - w, 43 + i, 2 * w, 1, "#fff7c5");
  }
  for (let i = 0; i < 27; i++) {
    let x = rand() * 260,
      y = 25 + rand() * 36,
      w = rand() * 27;
    box(x, y, w, 1, "#ffefaf66");
    box(x + 5, y - 1, w * 0.4, 1, "#ffefaf44");
  }
  function tree(x: number, y: number, h: number, color: string) {
    box(x, y - h, 1, h, color);
    for (let j = 2; j < h - 1; j++) {
      const w = Math.floor(j * 0.19 * (0.74 + (j % 5) * 0.09) + rand() * 0.8);
      box(x - w, y - h + j, 2 * w + 1, 1, color);
    }
  }
  function ridge(
    points: number[][],
    color: string,
    jitter: number,
    trees = 0,
    edge = "",
  ) {
    let offset = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [end, h] = points[i];
      for (let x = a; x < end; x++) {
        offset = offset * 0.68 + (rand() - 0.5) * jitter;
        const y = Math.round(b + ((x - a) * (h - b)) / (end - a) + offset);
        box(x, y, 1, 120 - y, color);
        if (edge) {
          box(x, y, 1, 1 + rand() * 2, edge);
          box(x, y + 3, 1, rand() * 10, "#5ec89940");
        }
        if (trees && rand() > 0.62)
          tree(x, y + 1, Math.floor(3 + rand() * trees), color);
      }
    }
  }
  ridge(
    [
      [0, 44],
      [56, 62],
      [87, 42],
      [107, 58],
      [121, 48],
      [147, 68],
      [182, 43],
      [188, 48],
      [193, 42],
      [216, 54],
      [241, 38],
      [260, 54],
    ],
    "#6fb79b",
    4,
  );
  ridge(
    [
      [0, 48],
      [58, 35],
      [85, 60],
      [106, 45],
      [124, 63],
      [129, 61],
      [151, 77],
      [173, 57],
      [179, 60],
      [191, 49],
      [210, 62],
      [246, 40],
      [260, 53],
    ],
    "#388c77",
    3,
  );
  ridge(
    [
      [0, 45],
      [66, 42],
      [112, 71],
      [125, 71],
      [148, 84],
      [181, 68],
      [201, 65],
      [260, 45],
    ],
    "#236253",
    2.5,
    4,
  );
  box(0, 84, 260, 36, "#63b595");
  for (let i = 0; i < 90; i++)
    box(
      110 + rand() * 75,
      85 + rand() * 24,
      rand() * 11,
      1,
      i % 3 ? "#c6e8aeaa" : "#438f80",
    );
  ridge(
    [
      [0, 43],
      [70, 54],
      [105, 71],
      [121, 83],
      [136, 88],
      [163, 110],
      [170, 120],
    ],
    "#143b34",
    2,
    10,
  );
  ridge(
    [
      [122, 120],
      [158, 99],
      [181, 90],
      [192, 88],
      [193, 77],
      [203, 72],
      [215, 71],
      [234, 74],
      [260, 61],
    ],
    "#0b2724",
    1.6,
    0,
    "#75cc96",
  );
  for (const [x, y, h] of [
    [75, 91, 58],
    [94, 94, 46],
    [101, 98, 52],
    [110, 100, 32],
    [118, 102, 40],
    [135, 105, 22],
    [249, 80, 43],
    [258, 79, 54],
    [235, 81, 24],
    [227, 79, 17],
  ])
    tree(x, y, h, "#0a2824");
  ridge(
    [
      [0, 78],
      [92, 88],
      [135, 111],
      [166, 101],
      [202, 89],
      [227, 81],
      [260, 68],
    ],
    "#0a231f",
    2,
    5,
  );
  const bends = [
    [215, 72, 1],
    [224, 76, 1],
    [202, 81, 2],
    [210, 84, 2],
    [185, 90, 3],
    [195, 93, 3],
    [172, 99, 4],
    [185, 102, 5],
    [154, 111, 9],
    [135, 120, 13],
  ];
  for (let i = 1; i < bends.length; i++) {
    const [a, b, w] = bends[i - 1],
      [x, y, width] = bends[i];
    for (let row = b; row < y; row++) {
      const t = (row - b) / (y - b),
        mid = a + t * (x - a),
        r = w + t * (width - w);
      box(mid - r, row, r * 2 + 4, 2, "#62bd8e");
      box(mid - r, row, r * 1.25 + 2, 1, "#cdf7a8");
    }
  }
  for (const [x, y, h] of [
    [105, 120, 45],
    [125, 121, 33],
    [154, 109, 15],
    [167, 109, 13],
    [188, 95, 12],
    [245, 123, 61],
    [224, 124, 45],
    [202, 121, 25],
    [214, 120, 34],
  ])
    tree(x, y, h, "#061c19");
  box(211, 34, 1, 38, "#122326");
  box(210, 33, 3, 2, "#fff1ae");
  for (let i = 0; i < 21; i++) {
    const top = Math.round(36 + Math.sin(i * 0.18) * 2);
    box(
      212 + i,
      top,
      1,
      i > 14 ? 12 - Math.min(i - 14, 20 - i) * 2 : 12,
      "#ff865a",
    );
    box(212 + i, top, 1, 1, "#ffd18c");
  }
  box(218, 41, 1, 6, "#fff1bd");
  box(216, 43, 5, 2, "#fff1bd");
  for (let i = 0; i < 35; i++)
    box(rand() * 260, 89 + rand() * 30, 1, 1, "#cdff9755");
}
export default function Forest() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) draw(ctx);
  }, []);
  return <canvas ref={ref} aria-hidden width={260} height={120} />;
}
