import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.on("pageerror", (e) => console.log(e));
  page.on("console", (e) => console.log(e.text().slice(0, 550)));
  await page.route("http://localhost/**", (route) =>
    route.fulfill({
      path:
        "dist/" +
        (new URL(route.request().url()).pathname.slice(1) || "index.html"),
    }),
  );
  await page.goto("http://localhost/");
  const snap = async (name) => {
    await page.waitForTimeout(450);
    await page.screenshot({
      path: "test-results/" + name + ".jpg",
      quality: 90,
    });
  };
  await snap("home");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("phone");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.fill("input", "Boyang");
  await page.click(".enter");
  const wait = async (s) =>
    page.waitForSelector('[data-phase="' + s + '"]', { timeout: 25000 });
  await wait("wait");
  await snap("wait");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("phoneWait");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(600);
  await page.mouse.click(640, 470);
  await wait("draw");
  await page.mouse.move(615, 320);
  await page.mouse.down();
  await page.mouse.move(680, 410, { steps: 6 });
  await page.mouse.up();
  await snap("draw");
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("phoneDraw");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.click("#done");
  await wait("react");
  await page.waitForTimeout(1200);
  await snap("act");
  await wait("wait");
  console.log("Returned to queue after signing");
} finally {
  await browser.close();
}
