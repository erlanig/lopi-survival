import { chromium } from "playwright-core";
import { readFile, writeFile } from "node:fs/promises";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  const svg = await readFile("public/lopi.svg", "utf8");
  for (const [size, inset, name] of [
    [32, 0, "favicon"],
    [180, 0, "apple-touch-icon"],
    [192, 0, "lopi-192"],
    [512, 0, "lopi-512"],
    [512, 0.105, "lopi-maskable"],
  ]) {
    const data = await p.evaluate(
      async ({ svg, size, inset }) => {
        const c = document.createElement("canvas");
        c.width = c.height = size;
        const ctx = c.getContext("2d");
        const img = new Image();
        img.src =
          "data:image/svg+xml;charset=utf-8," +
          encodeURIComponent(
            svg.replace("scale(.96)", "scale(" + (0.96 - 2 * inset) + ")"),
          );
        await img.decode();
        ctx.drawImage(img, 0, 0, size, size);
        return c.toDataURL().split(",")[1];
      },
      { svg, size, inset },
    );
    await writeFile("public/" + name + ".png", Buffer.from(data, "base64"));
  }
} finally {
  await b.close();
}
