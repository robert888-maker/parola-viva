import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const PAPER = "#e8e2d4";
const GOLD = "#7A4E14";
const NAVY = "#1A334F";

function markSvg(scale = 0.78) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${PAPER}"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <path d="M20 22.5 44 41.5" stroke="${GOLD}" stroke-width="3.4"/>
    <path d="M44 22.5 20 41.5" stroke="${GOLD}" stroke-width="3.4"/>
    <path d="M32 12.5v39" stroke="${NAVY}" stroke-width="3.5"/>
    <path d="M32 14.2c8.2 0 13.6 4.6 13.6 11.1 0 6.4-5.2 11-13.6 11" stroke="${NAVY}" stroke-width="3.5"/>
  </g>
</svg>`;
}

const anySvg = markSvg(0.78);
const maskableSvg = markSvg(0.7);
const favicon = markSvg(0.78).replace('width="512" height="512" ', "");

writeFileSync("/workspace/public/favicon.svg", favicon);

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });

async function raster(svg, size, file) {
  const page = await browser.newPage({
    viewport: { width: size, height: size, deviceScaleFactor: 1 },
  });
  await page.setContent(
    `<!doctype html><html><head><style>*{margin:0;padding:0}html,body,svg{width:${size}px;height:${size}px;display:block}</style></head><body>${svg}</body></html>`,
    { waitUntil: "load" },
  );
  await page.screenshot({
    path: file,
    clip: { x: 0, y: 0, width: size, height: size },
    omitBackground: false,
    type: "png",
  });
  await page.close();
}

await raster(anySvg, 180, "/workspace/public/pv-mark-180.png");
await raster(anySvg, 192, "/workspace/public/pv-mark-192.png");
await raster(anySvg, 512, "/workspace/public/pv-mark-512.png");
await raster(maskableSvg, 512, "/workspace/public/pv-mark-maskable.png");
await browser.close();
console.log("icons written");
