// =============================================================================
// scripts/build.mjs — Production Bundle Pipeline (esbuild)
// Gom toàn bộ ES Modules Frontend & Admin thành 2 bundle nén + nén phaser.min.js
// Chạy: npm run build (< 1 giây)
// =============================================================================
import fs from "fs";
import path from "path";
import zlib from "zlib";
import esbuild from "esbuild";

const DIST_DIR = path.resolve("dist");
fs.mkdirSync(DIST_DIR, { recursive: true });

function sizeStats(filePath) {
  const buf = fs.readFileSync(filePath);
  const gz = zlib.gzipSync(buf, { level: 9 });
  return {
    rawKB: Number((buf.length / 1024).toFixed(1)),
    gzipKB: Number((gz.length / 1024).toFixed(1)),
  };
}

const t0 = Date.now();

// 1. Game Frontend Bundle (src/main.js -> dist/game.bundle.js)
await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  format: "esm",
  target: ["es2020"],
  outfile: "dist/game.bundle.js",
  logLevel: "warning",
});

// 2. Admin Dashboard Bundle (src/admin/admin.js -> dist/admin.bundle.js)
await esbuild.build({
  entryPoints: ["src/admin/admin.js"],
  bundle: true,
  minify: true,
  format: "esm",
  target: ["es2020"],
  outfile: "dist/admin.bundle.js",
  logLevel: "warning",
});

// 3. Minify phaser.js (chỉ chạy khi chưa có dist/phaser.min.js hoặc phaser.js mới hơn)
if (fs.existsSync("phaser.js")) {
  const needPhaserMin =
    !fs.existsSync("dist/phaser.min.js") ||
    fs.statSync(new URL(import.meta.url)).mtimeMs > fs.statSync("dist/phaser.min.js").mtimeMs ||
    fs.statSync("phaser.js").mtimeMs > fs.statSync("dist/phaser.min.js").mtimeMs;
  if (needPhaserMin) {
    // Phaser is a classic UMD script. Loading it as a package ESM entry
    // would replace the global 'this' used to install window.Phaser.
    const { code } = await esbuild.transform(fs.readFileSync("phaser.js", "utf8"), {
      minify: true,
      target: ["es2020"],
      logLevel: "warning",
      logOverride: { "duplicate-object-key": "silent" },
    });
    fs.writeFileSync("dist/phaser.min.js", code);
  }
}

const elapsed = Date.now() - t0;

// 4. Tự động gắn ?v=<timestamp> vào index.html & admin.html để trình duyệt luôn nạp bundle mới nhất (không bị kẹt cache cũ)
const bust = Math.floor(Date.now() / 1000);
for (const [htmlFile, bundleName] of [["index.html", "dist/game.bundle.js"], ["admin.html", "dist/admin.bundle.js"]]) {
  if (fs.existsSync(htmlFile)) {
    const src = fs.readFileSync(htmlFile, "utf8");
    const re = new RegExp(`${bundleName.replace(/\./g, "\\.")}(?:\\?v=\\d+)?`, "g");
    const next = src.replace(re, `${bundleName}?v=${bust}`);
    if (next !== src) fs.writeFileSync(htmlFile, next, "utf8");
  }
}

console.log(JSON.stringify({
  buildMs: elapsed,
  cacheBust: bust,
  phaserDev: fs.existsSync("phaser.js") ? sizeStats("phaser.js") : null,
  phaserMin: fs.existsSync("dist/phaser.min.js") ? sizeStats("dist/phaser.min.js") : null,
  gameBundle: sizeStats("dist/game.bundle.js"),
  adminBundle: sizeStats("dist/admin.bundle.js"),
}, null, 2));
