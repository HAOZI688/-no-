import { createHash } from "node:crypto";
import { build } from "esbuild";
import { mkdirSync, writeFileSync, copyFileSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("build", { recursive: true });
mkdirSync("dist", { recursive: true });
execFileSync("swiftc", ["native/Reader.swift", "-o", "build/reader"], {
  env: { ...process.env, MACOSX_DEPLOYMENT_TARGET: "26.0" },
});
for (const name of ["main", "share", "compare-page"])
  await build({
    entryPoints: ["src/" + name + ".tsx"],
    outfile: "dist/" + name + ".js",
    minify: true,
    bundle: true,
    format: "iife",
    target: "es2022",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    legalComments: "inline",
  });
copyFileSync("src/style.css", "dist/style.css");
writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#faf9f6"><title>OfferLab · 求职创作工作台</title><link rel="stylesheet" href="/style.css"><link rel="icon" href="data:,"></head><body><div id="root"></div><script src="/main.js"></script></body></html>',
);

// The standalone comparison contains only the three fictional sample profiles.
writeFileSync(
  "dist/compare.html",
  [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:\">",
    "<title>OfferLab · 同岗简历对照</title><style>",
    readFileSync("dist/style.css", "utf8"),
    '</style></head><body><div id="root"></div><script>',
    readFileSync("dist/compare-page.js", "utf8").replace(
      /<\/script/gi,
      "<\\/script",
    ),
    "</script></body></html>",
  ].join(""),
);

const player = await build({
  entryPoints: ["src/studio/player.ts"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2022",
  platform: "browser",
  legalComments: "inline",
  define: { "import.meta.url": "location.href" },
});
const licenses = [
  "@jitl/quickjs-singlefile-browser-release-sync",
  "quickjs-emscripten-core",
  "dompurify",
]
  .map((p) => p + "\n" + readFileSync("node_modules/" + p + "/LICENSE", "utf8"))
  .join("\n\n");
const runtime = player.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const hash = createHash("sha256").update(runtime).digest("base64");
writeFileSync(
  "dist/play.html",
  [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'sha256-" +
      hash +
      "' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">",
    "<title>交互作品</title><style>body{margin:0;font:15px/1.6 system-ui,sans-serif}*{box-sizing:border-box}button,input,select,textarea{font:inherit}button{cursor:pointer}#notice{color:#943622;padding:16px;overflow-wrap:anywhere}#banner{font:12px/1.6 system-ui;color:#777;padding:14px 20px;text-align:center}</style>",
    '<style id="appStyle"></style></head><body><div id="demo"></div><p role="alert" id="notice" hidden></p><div id="banner">个人练习作品 · AI 辅助制作 · 模拟数据</div>',
    '<script type="application/json" id="project">null</script><script>',
    runtime,
    "</script><!--",
    licenses.replaceAll("--", "—"),
    "--></body></html>",
  ].join(""),
);
