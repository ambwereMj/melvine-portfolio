// Generates public/favicon.ico (32px PNG inside an ICO) and public/apple-touch-icon.png (180px) from public/favicon.svg.
// Run: node scripts/icons.mjs (re-run if the SVG changes).
import { chromium } from "@playwright/test";
import { readFileSync, writeFileSync } from "node:fs";

const svg = readFileSync("public/favicon.svg", "utf8");
const browser = await chromium.launch();
async function png(size) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  const buf = await page.screenshot({ omitBackground: true });
  await page.close();
  return buf;
}

const apple = await png(180);
writeFileSync("public/apple-touch-icon.png", apple);

// ICO container holding one 32×32 PNG image.
const p32 = await png(32);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
const entry = Buffer.alloc(16);
entry.writeUInt8(32, 0); // width
entry.writeUInt8(32, 1); // height
entry.writeUInt8(0, 2); // palette
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // colour planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(p32.length, 8); // image size
entry.writeUInt32LE(6 + 16, 12); // offset
writeFileSync("public/favicon.ico", Buffer.concat([header, entry, p32]));

await browser.close();
console.log("public/apple-touch-icon.png, public/favicon.ico");
