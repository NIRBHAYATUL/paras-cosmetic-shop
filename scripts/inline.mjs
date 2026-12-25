import fs from "node:fs";
import path from "node:path";

// dist/ ki poori app ek hi docs/index.html me daal deta hai, taaki GitHub Pages
// par ek hi file upload karni pade aur koi asset missing na ho.
const dist = path.resolve("dist");
let html = fs.readFileSync(path.join(dist, "index.html"), "utf8");

html = html.replace(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_m, href) => {
  const file = path.join(dist, href.replace(/^\.?\//, ""));
  const css = fs.readFileSync(file, "utf8").replace(/<\/style/gi, "<\\/style");
  return `<style>${css}</style>`;
});

html = html.replace(/<script[^>]*type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  const file = path.join(dist, src.replace(/^\.?\//, ""));
  const js = fs.readFileSync(file, "utf8").replace(/<\/script/gi, "<\\/script");
  return `<script type="module">${js}</script>`;
});

fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync(path.join("docs", "index.html"), html);
fs.writeFileSync(path.join("docs", ".nojekyll"), "");

const kb = Math.round(Buffer.byteLength(html) / 1024);
console.log(`docs/index.html ready (${kb} KB), sab kuch andar inline.`);
