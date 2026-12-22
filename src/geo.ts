import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const V = T.Vector3;
export const ink = "#140f21";
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function canvas(w: number, h: number) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el.getContext("2d")!;
}
export function texture(c: CanvasRenderingContext2D) {
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const ramp = new T.DataTexture(
  new Uint8Array([67, 75, 86, 148, 164, 215, 233, 255]),
  8,
  1,
  T.RedFormat,
);
ramp.magFilter = T.NearestFilter;
ramp.minFilter = T.NearestFilter;
ramp.needsUpdate = true;
export function toon(color: string, map: T.Texture | null = null) {
  const mat = new T.MeshToonMaterial({ color, gradientMap: ramp, map });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
 float edge = pow(1.0-max(0.0,dot(normalize(vViewPosition),normal)),3.0);
 outgoingLight += edge*mix(vec3(.48,.12,.28),vec3(1.1,.52,.12),smoothstep(-.4,.6,normal.y));
 #include <opaque_fragment>`,
    );
  };
  return mat;
}
export function flat(color: string, map: T.Texture | null = null) {
  return new T.MeshBasicMaterial({ color, map });
}
export type Finish = string | T.Material;
export function mesh(
  p: T.Object3D,
  geo: T.BufferGeometry,
  col: Finish,
  x = 0,
  y = 0,
  z = 0,
  line = 0,
) {
  const m = new T.Mesh(geo, typeof col === "string" ? toon(col) : col);
  m.position.set(x, y, z);
  p.add(m);
  if (line && !distant) {
    const mat = flat(ink);
    mat.side = T.BackSide;
    const border = new T.Mesh(geo, mat);
    border.scale.setScalar(1 + line);
    m.add(border);
  }
  return m;
}
// Reuse unit meshes. A reduced tessellation is sufficient beyond the barrier.
const sphere = new T.SphereGeometry(1, 16, 12),
  lowSphere = new T.SphereGeometry(1, 8, 6);
let distant = false;
export function backgroundModel<T>(build: () => T) {
  distant = true;
  try {
    return build();
  } finally {
    distant = false;
  }
}
function release(geo: T.BufferGeometry) {
  if (geo !== sphere && geo !== lowSphere) geo.dispose();
}
export function ball(
  p: T.Object3D,
  c: Finish,
  x: number,
  y: number,
  z: number,
  a: number,
  b = a,
  d = a,
  l = 0,
) {
  const m = mesh(p, distant || a < 0.034 ? lowSphere : sphere, c, x, y, z, l);
  m.scale.set(a, b, d);
  return m;
}
export function box(
  p: T.Object3D,
  c: Finish,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  d: number,
  l = 0,
) {
  return mesh(p, new T.BoxGeometry(a, b, d), c, x, y, z, l);
}
export function panel(
  p: T.Object3D,
  c: Finish,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
) {
  return mesh(p, new T.PlaneGeometry(a, b), c, x, y, z);
}
export function rod(
  p: T.Object3D,
  c: Finish,
  arr: number[][],
  r: number,
  l = 0,
) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(arr.map((a) => new V(...a))),
      Math.max(6, arr.length * 3),
      r,
      7,
    ),
    c,
    0,
    0,
    0,
    l,
  );
}
// Elliptical rings in ascending height. The front meridian is at u = .5.
export function rings(rows: number[][], n = 32) {
  if (distant) n = Math.min(14, n);
  const points: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  rows.forEach(([y, w, d = w, z = 0, x = 0], j) => {
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        t = (u - 0.5) * Math.PI * 2;
      points.push(x + Math.sin(t) * w, y, z + Math.cos(t) * d);
      uv.push(u, (y - rows[0][0]) / (rows.at(-1)![0] - rows[0][0]));
      const a = j * (n + 1) + i;
      if (i < n && j) idx.push(a - n - 1, a - n, a, a, a - n, a + 1);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export function dispose(obj: T.Object3D) {
  const maps = new Set<T.Texture>();
  obj.traverse((o) => {
    if (o instanceof T.Mesh) {
      release(o.geometry);
      if (o.material.map) maps.add(o.material.map);
      o.material.dispose();
    }
  });
  maps.forEach((m) => m.dispose());
  obj.removeFromParent();
}
// Bake stationary parts into one draw call per shading mode.
export function batch(g: T.Group) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert();
  for (const mode of [0, 1, 2]) {
    const pieces: T.BufferGeometry[] = [],
      old: T.Mesh[] = [];
    g.traverseVisible((m) => {
      if (!(m instanceof T.Mesh) || m.material.map || m.material.transparent)
        return;
      const mat = m.material;
      if (
        (mat.side === T.BackSide ? 2 : mat.isMeshBasicMaterial ? 1 : 0) !== mode
      )
        return;
      const geo = m.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      const cols = new Float32Array(geo.attributes.position.count * 3);
      if (geo.attributes.color) cols.set(geo.attributes.color.array);
      else for (let i = 0; i < cols.length; i += 3) mat.color.toArray(cols, i);
      geo.setAttribute("color", new T.BufferAttribute(cols, 3));
      pieces.push(geo);
      old.push(m);
    });
    if (!pieces.length) continue;
    const mat = mode ? flat("#fff") : toon("#fff");
    mat.vertexColors = true;
    if (mode === 2) mat.side = T.BackSide;
    const joined = mergeGeometries(pieces);
    for (const m of old) {
      for (const child of [...m.children]) g.attach(child);
      m.removeFromParent();
      release(m.geometry);
      (m.material as T.Material).dispose();
    }
    mesh(g, joined, mat);
  }
}
