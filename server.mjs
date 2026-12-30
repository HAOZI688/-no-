import { provider } from "./native/provider.mjs";
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { chromium } from "playwright-core";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT || 4868);
const types = {
  "/": "text/html",
  "/play.html": "text/html",
  "/style.css": "text/css",
  "/main.js": "text/javascript",
  "/share.js": "text/javascript",
};
let active = 0;
const runner = (prog, args, bytes, timeout = 35000) =>
  new Promise((resolve, reject) => {
    const child = execFile(
      prog,
      args,
      { timeout, maxBuffer: 1024 * 1024 },
      (err, out) =>
        err
          ? reject(new Error("本地处理未完成，请检查文件或稍后重试"))
          : resolve(out.trim()),
    );
    child.stdin.on("error", () => {});
    child.stdin.end(bytes);
  });
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
async function pdf({ name, subtitle, sections }) {
  if (!Array.isArray(sections) || sections.length > 16)
    throw Error("请检查简历");
  const html =
    '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>@page{size:A4;margin:16mm 17mm}body{font:11pt/1.75 "Heiti SC",sans-serif;color:#20262b;overflow-wrap:anywhere}header{border-bottom:2px solid #161f28;padding-bottom:16px}h1{font-size:24pt;margin:0 0 3px}p{margin:3px 0 7px;white-space:pre-wrap;break-inside:avoid}h2{margin:18px 0 6px;font-size:13pt;break-after:avoid;color:#a64018;border-left:4px solid #ef733f;padding-left:10px;line-height:1.28}</style><header><h1>' +
    escape(name) +
    "</h1>" +
    escape(subtitle) +
    "</header>" +
    sections
      .map(
        (s) =>
          "<h2>" +
          escape(s.title) +
          "</h2>" +
          s.lines.map((l) => "<p>" + escape(l) + "</p>").join(""),
      )
      .join("");
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ javaScriptEnabled: false });
    await p.setContent(html);
    return await p.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    });
  } finally {
    await b.close();
  }
}
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'",
  );
  const url = req.url.split("?")[0],
    host = req.headers.host;
  if (
    !["127.0.0.1:" + port, "localhost:" + port].includes(host) ||
    (req.headers.origin && req.headers.origin !== "http://" + host)
  ) {
    res.writeHead(403);
    return res.end();
  }
  const json = (x) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify(x));
  };
  if (req.method === "GET" && Object.hasOwn(types, url)) {
    if (url === "/play.html") {
      // The HTML pins its bundled renderer by hash. No access to the app origin.
      res.setHeader(
        "Content-Security-Policy",
        "sandbox allow-scripts; frame-ancestors 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'",
      );
    }
    res.setHeader("Content-Type", types[url] + "; charset=utf-8");
    return res.end(readFileSync("dist" + (url === "/" ? "/index.html" : url)));
  }
  if (url === "/api/status")
    return json({
      llm: existsSync(".runtime/qwen.gguf"),
      native: existsSync("build/reader"),
    });
  if (req.method !== "POST" || req.headers["x-offerlab"] !== "local") {
    res.writeHead(404);
    return res.end();
  }
  if (active >= 4) {
    res.statusCode = 429;
    return json({ error: "本机任务较多，稍后重试" });
  }
  active++;
  try {
    const op = url.split("/").pop(),
      parts = [];
    let n = 0;
    for await (const c of req) {
      n += c.length;
      if (n > (["ocr", "pdf"].includes(op) ? 12582912 : 196608))
        throw Error("文件过大");
      parts.push(c);
    }
    const bytes = Buffer.concat(parts);
    if (["ocr", "pdf", "semantic"].includes(op)) {
      if (op === "semantic") {
        const q = JSON.parse(bytes.toString());
        if (!Array.isArray(q) || q.length > 161)
          throw Error("段落数量超过限制");
      }
      const out = await runner("./build/reader", [op], bytes);
      return json(op === "semantic" ? JSON.parse(out) : { text: out });
    }
    if (op === "provider") {
      // Don't forward raw upstream bodies or parse errors containing credentials.
      let payload;
      try {
        payload = JSON.parse(bytes.toString());
      } catch {
        throw Error("第三方请求格式有误");
      }
      try {
        return json(await provider(payload || {}));
      } catch (error) {
        res.statusCode = 400;
        return json({
          error: /^[\u4e00-\u9fa5]/.test(error.message)
            ? error.message
            : "模型服务不可用，请检查设置。",
        });
      }
    }
    if (op === "coach") {
      const out = await runner(
        process.execPath,
        ["native/coach.mjs"],
        bytes,
        55000,
      );
      return json(JSON.parse(out));
    }
    if (op === "print") {
      const file = await pdf(JSON.parse(bytes.toString()));
      res.setHeader("Content-Type", "application/pdf");
      return res.end(file);
    }
    res.statusCode = 404;
    json({ error: "无此操作" });
  } catch (e) {
    res.statusCode = 400;
    json({ error: e.message.slice(0, 100) });
  } finally {
    active--;
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("OfferLab http://127.0.0.1:" + port),
);
