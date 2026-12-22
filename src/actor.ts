import * as T from "three";
import {
  V,
  ink,
  ball,
  box,
  group,
  mesh,
  rod,
  rings,
  canvas,
  texture,
  toon,
  flat,
  batch,
  dispose,
} from "./geo";
import { pick, Act } from "./data";
const shades = [
  "#ffd1ab",
  "#f6a576",
  "#bd7154",
  "#945139",
  "#683928",
  "#f4bc94",
];
const hairColors = [
  "#29203b",
  "#181527",
  "#743428",
  "#de8e32",
  "#914995",
  "#304386",
  "#f05a65",
];
const clothes = [
  "#e23767",
  "#3141a0",
  "#f38e24",
  "#237777",
  "#413165",
  "#772da1",
  "#f7eee3",
  "#28213d",
];
const sides = [-1, 1];
export function appearance(guard = false) {
  return {
    guard,
    skin: pick(shades),
    hair: guard ? "#231c27" : pick(hairColors),
    style: guard ? 0 : pick([0, 1, 2, 3, 4]),
    width: guard ? 1.21 : 0.88 + Math.random() * 0.27,
    jaw: guard ? 1.23 : 0.82 + Math.random() * 0.33,
    eyes: 0.83 + Math.random() * 0.28,
    coat: guard ? "#252337" : pick(clothes),
    jacket: guard || Math.random() < 0.6,
    glasses: guard || Math.random() < 0.26,
    earring: !guard && Math.random() < 0.38,
    cap: !guard && Math.random() < 0.16,
  };
}
type Look = ReturnType<typeof appearance>;
type Mood = "happy" | "star" | "blink" | "guard" | Act;
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      b = r * (i % 2 ? 0.5 : 1);
    c.lineTo(x + Math.sin(a) * b, y - Math.cos(a) * b);
  }
  c.closePath();
  c.fillStyle = "#ffdf29";
  c.fill();
  c.stroke();
}
function face(c: CanvasRenderingContext2D, o: Look, m: Mood) {
  c.fillStyle = o.skin;
  c.fillRect(0, 0, 1536, 680);
  c.save();
  c.translate(768, 325);
  c.strokeStyle = ink;
  c.lineWidth = 9;
  c.lineJoin = c.lineCap = "round";
  for (const s of sides) {
    c.save();
    c.scale(s, 1);
    c.translate(99 * o.eyes, 0);
    if (!o.guard) {
      const grad = c.createRadialGradient(38, 73, 3, 38, 73, 61);
      grad.addColorStop(0, "#ff355899");
      grad.addColorStop(1, "#fa305000");
      c.fillStyle = grad;
      c.fillRect(-30, 10, 140, 130);
      c.fillStyle = "#dd4958";
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.ellipse(20 + i * 17, 73, 3, 14, 0.4, 0, 7);
        c.fill();
      }
    }
    c.beginPath();
    c.moveTo(-55, -84);
    c.quadraticCurveTo(0, m === "cry" ? -63 : -135, 66, -85);
    c.quadraticCurveTo(-3, -105, -56, -66);
    c.closePath();
    c.fillStyle = ink;
    c.fill();
    c.stroke();
    if (m === "star" || m === "jump" || m === "carry") star(c, 0, 0, 62);
    else if (m === "faint") {
      c.beginPath();
      for (let i = 0; i < 15; i += 0.12)
        c.lineTo(3.8 * i * Math.cos(i), 3.8 * i * Math.sin(i));
      c.stroke();
    } else if (["blink", "kneel", "cry"].includes(m)) {
      c.beginPath();
      c.moveTo(-43, 12);
      c.quadraticCurveTo(0, -39, 50, 11);
      c.lineWidth = 16;
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(-46, 11);
      c.bezierCurveTo(-39, -57, 32, -65, 52, -15);
      c.quadraticCurveTo(39, 42, -46, 11);
      c.fillStyle = "white";
      c.fill();
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      c.ellipse(-6, -7, 25, 32, 0, 0, 7);
      c.fill();
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(-14, -20, 9, 0, 7);
      c.fill();
    }
    c.restore();
  }
  c.translate(0, 150);
  if (m === "guard") {
    c.beginPath();
    c.moveTo(-45, 0);
    c.lineTo(45, 0);
    c.stroke();
    c.restore();
    return;
  }
  if (m === "happy" || m === "blink") c.scale(0.83, 0.54);
  if (m === "cry") c.scale(1.18, 1.06);
  c.beginPath();
  c.moveTo(-99, -52);
  c.quadraticCurveTo(0, -32, 99, -52);
  c.bezierCurveTo(95, 116, -95, 116, -99, -52);
  c.fillStyle = "#48182b";
  c.fill();
  c.stroke();
  c.clip();
  c.beginPath();
  c.ellipse(0, 77, 78, 50, 0, 0, 7);
  c.fillStyle = "#ff6971";
  c.fill();
  c.fillStyle = "#fff9e6";
  c.beginPath();
  c.ellipse(0, -52, 88, 39, 0, 0, 7);
  c.fill();
  c.restore();
}
// A tapered lock follows a spline, with variable section along its length.
function lock(p: T.Group, color: string, points: number[][], width: number) {
  const path = new T.CatmullRomCurve3(points.map((a) => new V(...a)));
  const geo = new T.TubeGeometry(path, 14, 1, 9, false),
    pos = geo.attributes.position;
  for (let i = 0; i <= 14; i++) {
    const t = i / 14,
      center = path.getPointAt(t);
    for (let j = 0; j <= 9; j++) {
      const k = i * 10 + j,
        v = new V().fromBufferAttribute(pos, k).sub(center);
      v.multiplyScalar(
        width * Math.pow(Math.sin(0.25 + t * (Math.PI - 0.25)), 0.68),
      ).add(center);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  mesh(p, geo, color, 0, 0, 0, 0.02);
}
function headParts(p: T.Group, o: Look) {
  const { hair, style, skin } = o;
  ball(p, hair, 0, 0.055, -0.058, 0.205, 0.206, 0.174, 0.035);
  if (style === 2 || style === 4) {
    ball(p, hair, 0, -0.077, -0.129, 0.234, 0.306, 0.135, 0.03);
    for (const s of sides)
      lock(
        p,
        hair,
        [
          [s * 0.14, 0.15, 0],
          [s * 0.2, -0.034, 0.04],
          [s * 0.19, -0.24, 0.09],
          [s * 0.28, -0.355, 0.105],
        ],
        0.066,
      );
  }
  for (const s of sides) {
    ball(p, skin, s * 0.188, -0.03, 0, 0.043, 0.057, 0.035, 0.09);
    ball(p, "#ba6153", s * 0.204, -0.032, 0.023, 0.019, 0.032, 0.012);
    if (o.earring)
      mesh(
        p,
        new T.TorusGeometry(0.027, 0.006, 6, 16),
        "#ffcf4e",
        s * 0.205,
        -0.097,
        0.025,
      );
    if (o.glasses) {
      const x = s * 0.078;
      if (o.guard) {
        box(p, ink, x, 0, 0.183, 0.152, 0.085, 0.029);
        rod(
          p,
          "#968da6",
          [
            [x - 0.047, 0.003, 0.2],
            [x - 0.022, 0.025, 0.2],
          ],
          0.005,
        );
      } else
        mesh(p, new T.TorusGeometry(0.069, 0.007, 8, 32), ink, x, 0, 0.183);
      rod(
        p,
        ink,
        [
          [s * 0.144, 0, 0.18],
          [s * 0.2, 0, 0.012],
        ],
        0.007,
      );
    }
    if (style === 3) {
      for (let k = 0; k < 8; k++)
        ball(
          p,
          hair,
          s * (0.06 + 0.131 * Math.sin(k * 0.52)),
          0.163 + 0.072 * Math.cos(k * 0.52),
          0.094 - 0.023 * k,
          0.071,
          0.076,
          0.071,
          0.035,
        );
    } else if (!o.guard) {
      const part = style === 1 ? -0.08 : 0.045;
      lock(
        p,
        hair,
        [
          [part, 0.194, 0.071],
          [s * 0.105, 0.177, 0.143],
          [s * 0.18, 0.095, 0.098],
          [s * 0.226, 0.073, 0.04],
        ],
        0.061,
      );
      lock(
        p,
        hair,
        [
          [part, 0.202, 0.078],
          [s * 0.1, 0.236, 0.08],
          [s * 0.204, 0.143, 0.006],
          [s * 0.221, -0.03, -0.045],
        ],
        0.052,
      );
      lock(
        p,
        hair,
        [
          [s * 0.162, 0.102, 0.07],
          [s * 0.18, 0.056, 0.06],
          [s * 0.179, -0.025, 0.074],
        ],
        0.034,
      );
    }
  }
  if (o.glasses)
    rod(
      p,
      ink,
      [
        [-0.026, 0, 0.188],
        [0, 0.009, 0.195],
        [0.026, 0, 0.188],
      ],
      0.007,
    );
  if (o.guard || style === 1 || style === 4) {
    lock(
      p,
      hair,
      [
        [-0.157, 0.14, 0.054],
        [-0.058, 0.213, 0.144],
        [0.093, 0.209, 0.116],
        [0.206, 0.118, 0.014],
      ],
      0.07,
    );
    if (!o.guard)
      lock(
        p,
        hair,
        [
          [-0.093, 0.211, 0.096],
          [0.028, 0.173, 0.153],
          [0.066, 0.06, 0.174],
        ],
        0.041,
      );
  }
  if (o.cap) {
    ball(p, o.coat, 0, 0.179, 0, 0.236, 0.136, 0.225, 0.024);
    ball(p, o.coat, 0, 0.145, 0.178, 0.225, 0.023, 0.165, 0.03);
    ball(p, "#fff3ce", 0, 0.208, 0.217, 0.041, 0.041, 0.012);
  }
  ball(p, skin, 0, -0.033, 0.161, 0.027, 0.026, 0.021);
  ball(p, "#ac5945", 0, -0.047, 0.175, 0.014, 0.005, 0.006);
  batch(p);
}
function segment(p: T.Group, c: string, r: number) {
  const part = group(p);
  const model = mesh(
    part,
    rings(
      [
        [-0.035, 0.01],
        [0, 0.78],
        [0.09, 0.99],
        [0.39, 1],
        [0.87, 0.81],
        [0.98, 0.76],
        [1.04, 0.42],
        [1.055, 0.01],
      ],
      12,
    ),
    c,
    0,
    0,
    0,
    0.04,
  );
  model.scale.set(r, 1, r);
  return part;
}
const up = new V(0, 1, 0);
function link(part: T.Group, a: T.Vector3, b: T.Vector3) {
  part.position.copy(a);
  const d = b.clone().sub(a);
  part.scale.y = d.length();
  part.quaternion.setFromUnitVectors(up, d.normalize());
}
function limb(p: T.Group, s: number, o: Look) {
  const arm = segment(p, o.coat, 0.091),
    fore = segment(p, o.jacket ? o.coat : o.skin, 0.077);
  const hand = group(p);
  ball(hand, o.skin, 0, 0, -0.025, 0.057, 0.077, 0.048, 0.05);
  for (let j = 0; j < 4; j++) {
    const f = ball(
      hand,
      o.skin,
      -s * (0.019 - j * 0.002),
      0.042 - 0.029 * j,
      0.037,
      0.05 - 0.003 * j,
      0.019,
      0.024,
      0.06,
    );
    f.rotation.z = s * (0.15 - j * 0.08);
  }
  ball(hand, o.skin, -s * 0.028, 0.055, -0.032, 0.05, 0.027, 0.021, 0.04);
  batch(hand);
  const leg = segment(p, "#24223c", 0.102),
    shin = segment(p, "#27253e", 0.092);
  const foot = ball(
    p,
    o.guard ? ink : "#f3e7e0",
    0,
    0,
    0,
    0.091,
    0.064,
    0.16,
    0.05,
  );
  const tear = group(p);
  rod(
    tear,
    flat("#75e6ff"),
    [
      [s * 0.08, -0.02, 0.163],
      [s * 0.115, -0.07, 0.167],
      [s * 0.18, -0.14, 0.19],
      [s * 0.267, -0.34, 0.22],
    ],
    0.028,
    0.09,
  );
  rod(
    tear,
    flat("#fff"),
    [
      [s * 0.08, -0.02, 0.193],
      [s * 0.145, -0.105, 0.209],
      [s * 0.246, -0.29, 0.24],
    ],
    0.006,
  );
  return { s, arm, fore, hand, leg, shin, foot, tear };
}
export class Actor {
  root = new T.Group();
  body = group(this.root, 0, 0.91);
  head = group(this.body, 0, 0.818);
  face: CanvasRenderingContext2D;
  skin: T.CanvasTexture;
  mood?: Mood;
  limbs: ReturnType<typeof limb>[];
  constructor(
    public look = appearance(),
    background = false,
  ) {
    this.face = background ? canvas(576, 255) : canvas(1536, 680);
    if (background) this.face.scale(0.375, 0.375);
    this.skin = texture(this.face);
    const o = look;
    const trunk = group(this.body);
    trunk.scale.x = o.width;
    mesh(
      trunk,
      rings([
        [-0.12, 0.01],
        [-0.079, 0.204, 0.154],
        [0, 0.217, 0.166],
        [0.17, 0.196, 0.154],
        [0.36, 0.257, 0.174],
        [0.493, 0.292, 0.146],
        [0.559, 0.235, 0.121],
        [0.617, 0.076, 0.084],
        [0.62, 0.001],
      ]),
      o.coat,
      0,
      0,
      0,
      0.025,
    );
    ball(trunk, o.skin, 0, 0.625, 0, 0.093, 0.142, 0.088, 0.03);
    if (o.jacket) {
      mesh(
        trunk,
        rings([
          [-0.056, 0.092, 0.04, 0.135],
          [0.34, 0.102, 0.042, 0.145],
          [0.52, 0.091, 0.045, 0.105],
          [0.593, 0.07, 0.018, 0.069],
        ]),
        "#fff2d9",
      );
      for (const s of sides) {
        rod(
          trunk,
          o.guard ? "#48415d" : "#ffce62",
          [
            [s * 0.086, 0.56, 0.141],
            [s * 0.123, 0.4, 0.164],
            [s * 0.11, 0.2, 0.142],
            [s * 0.11, -0.058, 0.153],
          ],
          0.012,
        );
        for (const y of [0.1, 0.19, 0.28, 0.37])
          ball(trunk, "#ffe5a1", s * 0.133, y, 0.147, 0.009);
      }
      if (o.guard)
        mesh(
          trunk,
          rings([
            [0.164, 0],
            [0.21, 0.054, 0.015],
            [0.49, 0.023, 0.02],
            [0.52, 0.043, 0.012],
            [0.555, 0.029, 0.025],
          ]),
          ink,
          0,
          0,
          0.184,
        );
    } else {
      mesh(
        trunk,
        new T.TorusGeometry(0.108, 0.019, 8, 24),
        ink,
        0,
        0.57,
        0,
      ).rotation.x = 1.19;
      ball(trunk, "#ffca4e", 0.144, 0.428, 0.135, 0.05, 0.05, 0.02);
    }
    batch(trunk);
    const jaw = o.jaw;
    mesh(
      this.head,
      rings(
        [
          [-0.208, 0.005, 0.01, 0.072],
          [-0.199, 0.061, 0.062, 0.061],
          [-0.166, 0.112 * jaw, 0.112, 0.04],
          [-0.113, 0.157 * jaw, 0.14, 0.021],
          [-0.05, 0.184, 0.167],
          [0.044, 0.191, 0.17],
          [0.113, 0.177, 0.157],
          [0.182, 0.135, 0.117],
          [0.225, 0.006, 0.006],
        ],
        48,
      ),
      toon("#fff", this.skin),
      0,
      0,
      0,
      0.022,
    );
    headParts(group(this.head), o);
    this.limbs = sides.map((s) => limb(this.body, s, o));
    for (const l of this.limbs) this.head.add(l.tear);
    this.emote(o.guard ? "guard" : "happy");
  }
  emote(m: Mood) {
    if (m === this.mood) return;
    this.mood = m;
    face(this.face, this.look, m);
    this.skin.needsUpdate = true;
  }
  pose(time: number, walk = 0, kneel = 0, targets?: T.Vector3[], kick = 0) {
    const step = Math.sin(time * 10) * walk;
    this.body.position.y =
      0.91 + 0.033 * Math.abs(step) - 0.42 * kneel + 0.009 * Math.sin(time * 3);
    this.head.rotation.y = 0.092 * Math.sin(time * 2);
    this.head.rotation.x = 0.04 * Math.sin(time * 3);
    this.limbs.forEach(({ s, arm, fore, hand, leg, shin, foot, tear }, i) => {
      const shoulder = new V(s * 0.246 * this.look.width, 0.465, 0);
      const goal =
        targets?.[i] || new V(s * 0.293, -0.129, s * step * 0.23 + 0.046);
      const elbow = shoulder.clone().lerp(goal, 0.49);
      elbow.x += s * 0.09;
      elbow.y -= targets?.length ? 0.135 : 0.01;
      elbow.z -= 0.08;
      link(arm, shoulder, elbow);
      link(fore, elbow, goal);
      hand.position.copy(goal);
      const swing = step * s;
      const knee = new V(
        s * 0.106,
        -0.42 + 0.106 * Math.max(swing, 0) + kick * (0.14 + 0.13 * s),
        0.068 + 0.16 * swing + 0.34 * kneel + 0.24 * kick,
      );
      const ankle = new V(
        s * 0.119,
        -this.body.position.y +
          0.068 +
          Math.max(0, swing) * 0.138 +
          kick * (0.23 + s * 0.18 * Math.sin(time * 16)),
        0.29 * swing - 0.14 * kneel + kick * 0.44,
      );
      link(leg, new V(s * 0.106, -0.028, 0), knee);
      link(shin, knee, ankle);
      foot.position.copy(ankle);
      foot.position.z += 0.054;
      tear.visible = this.mood === "cry";
      tear.scale.y = 1 + 0.11 * Math.sin(time * 32 + s);
    });
  }
  destroy() {
    dispose(this.root);
    this.face.canvas.width = 1;
  }
}
