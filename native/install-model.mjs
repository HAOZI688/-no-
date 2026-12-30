import { createHash } from "node:crypto";
import { createReadStream, mkdirSync, existsSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
const file = ".runtime/qwen.gguf";
const src =
  "https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/50968a4468ef4233ed78cd7c3de230dd1d61a56b/Qwen3-0.6B-Q4_K_M.gguf";
const expected =
  "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a";
mkdirSync(".runtime", { recursive: true });
const present = existsSync(file);
if (!present)
  execFileSync("curl", ["-fL", "--retry", "2", src, "-o", file + ".part"], {
    stdio: "inherit",
  });
const hash = createHash("sha256");
for await (const data of createReadStream(present ? file : file + ".part"))
  hash.update(data);
if (hash.digest("hex") !== expected)
  throw new Error("模型不匹配，未安装。请检查下载是否完整。");
if (!present) renameSync(file + ".part", file);
console.log("Qwen3-0.6B Q4_K_M 本地文件校验通过");
