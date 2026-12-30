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
