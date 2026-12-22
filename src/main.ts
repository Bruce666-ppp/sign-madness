import "@fontsource/bangers/latin-400.css";
import "./style.css";
import { copy, languages, Lang, palette, acts } from "./data";
import { Game } from "./game";
import { preload } from "./item";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) =>
  document.querySelector<T>(sel)!;
function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* private browsing */
  }
}
let lang = languages.find((l) => l === read("lang")) ?? "zh-CN";
let muted = read("mute") === "1",
  game: Game | undefined,
  audio: AudioContext | undefined;
function sound(id: string) {
  if (id === "open") save("tutorial", "1");
  if (muted) return;
  try {
    const ctx = (audio ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume();
    const notes: Record<string, number[]> = {
      open: [390, 620],
      done: [520, 659, 784, 1047],
      jump: [330, 660, 440, 880],
      faint: [440, 293, 147, 74],
      cry: [587, 494, 587, 494],
      kneel: [440, 550, 660],
      carry: [523, 440, 392, 659],
    };
    (notes[id] || [720]).forEach((hz, i) => {
      const t = ctx.currentTime + i * 0.115,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = hz;
      o.frequency.exponentialRampToValueAtTime(
        hz * (id === "faint" ? 0.62 : 1.09),
        t + 0.13,
      );
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.087, t + 0.013);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.25);
    });
  } catch {
    /* sound is optional */
  }
}
const svg = (d: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">' +
  d +
  "</svg>";
const icon = {
  sound: svg(
    '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 9q3 3 0 6M19 5q6 7 0 14"/>',
  ),
  mute: svg(
    '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="m16 9 6 6m0-6-6 6"/>',
  ),
  globe: svg(
    '<circle cx="12" cy="12" r="9.6"/><ellipse cx="12" cy="12" rx="4.3" ry="9.6"/><path d="M3 12h18"/>',
  ),
  pen: svg('<path d="M3 21l5-1L21 7l-4-4L4 16Zm11-15 4 4M4 16l4 4"/>'),
  arrow: svg('<path d="M3 12h17m-7-7 7 7-7 7" stroke-width="3.6"/>'),
  clear: svg('<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>'),
  close: svg('<path d="M5 5l14 14M5 19 19 5" stroke-width="3.5"/>'),
};
const logo =
  '<div class="brand"><div class="burst"></div><div class="letter" data-text="SIGN">SIGN</div><div class="letter gold" data-text="MADNESS">MADNESS</div><div class="ribbon"></div></div>';
$("#app").innerHTML = `
<canvas id="view" hidden></canvas>
<section id="home"><div class="poster"></div><div class="splash">
${logo}
<form><p id="intro"></p>
<label class="field">${icon.pen}<input maxlength="18" required autocomplete="off" spellcheck="false" pattern=".*\\S.*"></label>
<button class="enter"><span></span>${icon.arrow}</button>
</form><strong id="error"></strong></div></section>
<div id="corner" hidden>${logo}</div>
<div id="impact" hidden><b></b><i>★</i><i>★</i><i>★</i></div>
<div id="talk" hidden></div><div id="hint" hidden></div>
<div id="tools" hidden>
<button id="close">${icon.close}</button>
<div class="rack"><div id="colors">${palette.map((c) => '<button><i style="background:' + c + '"></i></button>').join("")}</div>
<div id="sizes">${[2, 5, 9].map((n) => '<button><i style="height:' + n + 'px"></i></button>').join("")}</div></div>
<div class="actions"><button id="clear">${icon.clear}<span></span></button><button id="done"><span></span> ★</button></div>
</div>
<nav><div id="total" hidden>${icon.pen}<span></span> <b>0</b></div><button id="audio"></button>
<label class="language">${icon.globe}<span></span><small>▼</small><select>${languages.map((l) => '<option value="' + l + '">' + copy[l].lang + "</option>").join("")}</select></label></nav>`;
const input = $<HTMLInputElement>("input"),
  select = $<HTMLSelectElement>("select");
const label = (el: HTMLElement, str: string) => {
  el.title = str;
  el.setAttribute("aria-label", str);
};
function ui() {
  const d = copy[lang];
  document.documentElement.lang = lang;
  document
    .querySelectorAll<HTMLElement>(".ribbon")
    .forEach(
      (el) => (el.textContent = lang === "en" ? "★    ★    ★" : d.title),
    );
  $("#intro").textContent = d.intro;
  input.placeholder = d.name;
  label(input, d.name);
  $(".enter span").textContent = d.enter;
  select.value = lang;
  label(select, d.lang);
  $(".language span").textContent = d.lang;
  $("#audio").innerHTML = muted ? icon.mute : icon.sound;
  label($("#audio"), muted ? d.sound : d.mute);
  if (!game) return;
  const { phase: p } = game;
  $("#home").hidden = true;
  $("#corner").hidden = ["draw", "in", "out"].includes(p);
  $("#total").hidden = p === "draw" && innerWidth < 700;
  $("#total span").textContent = d.count;
  $("#total b").textContent = String(game.count);
  $("#talk").hidden = p !== "wait" && p !== "react";
  $("#talk").textContent = game.dialogue;
  $("#impact").hidden = p !== "react";
  $("#impact b").textContent = d.fx[acts.indexOf(game.act)];
  $("#impact").className = game.act;
  $("#hint").hidden = p !== "wait" || !game.tip;
  $("#hint").textContent = d.tip;
  $("#tools").hidden = p !== "draw";
  $("#clear span").textContent = d.clear;
  $("#done span").textContent = d.done;
  label($("#close"), d.close);
  for (const id of ["colors", "sizes"] as const) {
    document
      .querySelectorAll<HTMLButtonElement>("#" + id + " button")
      .forEach((b, i) => {
        const key = id === "colors" ? "index" : "size";
        label(b, d[id][i]);
        b.setAttribute("aria-pressed", String(game![key] === i));
        b.onclick = () => {
          game![key] = i;
          ui();
        };
      });
  }
}
select.onchange = () => {
  lang = select.value as Lang;
  save("lang", lang);
  game?.translate(lang);
  ui();
};
$("#audio").onclick = () => {
  muted = !muted;
  save("mute", muted ? "1" : "0");
  if (!muted) sound("tap");
  else void audio?.suspend();
  ui();
};
$("#close").onclick = () => game?.finish(false);
$("#done").onclick = () => game?.finish(true);
$("#clear").onclick = () => {
  game?.stop();
  game?.item.clear();
  sound("tap");
};
addEventListener("resize", ui);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") game?.finish(false);
});
const ready = preload().then(
  () => true,
  () => false,
);
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const button = $<HTMLButtonElement>(".enter");
  if (game || button.disabled || !input.value.trim()) return;
  button.disabled = true;
  sound("done");
  const el = $<HTMLCanvasElement>("#view");
  try {
    if (!(await ready)) await preload();
    await document.fonts.ready;
    game = new Game(el, input.value.trim(), lang, !read("tutorial"), ui, sound);
    el.hidden = false;
    ui();
  } catch (err) {
    console.error(err);
    $("#error").textContent = copy[lang].error;
    button.disabled = false;
  }
};
ui();
