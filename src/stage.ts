import * as T from "three";
import { Actor, appearance } from "./actor";
import {
  backgroundModel,
  ball,
  box,
  panel,
  flat,
  ink,
  mesh,
  group,
  rod,
  batch,
  canvas,
  texture,
} from "./geo";
function banner() {
  const c = canvas(1024, 640);
  const g = c.createLinearGradient(0, 0, 1024, 640);
  g.addColorStop(0, "#201345");
  g.addColorStop(1, "#ae277d");
  c.fillStyle = g;
  c.fillRect(0, 0, 1024, 640);
  c.translate(512, 320);
  for (let i = 0; i < 42; i++) {
    c.rotate(Math.PI / 21);
    c.beginPath();
    c.moveTo(120, 0);
    c.lineTo(740, -48);
    c.lineTo(740, 6);
    c.fillStyle = i % 2 ? "#782fc3" : "#eb377f";
    c.fill();
  }
  c.rotate(-0.13);
  c.textAlign = "center";
  c.lineJoin = "round";
  c.font = "240px Bangers, Impact, sans-serif";
  ["SIGN", "MADNESS"].forEach((str, i) => {
    c.lineWidth = 42;
    c.strokeStyle = ink;
    c.strokeText(str, 0, i * 194);
    c.fillStyle = i ? "#ffca47" : "white";
    c.fillText(str, 0, i * 194);
  });
  return texture(c);
}
function desk(scene: T.Scene, name: string) {
  const g = group(scene, 0, 0.918, 0.54),
    fixed = group(g);
  box(fixed, "#57416b", 0, -0.155, 0.4, 4, 0.31, 1);
  box(fixed, "#efad6b", 0, -0.02, -0.099, 4, 0.024, 0.02);
  const plaque = group(g, -0.42, 0.068, 0.118);
  plaque.rotation.x = -0.31;
  box(plaque, "#ffcc79", 0, 0, -0.013, 0.428, 0.146, 0.024, 0.035);
  const c = canvas(1024, 320);
  c.fillStyle = "#ffecd0";
  c.fillRect(0, 0, 1024, 320);
  c.fillStyle = ink;
  c.font = "900 138px sans-serif";
  c.textAlign = "center";
  c.fillText(name + " ★", 512, 212, 920);
  panel(plaque, flat("#fff", texture(c)), 0, 0, 0.001, 0.41, 0.13);
  mesh(
    fixed,
    new T.CylinderGeometry(0.069, 0.057, 0.161, 24),
    ink,
    -0.747,
    0.08,
    0.15,
  );
  for (let i = 0; i < 5; i++)
    box(
      fixed,
      i % 2 ? "#f14379" : "#ffe6ba",
      -0.746 + i * 0.018,
      0.191,
      0.143,
      0.019,
      0.21,
      0.019,
    ).rotation.z = 0.52 - i * 0.23;
  for (let i = 0; i < 3; i++) {
    const b = group(fixed, 0.62, 0.024 + i * 0.052, 0.079);
    b.rotation.y = i * 0.23 - 0.13;
    box(b, "#ffe5bb", 0, 0, 0, 0.37, 0.044, 0.21);
    for (const s of [-1, 1])
      box(
        b,
        ["#2f2550", "#d13974", "#f19b34"][i],
        0,
        s * 0.023,
        0,
        0.384,
        0.008,
        0.22,
      );
  }
  batch(fixed);
  return { g, plaque };
}
export function stage(scene: T.Scene, name: string) {
  scene.background = new T.Color("#130f2b");
  scene.fog = new T.FogExp2("#382458", 0.148);
  scene.add(new T.HemisphereLight(0xffefef, 0xe2bcee, 1.48));
  const sun = new T.DirectionalLight(0xffeddb, 2.07);
  sun.position.set(2, 5, 4);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xff82d9, 4);
  rim.position.set(-2, 3, -3);
  scene.add(rim);
  const hall = group(scene);
  const violet = new T.DirectionalLight(0x857bff, 1.3);
  violet.position.set(4, 0, -2);
  scene.add(violet);
  box(hall, "#292242", 0, -0.06, -1, 22, 0.12, 18);
  box(hall, "#18132f", 0, 2, -5.64, 20, 6, 0.15);
  const print = banner();
  for (let i = -2; i <= 2; i++) {
    const x = i * 2.94;
    box(hall, "#c373e2", x, 1.99, -5.4, 2.87, 1.86, 0.05);
    panel(hall, flat("#fff", print), x, 2, -5.35, 2.76, 1.74);
  }
  for (let i = -12; i <= 12; i++) {
    const x = i * 0.45;
    rod(
      hall,
      "#91609e",
      [
        [x, 2.66, -2.67],
        [x + 0.225, 2.92, -2.67],
        [x + 0.45, 2.66, -2.67],
      ],
      0.019,
    );
  }
  for (const y of [2.66, 2.92])
    box(hall, "#936d9e", 0, y, -2.67, 14, 0.042, 0.042);
  const glow = canvas(128, 128),
    gradient = glow.createRadialGradient(64, 64, 1, 64, 64, 63);
  gradient.addColorStop(0, "#fff7ce");
  gradient.addColorStop(0.26, "#ff773a80");
  gradient.addColorStop(1, "#ff318900");
  glow.fillStyle = gradient;
  glow.fillRect(0, 0, 128, 128);
  const halo = texture(glow);
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.14;
    box(hall, ink, x, 2.581, -2.58, 0.284, 0.211, 0.248);
    ball(
      hall,
      flat(i % 2 ? "#fff8ca" : "#ff76bb"),
      x,
      2.47,
      -2.46,
      0.12,
      0.065,
      0.097,
    );
    const mat = flat("#fff", halo);
    mat.transparent = true;
    mat.depthWrite = false;
    mat.blending = T.AdditiveBlending;
    panel(hall, mat, x, 2.45, -2.35, 1, 1);
  }
  for (const s of [-1, 1]) {
    for (const z of [-1.43, -2.95]) {
      box(hall, "#f02055", s * 2.42, 1.078, z, 3.65, 0.076, 0.043);
      for (let i = 0; i < 4; i++) {
        const x = s * (0.62 + i * 1.18);
        mesh(
          hall,
          new T.CylinderGeometry(0.033, 0.04, 1.14, 12),
          "#9995ab",
          x,
          0.57,
          z,
        );
        ball(hall, "#ffd481", x, 1.16, z, 0.065);
        ball(hall, "#91899c", x, 0.015, z, 0.18, 0.032, 0.18);
      }
    }
  }
  batch(hall);
  const crowd: Actor[] = [];
  const columns = innerWidth < 760 ? 3 : 4;
  for (let j = 0; j < 2; j++)
    for (let i = -columns; i <= columns; i++) {
      if (!i && !j) continue;
      const a = backgroundModel(() => new Actor(appearance(), true));
      a.root.position.set(
        i * 0.718 + (j ? 0.25 : 0),
        0,
        -2.07 - j * 1.5 - Math.random() * 0.3,
      );
      a.root.scale.setScalar(0.87 + Math.random() * 0.12);
      a.root.rotation.y = -i * 0.12;
      a.pose(0);
      scene.add(a.root);
      for (const l of a.limbs) l.tear.removeFromParent();

      a.emote(i % 3 ? "star" : "blink");
      batch(a.root);
      a.root.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.material.color.multiplyScalar(0.52);
          if (m.material.vertexColors) {
            const attr = m.geometry.getAttribute("color");
            for (let k = 0; k < attr.count; k++)
              attr.setXYZ(
                k,
                attr.getX(k) * 0.62,
                attr.getY(k) * 0.64,
                attr.getZ(k) * 0.83,
              );
          }
        }
      });
      crowd.push(a);
    }
  const deskSet = desk(scene, name);
  const shadowC = canvas(128, 128),
    shade = shadowC.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, "#0b051adc");
  shade.addColorStop(1, "#09011b00");
  shadowC.fillStyle = shade;
  shadowC.fillRect(0, 0, 128, 128);
  const m = flat("#fff", texture(shadowC));
  m.transparent = true;
  m.depthWrite = false;
  const shadow = panel(scene, m, 0, 0.004, 0, 1.7, 1.1);
  shadow.rotation.x = -Math.PI / 2;
  return {
    shadow,
    deskSet,
    tick(t: number) {
      crowd.forEach((a, i) => {
        a.root.position.y = 0.028 * Math.sin(t * 3 + i);
        a.root.rotation.z = 0.05 * Math.sin(t * 1.7 + i);
      });
    },
  };
}
