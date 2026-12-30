import { build } from "esbuild";
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("build", { recursive: true });
mkdirSync("dist", { recursive: true });
execFileSync("swiftc", ["native/Reader.swift", "-o", "build/reader"], {
  env: { ...process.env, MACOSX_DEPLOYMENT_TARGET: "26.0" },
});
for (const name of ["main", "share"])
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
