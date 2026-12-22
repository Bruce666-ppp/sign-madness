import * as T from "three";
import {
  ball,
  box,
  group,
  ink,
  mesh,
  panel,
  rod,
  rings,
  canvas,
  texture,
  toon,
  flat,
  batch,
  dispose,
} from "./geo";
import { Kind } from "./data";
const picture = new Image();
picture.src = new URL("alpine.jpg", document.baseURI).href;
export const preload = () => picture.decode();

function porcelain(c: CanvasRenderingContext2D) {
  const blue = "#17428a";
  c.fillStyle = blue;
  for (const y of [18, 36, 116, 183, 202, 312, 332, 867, 892, 955, 980, 1000])
    c.fillRect(0, y, 2048, 8);
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate(128 * i, 0);
    c.strokeStyle = blue;
    c.lineWidth = 5;
    for (const y of [78, 256, 925]) {
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(64, y - 85, 64, y + 85, 128, y);
      c.stroke();
      c.beginPath();
      c.ellipse(32, y + 8, 22, 6, 0.5, 0, 7);
      c.fill();
    }
    c.translate(0, i % 2 ? 710 : 480);
    c.beginPath();
    c.moveTo(-48, -138);
    c.bezierCurveTo(130, -80, -160, 80, 64, 130);
    c.stroke();
    for (let k = 0; k < 10; k++) {
      c.rotate(Math.PI / 5);
      c.beginPath();
      c.ellipse(0, 40, 13, 32, 0, 0, 7);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, 17, 0, 7);
    c.fill();
    c.restore();
  }
}
function frame(p: T.Group) {
  const gold = "#f1a448",
    light = "#ffde7c";
  for (const s of [-1, 1]) {
    for (const [r, w, z, col] of [
      [0.006, 0.012, 0.008, "#703118"],
      [0.015, 0.01, 0.015, light],
      [0.032, 0.024, 0.01, gold],
      [0.045, 0.009, 0.019, "#a24e17"],
      [0.055, 0.012, 0.024, light],
    ] as const) {
      box(p, col, 0, s * (0.2 + r), z, 0.6 + 2 * r + w, w, 0.038);
      box(p, col, s * (0.3 + r), 0, z, w, 0.4 + 2 * r, 0.038);
    }
    for (let i = -13; i <= 13; i++)
      ball(p, light, i * 0.022, s * 0.23, 0.033, 0.006);
    for (let i = -8; i <= 8; i++)
      ball(p, light, s * 0.33, i * 0.022, 0.033, 0.006);
    for (const x of [-0.33, 0, 0.33]) {
      const ornament = group(p, x, s * 0.231, 0.038);
      for (let n = 0; n < 8; n++) {
        const angle = (n * Math.PI) / 4;
        ball(
          ornament,
          gold,
          Math.sin(angle) * 0.025,
          Math.cos(angle) * 0.022,
          0,
          0.012,
          0.027,
          0.012,
          0.055,
        ).rotation.z = -angle;
      }
      ball(ornament, light, 0, 0, 0.014, 0.021, 0.021, 0.012);
    }
  }
  batch(p);
}
function shirt(p: T.Group, mat: T.Material) {
  const s = new T.Shape();
  s.moveTo(-0.073, 0.237);
  s.bezierCurveTo(-0.057, 0.16, 0.057, 0.16, 0.073, 0.237);
  for (const [x, y] of [
    [0.17, 0.205],
    [0.297, 0.056],
    [0.205, -0.013],
    [0.152, 0.043],
    [0.165, -0.245],
    [-0.165, -0.245],
    [-0.152, 0.043],
    [-0.205, -0.013],
    [-0.297, 0.056],
    [-0.17, 0.205],
  ])
    s.lineTo(x, y);
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    uv.setXY(i, 0.5 + x / 0.61, 0.5 + y / 0.5);
    position.setZ(
      i,
      position.getZ(i) +
        0.008 * Math.cos(40 * x + 3 * y) +
        0.003 * Math.sin(79 * x - 8 * y),
    );
  }
  geo.computeVertexNormals();
  mesh(p, geo, ink, 0, 0, -0.012).scale.set(1.025, 1.025, 1);
  return mesh(p, geo, mat);
}
export class Item {
  root = new T.Group();
  surface: T.Mesh;
  glow!: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  base: CanvasRenderingContext2D;
  marks: CanvasRenderingContext2D;
  result: CanvasRenderingContext2D;
  map: T.CanvasTexture;
  w: number;
  h: number;
  grip: number;
  dy: number;
  last?: T.Vector2;
  constructor(public kind: Kind) {
    const [w, h, x, y, n, m] = {
      page: [0.37, 0.53, 0.178, 0, 1050, 1485],
      shirt: [0.61, 0.5, 0.195, 0.151, 1220, 1000],
      art: [0.76, 0.56, 0.332, 0, 1536, 1024],
      vase: [0.36, 0.53, 0.16, -0.04, 2048, 1024],
    }[kind];
    this.w = w;
    this.h = h;
    this.grip = x;
    this.dy = y;
    this.base = canvas(n, m);
    this.marks = canvas(n, m);
    this.result = canvas(n, m);
    this.map = texture(this.result);
    this.map.generateMipmaps = false;
    this.map.minFilter = T.LinearFilter;
    const paper = flat("#fff", this.map);
    const p = this.root;
    switch (kind) {
      case "page":
        box(p, "#794339", 0, 0, -0.018, 0.37, 0.53, 0.026, 0.024);
        this.surface = panel(p, paper, 0, -0.005, 0, 0.336, 0.4752);
        box(p, "#64728d", 0, 0.235, 0.008, 0.144, 0.036, 0.014, 0.04);
        box(p, "#dfe6f7", 0, 0.228, 0.018, 0.135, 0.014, 0.008);
        for (const s of [-1, 1]) ball(p, ink, s * 0.052, 0.243, 0.018, 0.004);
        break;
      case "art":
        frame(group(p));
        this.surface = panel(p, paper, 0, 0, 0.004, 0.6, 0.4);
        break;
      case "shirt":
        this.surface = shirt(
          p,
          new T.MeshLambertMaterial({ map: this.map, emissive: 0x222231 }),
        );
        break;
      case "vase":
        this.surface = mesh(
          p,
          rings(
            [
              [-0.265, 0.105],
              [-0.25, 0.114],
              [-0.239, 0.111],
              [-0.22, 0.12],
              [-0.18, 0.143],
              [-0.116, 0.166],
              [-0.05, 0.174],
              [0.012, 0.169],
              [0.057, 0.15],
              [0.1, 0.114],
              [0.134, 0.082],
              [0.157, 0.074],
              [0.217, 0.077],
              [0.249, 0.099],
              [0.265, 0.098],
            ],
            72,
          ),
          new T.MeshPhongMaterial({
            map: this.map,
            shininess: 28,
            specular: 0x525775,
          }),
          0,
          0,
          0,
          0.014,
        );
        mesh(
          p,
          new T.CylinderGeometry(0.098, 0.093, 0.006, 48),
          "#132e67",
          0,
          0.262,
          0,
        );
        break;
    }
    const glow = flat("#ffcf37");
    glow.transparent = true;
    glow.depthWrite = false;
    this.glow = new T.Mesh(
      kind === "page" || kind === "art"
        ? new T.PlaneGeometry(this.w, this.h)
        : this.surface.geometry,
      glow,
    );
    this.glow.scale.setScalar(kind === "vase" ? 1.11 : 1.07);
    this.glow.position.z = kind === "vase" ? -0.065 : -0.052;
    this.root.add(this.glow);
  }
  label(str: string) {
    const c = this.base,
      { width: w, height: h } = c.canvas;
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    switch (this.kind) {
      case "page":
        c.fillStyle = "#222239";
        c.font = "bold 44px sans-serif";
        c.textAlign = "center";
        c.fillText(str, w / 2, 118, w * 0.88);
        break;
      case "art":
        c.drawImage(picture, 0, 0, w, h);
        break;
      case "vase":
        porcelain(c);
        break;
      case "shirt":
        c.strokeStyle = "#b4b5c2";
        c.lineWidth = 5;
        c.beginPath();
        c.ellipse(w / 2, 24, 170, 122, 0, 0, Math.PI);
        c.stroke();
        c.setLineDash([8, 6]);
        c.beginPath();
        c.moveTo(240, 965);
        c.lineTo(980, 965);
        c.moveTo(30, 355);
        c.lineTo(230, 504);
        c.moveTo(1190, 355);
        c.lineTo(990, 504);
        c.stroke();
    }
    this.combine();
  }
  combine() {
    this.result.drawImage(this.base.canvas, 0, 0);
    this.result.drawImage(this.marks.canvas, 0, 0);
    this.map.needsUpdate = true;
  }
  clear() {
    this.marks.clearRect(0, 0, 4096, 4096);
    this.last = undefined;
    this.combine();
  }
  stroke(ray: T.Raycaster, color: string, size: number) {
    const uv = ray.intersectObject(this.surface, false)[0]?.uv;
    if (!uv) {
      this.last = undefined;
      return;
    }
    const c = this.marks;
    const b = new T.Vector2(
        uv.x * c.canvas.width,
        (1 - uv.y) * c.canvas.height,
      ),
      a = this.last || b;
    c.strokeStyle = c.fillStyle = color;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = (size * c.canvas.height) / 600;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    if (!this.last) {
      c.beginPath();
      c.arc(b.x, b.y, c.lineWidth / 2, 0, 7);
      c.fill();
    }
    this.last = b;
    this.dirty = true;
  }
  dirty = false;
  flush() {
    if (this.dirty) {
      this.combine();
      this.dirty = false;
    }
  }
  destroy() {
    dispose(this.root);
    for (const c of [this.base, this.result, this.marks])
      c.canvas.width = c.canvas.height = 1;
  }
}
