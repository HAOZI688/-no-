import JSZip from "jszip";
import type { AppSource } from "./types";
const placeholder =
  '<script type="application/json" id="project">null</script>';
async function template() {
  const result = await fetch("/play.html");
  const text = await result.text();
  if (!result.ok || !text.includes(placeholder))
    throw Error("缺少独立运行环境，请重新构建");
  return text;
}
function compose(shell: string, app: AppSource) {
  return shell.replace(placeholder, () =>
    placeholder.replace("null", () =>
      JSON.stringify(app).replaceAll("<", "\\u003c"),
    ),
  );
}
export async function standalone(app: AppSource) {
  return compose(await template(), app);
}
const buildSource =
  'import fs from "node:fs";\nimport {fileURLToPath} from "node:url";\nprocess.chdir(fileURLToPath(new URL(".",import.meta.url)));\nconst read=file=>fs.readFileSync(file,"utf8");\nconst app={...JSON.parse(read("project.json")),js:read("app.js"),css:read("style.css")};\nconst marker=\'<script type="application/json" id="project">null</script>\';\nfs.writeFileSync("offerlab.json",JSON.stringify(app,null,2));\nfs.writeFileSync("index.html",read("engine.html").replace(marker,()=>marker.replace("null",()=>JSON.stringify(app).replaceAll("<","\\\\u003c"))));\n';
export async function sourceZip(app: AppSource) {
  const z = new JSZip(),
    shell = await template();
  const { js, css, ...doc } = app;
  z.file("offerlab.json", JSON.stringify(app, null, 2));
  z.file("app.js", js + "\n");
  z.file("style.css", css + "\n");
  z.file("project.json", JSON.stringify(doc, null, 2));
  z.file("index.html", compose(shell, app));
  z.file("engine.html", shell);
  z.file("build.mjs", buildSource);
  z.file(
    "README.md",
    "# " +
      app.title +
      "\n\n" +
      app.summary +
      "\n\n双击 index.html 即可离线运行。offerlab.json 是导出时的完整快照，可以在项目工作室点击「导入 JSON」重新打开。可编辑 app.js、style.css、project.json，再用 Node.js 22 运行 node build.mjs 重新生成 index.html，无需安装依赖。\n\napp.js 在内置 QuickJS 环境中运行。init() 返回初始对象，render(state) 返回界面 HTML 字符串，update(state, action, fields) 返回新状态。按钮使用 data-action，输入框使用 name。运行环境不提供网络或 DOM，刷新会重置模拟数据。引擎第三方许可见 engine.html 末尾。\n\n## 体验路径\n\n" +
      doc.steps.join(" → ") +
      "\n\n仅为个人模拟作品，AI 辅助制作。",
  );
  return z.generateAsync({ type: "blob", compression: "DEFLATE" });
}
