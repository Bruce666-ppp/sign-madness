import * as T from "three";
import { Actor, appearance } from "./actor";
import {
  Act,
  acts,
  bag,
  items,
  lottery,
  Lang,
  copy,
  pick,
  palette,
  widths,
} from "./data";
import { Item } from "./item";
import { V, flat, panel } from "./geo";
import { stage } from "./stage";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const mix = T.MathUtils.lerp;
const spans = {
  enter: 1.38,
  wait: Infinity,
  in: 0.52,
  draw: Infinity,
  out: 0.5,
  react: 3.1,
  exit: 1.45,
};
type Phase = keyof typeof spans;
export class Game {
  renderer: T.WebGLRenderer;
  camera = new T.PerspectiveCamera(33.5, 1, 0.04, 38);
  scene = new T.Scene();
  front = new T.Scene();
  shade = flat("#140c23");
  veil = panel(this.front, this.shade, 0, 0, -1, 80, 80);
  stage: ReturnType<typeof stage>;
  fan!: Actor;
  guards = [new Actor(appearance(true)), new Actor(appearance(true))];
  item!: Item;
  phase: Phase = "enter";
  t = 0;
  clock = 0;
  count = 0;
  ask = 0;
  reply = 0;
  act: Act = "jump";
  nextAct = bag();
  submitted = false;
  index = 0;
  size = 1;
  ray = new T.Raycaster();
  pointer: number | null = null;
  last = 0;
  slow = 0;
  ratio = 1;
  constructor(
    public el: HTMLCanvasElement,
    public name: string,
    public lang: Lang,
    public tip: boolean,
    public ui: () => void,
    public sound: (a: string) => void,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas: el,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.autoClear = false;
    this.stage = stage(this.scene, name);
    this.scene.children
      .filter((o) => o instanceof T.Light)
      .forEach((o) => this.front.add(o.clone()));
    this.guards.forEach((a) => this.scene.add(a.root));
    this.shade.depthTest = false;
    this.shade.depthWrite = false;
    this.veil.renderOrder = -10;
    this.shade.blending = T.CustomBlending;
    this.shade.blendSrc = T.SrcAlphaFactor;
    this.shade.blendDst = T.OneMinusSrcAlphaFactor;
    this.next();
    this.resize();
    addEventListener("resize", () => this.resize());
    el.onpointerdown = (e) => {
      if (this.pointer !== null || e.button !== 0) return;
      this.aim(e);
      if (
        this.phase === "wait" &&
        this.ray
          .intersectObject(this.item.root, true)
          .some((hit) => hit.object !== this.item.glow)
      ) {
        this.tip = false;
        this.sound("open");
        this.set("in");
      } else if (this.phase === "draw") {
        el.setPointerCapture(e.pointerId);
        this.pointer = e.pointerId;
        this.paint(e);
      }
    };
    el.onpointermove = (e) => {
      if (this.phase === "wait") {
        this.aim(e);
        el.style.cursor = this.ray
          .intersectObject(this.item.root, true)
          .some((hit) => hit.object !== this.item.glow)
          ? "pointer"
          : "default";
      }
      if (this.pointer === e.pointerId && this.phase === "draw") {
        const moves = e.getCoalescedEvents?.();
        for (const pt of moves?.length ? moves : [e]) this.paint(pt);
      }
    };
    el.onpointerup =
      el.onpointercancel =
      el.onlostpointercapture =
        (e) => {
          if (this.pointer === e.pointerId) this.stop();
        };
    requestAnimationFrame(this.frame);
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        w < 720 ? 1.6 : 1.45,
        (this.ratio * 1640) / Math.max(w, h),
      ),
    );
    this.renderer.setSize(w, h, false);
    this.stop();
  }
  aim(e: PointerEvent) {
    this.ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (2 * e.clientY) / innerHeight,
      ),
      this.camera,
    );
  }
  paint(e: PointerEvent) {
    this.aim(e);
    this.item.stroke(this.ray, palette[this.index], widths[this.size]);
  }
  stop() {
    this.pointer = null;
    this.item.last = undefined;
  }
  next() {
    this.fan?.destroy();
    this.item?.destroy();
    this.fan = new Actor();
    this.item = new Item(lottery());
    this.scene.add(this.fan.root, this.item.root);
    this.ask = pick([0, 1, 2, 3, 4, 5, 4, 5]);
    this.submitted = false;
    this.translate(this.lang);
    this.set("enter");
  }
  translate(lang: Lang) {
    this.lang = lang;
    this.item.label(this.name + copy[lang].page);
  }
  get dialogue() {
    const d = copy[this.lang];
    if (this.phase === "react")
      return this.reply < 7
        ? d.cheers[this.reply]
        : d.endings[acts.indexOf(this.act)][this.reply - 7];
    return (
      this.name +
      (this.lang === "en" ? ", " : "！") +
      (this.ask < 4
        ? d.ask[this.ask]
        : d.special[items.indexOf(this.item.kind)][this.ask - 4])
    );
  }
  set(p: Phase) {
    this.t = 0;
    this.phase = p;
    this.el.dataset.phase = p;
    this.el.dataset.item = this.item.kind;
    this.el.dataset.act = this.act;
    this.el.style.cursor = p === "draw" ? "crosshair" : "default";
    this.ui();
  }
  finish(submit: boolean) {
    if (this.phase !== "draw") return;
    this.stop();
    this.submitted = submit;
    if (submit) {
      this.count++;
      this.act = this.nextAct();
      this.reply = pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 8, 7, 8]);
      this.sound("done");
    }
    this.set("out");
  }
  advance() {
    switch (this.phase) {
      case "enter":
        this.set("wait");
        break;
      case "in":
        this.set("draw");
        break;
      case "out":
        this.set(this.submitted ? "react" : "wait");
        if (this.submitted) this.sound(this.act);
        break;
      case "react":
        this.set("exit");
        break;
      case "exit":
        this.next();
        break;
    }
  }
  frame = (now: number) => {
    const dt = this.last ? Math.min(0.12, (now - this.last) / 1000) : 0;
    this.last = now;
    if (dt > 0.044) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 45 && this.ratio > 0.59 && this.phase !== "draw") {
      this.slow = 0;
      this.ratio *= 0.82;
      this.resize();
    }
    this.clock += dt;
    this.t += dt;
    if (this.t >= spans[this.phase]) this.advance();
    this.animate();
    requestAnimationFrame(this.frame);
  };
  animate() {
    const {
      t,
      clock: c,
      phase: p,
      act: a,
      fan: f,
      item: it,
      camera: cam,
    } = this;
    const enter = p === "enter" ? ease(t / 1.19) : 1,
      raise = p === "enter" ? ease((t - 0.77) / 0.58) : 1;
    const exit = p === "exit" ? ease(t / 1.34) : 0;
    const r = p === "react" ? t : p === "exit" ? spans.react + t : 0;
    const zoom =
      p === "draw"
        ? 1
        : p === "in"
          ? ease(t / spans.in)
          : p === "out"
            ? 1 - ease(t / spans.out)
            : 0;
    const wide = ease(r / 0.6) * (1 - ease((exit - 0.54) / 0.46));
    const carry = a === "carry" || a === "faint";
    const join = carry ? ease((r - 0.66) / 1.24) : 0;
    const lift = carry ? ease((r - 1.94) / 0.65) : 0;
    const fall = a === "faint" ? ease((r - 0.34) / 0.67) : 0;
    const jump =
      a === "jump"
        ? Math.abs(Math.sin(r * 5)) *
          ease(r / 0.19) *
          (1 - ease((r - 2.67) / 0.43))
        : 0;
    const kneel =
      a === "kneel"
        ? ease((r - 0.21) / 0.42) * (1 - ease((r - 2.57) / 0.52))
        : 0;
    const shake = a === "cry" ? Math.sin(r * 37) * 0.025 * ease(r / 0.28) : 0;
    const wave = a === "carry" ? Math.sin(r * 13) * ease(r / 0.45) : 0;
    const walk =
      p === "enter"
        ? 1 - enter ** 5
        : exit > 0
          ? 1
          : Math.sin(Math.PI * clamp(r / 0.8));
    const dx =
      -0.48 * (1 - enter) +
      exit * 3.2 +
      0.085 * jump * Math.sin(r * 9) +
      wave * 0.06;
    const dz = -1.85 * (1 - enter) - (0.91 + 0.16 * fall) * ease(r / 0.8);
    const h = jump * 0.35 + lift * (a === "faint" ? 0.58 : 0.29);
    const tilt = -fall * 1.49;
    f.root.position.set(dx + 0.92 * fall, h + fall * 0.178, dz + 0.24 * fall);
    f.root.rotation.set(
      tilt,
      carry ? fall * 1.49 : exit * 0.96,
      shake + jump * 0.11 * Math.cos(r * 8),
      "YXZ",
    );
    this.stage.shadow.position.set(dx, 0.004, dz + 0.12 * fall);
    this.stage.tick(c);
    const aspect = cam.aspect,
      portrait = aspect < 0.88;
    const dist = Math.max(2.5, 1.02 / (0.602 * aspect) + 0.48);
    cam.position.set(
      0,
      1.42 + wide * 1.12,
      dist + wide * (portrait ? 0.92 : 0.42),
    );
    cam.lookAt(0, 1.42 - wide * (a === "jump" ? 0.07 : 0.29), -1.25);
    cam.fov = 33.5 + wide * 7;
    cam.updateProjectionMatrix();
    const bump =
      r > 0
        ? 0.015 *
          Math.sin(86 * r) *
          Math.exp(-5 * Math.abs(r - (a === "faint" ? 1 : 0.34)))
        : 0;
    cam.position.x += bump;
    const { g, plaque } = this.stage.deskSet;
    g.position.y = 0.918 - 0.29 * wide - (portrait ? 0.045 : 0);
    plaque.position.x = portrait ? 0 : -Math.min(0.42, 0.56 * aspect - 0.23);
    plaque.position.z = portrait ? 0.46 : 0.118;
    const bob = 0.012 * Math.sin(c * 3);
    const center = new V(
      0.055 * wave + 0.505 * jump,
      0.918 +
        0.302 * raise +
        0.4 * jump +
        shake +
        0.084 * wave +
        bob -
        0.49 * kneel,
      0.43 +
        0.04 * raise -
        0.15 * fall -
        0.13 * jump -
        0.087 * (a === "cry" ? ease(r / 0.5) : 0),
    );
    const roll = 0.032 * Math.sin(c * 2) + wave * 0.39 - jump * 0.42;
    const held = new T.Quaternion().setFromEuler(
      new T.Euler(-0.09 - 0.28 * kneel, -0.37 * fall, roll),
    );
    const hands = [-1, 1].map((s) =>
      new V(s * it.grip, it.dy, it.kind === "vase" ? 0.055 : 0)
        .applyQuaternion(held)
        .add(center)
        .sub(new V(0, 0.91 - 0.42 * kneel + bob, 0)),
    );
    f.pose(c, walk, kneel, hands, a === "carry" ? lift : 0);
    f.head.rotation.x -= jump * 0.19 + kneel * 0.38 + 0.07;
    f.head.rotation.y -= fall * 0.98;
    f.head.rotation.z = shake * 2 + wave * 0.13;
    f.emote(r ? a : c % 3.45 < 0.12 ? "blink" : "star");
    this.guards.forEach((guard, i) => {
      const s = i ? 1 : -1,
        lat = a === "faint" ? 0.677 : 0.502;
      const x = mix(s * 1.216, dx + s * lat, join);
      const z = mix(-0.765, dz - 0.11 + 0.063 * fall, join);
      guard.root.position.set(x, 0, z);
      guard.root.rotation.y = -s * mix(0.32, 0.8, join);
      const bend = join * (1 - lift) * (a === "faint" ? 1 : 0.3);
      guard.root.updateMatrixWorld(true);
      const grips = [-1, 1].map((q) => {
        const v = new V(
          mix(s * 0.239, q * 0.143, fall),
          mix(q > 0 ? 1.36 : 0.82, s < 0 ? 1.51 : 0.33, fall),
          0.005,
        )
          .applyQuaternion(f.root.quaternion)
          .add(f.root.position);
        const local = guard.root.worldToLocal(v);
        local.y -= 0.91 - 0.42 * bend;
        return new V(q * 0.26, -0.076, 0.05).lerp(local, join);
      });
      guard.pose(c + i, Math.sin(join * Math.PI) + exit, bend, grips);
    });
    const pos = center.applyQuaternion(f.root.quaternion).add(f.root.position);
    const rot = f.root.quaternion.clone().multiply(held);
    const short = innerHeight <= 510 && aspect > 1,
      mobile = !short && (innerWidth <= 700 || aspect <= 0.91);
    const top = short
        ? 52
        : mobile
          ? 76
          : Math.max(82, innerHeight * 0.04 + 60),
      bottom = short
        ? 72
        : mobile
          ? 196
          : Math.max(110, innerWidth * 0.05 + 38);
    const available = Math.max(95, innerHeight - top - bottom);
    const fit = Math.min(
      available / it.h,
      (innerWidth - (mobile ? 42 : short ? 142 : 208)) / it.w,
    );
    const z = 0.88,
      unit = (z * 0.602) / innerHeight;
    const target = new V(0, ((bottom - top) * unit) / 2, cam.position.z - z);
    target.y += cam.position.y;
    it.root.position.lerpVectors(pos, target, zoom);
    it.root.quaternion.copy(rot).slerp(new T.Quaternion(), zoom);
    it.root.rotateY(0.34 * Math.sin(zoom * Math.PI));
    it.glow.visible = this.tip && p === "wait";
    it.glow.material.opacity = 0.58 + 0.34 * Math.sin(c * 6);
    const pulse = this.tip && p === "wait" ? 1 + 0.017 * Math.sin(c * 6) : 1;
    it.root.scale.setScalar(
      mix(pulse, fit * unit * (it.kind === "vase" ? 0.946 : 1), zoom),
    );
    const parent = zoom > 0 ? this.front : this.scene;
    if (it.root.parent !== parent) parent.add(it.root);
    it.flush();
    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    if (zoom > 0) {
      this.veil.position.set(0, cam.position.y, cam.position.z - 1.4);
      this.shade.opacity = zoom * 0.79;
      this.renderer.clearDepth();
      this.renderer.render(this.front, cam);
    }
  }
}
