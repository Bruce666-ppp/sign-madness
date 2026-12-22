import { chromium } from "playwright-core";
import { build } from "vite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const channel = process.env.CHANNEL || "chrome";
const rounds = Number(process.env.ROUNDS || 50);
// Instrument only an in-memory test build. Keep the production bundle private.
const { output } = await build({
  build: { write: false },
  plugins: [
    {
      name: "probe",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src/main.ts"))
          return code + "\nwindow.current = () => game;";
        if (id.endsWith("/src/game.ts"))
          return code.replaceAll("requestAnimationFrame(this.frame)", "void 0");
      },
    },
  ],
});
const browser = await chromium.launch({
  channel,
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 600 },
    hasTouch: true,
  });
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => {
    errors.push(String(e));
    console.error(e);
  });
  page.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text());
      console.log(e.text().slice(0, 1000));
    }
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url()),
      file = url.pathname.slice(1) || "index.html";
    if (url.host !== "localhost" || route.request().method() !== "GET") {
      requests.push(url.href);
      return route.abort();
    }
    const asset = output.find((o) => o.fileName === file);
    if (!asset && !["cover.jpg", "alpine.jpg"].includes(file))
      return route.abort();
    return route.fulfill({
      body: asset?.source ?? asset?.code ?? readFileSync("public/" + file),
      contentType:
        {
          html: "text/html",
          js: "text/javascript",
          css: "text/css",
          jpg: "image/jpeg",
          woff2: "font/woff2",
        }[file.split(".").pop()] || "application/octet-stream",
    });
  });
  await page.goto("http://localhost/");
  await page.fill("input", "Boyang");
  await page.click(".enter");
  await page.waitForFunction(() => window.current?.(), null, {
    timeout: 30000,
  });
  const go = async (phase, time = 0) =>
    page.evaluate(
      ([phase, time]) => {
        const g = window.current();
        if (phase !== g.phase) {
          g.t = 100;
          g.frame(performance.now());
        }
        if (g.phase !== phase)
          throw Error("unexpected " + g.phase + " wanted " + phase);
        if (time) {
          g.t = time;
          g.clock += time;
          g.animate();
        }
      },
      [phase, time],
    );
  const snap = async (name) =>
    page.screenshot({ path: "test-results/" + name + ".jpg", quality: 92 });
  const spec = () =>
    page.evaluate(() => {
      const g = window.current();
      return [
        g.item.kind,
        g.act,
        g.count,
        g.renderer.info.memory.textures,
        g.renderer.info.memory.geometries,
        JSON.stringify(g.fan.look),
      ];
    });
  const blank = () =>
    page.evaluate(() => {
      const g = window.current(),
        ctx = g.item.marks;
      return !new Uint32Array(
        ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data.buffer,
      ).some((v) => v);
    });
  const click = async (selector) =>
    page.locator(selector).evaluate((el) => el.click());
  const seen = new Set(),
    reactions = new Set(),
    looks = new Set(),
    stats = [];
  let previous = "";
  for (let i = 0; i < rounds; i++) {
    await go("wait");
    const [kind, , , , , look] = await spec();
    looks.add(look);
    const fresh = !seen.has(kind);
    assert.equal(await blank(), true);
    assert.equal(await page.isVisible("#hint"), !i);
    if (fresh) await snap("fan-" + kind);
    const open = async () => {
      await page.mouse.click(480, 390);
      await go("draw");
    };
    await open();
    if (fresh) {
      await snap("zoom-" + kind);
      await page.mouse.click(24, 118);
      assert.equal(await blank(), true);
      for (let j = 0; j < 6; j++) {
        await click("#colors button:nth-child(" + (j + 1) + ")");
        await click("#sizes button:nth-child(" + ((j % 3) + 1) + ")");
        await page.mouse.move(442, 238 + j * 14);
        await page.mouse.down();
        await page.mouse.move(512, 258 + j * 14, { steps: 4 });
        await page.mouse.up();
      }
      assert.equal(await blank(), false);
      const signature = await page.evaluateHandle(() =>
        current().item.marks.getImageData(
          0,
          0,
          current().item.marks.canvas.width,
          current().item.marks.canvas.height,
        ),
      );
      await click("#close");
      await go("wait");
      await open();
      await page.selectOption("select", "zh-HK");
      assert.equal(await page.textContent("#done span"), "簽好喇");
      await page.selectOption("select", "en");
      assert.equal(await page.textContent("#done span"), "Done!");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => current().resize());
      await go("draw", 0.1);
      assert.equal(await blank(), false);
      assert.ok(
        await page.evaluate((orig) => {
          const after = current().item.marks.getImageData(
            0,
            0,
            orig.width,
            orig.height,
          );
          let diffs = 0,
            peak = 0;
          after.data.forEach((v, i) => {
            if (v !== orig.data[i]) {
              diffs++;
              peak = Math.max(peak, Math.abs(v - orig.data[i]));
            }
          });
          if (diffs) throw Error(JSON.stringify({ diffs, peak }));
          return true;
        }, signature),
      );
      await signature.dispose();
      await snap("mobile-" + kind);
      await click("#clear");
      assert.equal(await blank(), true);
      await click("#colors button:nth-child(2)");
      await click("#sizes button:nth-child(2)");
      const cdp = await page.context().newCDPSession(page);
      for (const [type, x] of [
        ["touchStart", 172],
        ["touchMove", 216],
        ["touchEnd", 216],
      ]) {
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: type === "touchEnd" ? [] : [{ x, y: 347 }],
        });
      }
      await cdp.detach();
      assert.equal(await blank(), false);
      await page.setViewportSize({ width: 960, height: 600 });
      await page.evaluate(() => current().resize());
      await page.selectOption("select", "zh-CN");
      await go("draw", 0.2);
      assert.equal(await blank(), false);
      await click("#clear");
      seen.add(kind);
    }
    if (i % 3 !== 2 || fresh) {
      await click("#colors button:nth-child(2)");
      await page.mouse.move(412, 262);
      await page.mouse.down();
      for (const [x, y] of [
        [439, 275],
        [450, 229],
        [477, 249],
        [508, 228],
        [517, 277],
        [545, 296],
        [487, 343],
        [438, 321],
        [412, 262],
      ])
        await page.mouse.move(x, y);
      await page.mouse.up();
      assert.equal(await blank(), false);
      await go("draw", 0.3);
      if (fresh) await snap("signed-" + kind);
    }
    await click("#done");
    await click("#done");
    await go("react");
    const [, act, count, maps, geo] = await spec();
    assert.equal(count, i + 1);
    assert.notEqual(act, previous);
    previous = act;
    assert.equal(await blank(), i % 3 === 2 && !fresh);
    if (i > 4) stats.push([maps, geo]);
    if (!reactions.has(act)) {
      await go("react", act === "faint" ? 2.78 : act === "carry" ? 2.64 : 1.54);
      await snap("react-" + act);
      reactions.add(act);
    }
    await go("exit");
    await go("enter");
    if ((i + 1) % 5 === 0) console.log(i + 1, kind, act, maps, geo);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  assert.equal(looks.size, rounds);
  if (rounds >= 50) {
    assert.equal(seen.size, 4);
    assert.equal(reactions.size, 5);
    assert.ok(
      Math.max(...stats.map((v) => v[0])) -
        Math.min(...stats.map((v) => v[0])) <
        4,
    );
    assert.ok(
      Math.max(...stats.map((v) => v[1])) -
        Math.min(...stats.map((v) => v[1])) <
        40,
    );
  }
  console.log({
    channel,
    rounds,
    items: [...seen],
    reactions: [...reactions],
    appearances: looks.size,
    requests,
    errors,
    storage: await page.evaluate(() => Object.keys(localStorage)),
  });
} finally {
  await browser.close();
}
