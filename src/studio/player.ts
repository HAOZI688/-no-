// This is the trusted renderer. Generated source runs in QuickJS, never in the host JS realm.
import createDOMPurify from "dompurify";
import variant from "@jitl/quickjs-singlefile-browser-release-sync";
import {
  newQuickJSWASMModuleFromVariant,
  shouldInterruptAfterDeadline,
} from "quickjs-emscripten-core";
import type { AppSource } from "./types";

const vm = newQuickJSWASMModuleFromVariant(variant);
const purifier = createDOMPurify(window);
const root = document.getElementById("demo")!;
const status = document.getElementById("notice")!;
const style = document.getElementById("appStyle")!;
const offline = JSON.parse(document.getElementById("project")!.textContent!);
let app: AppSource,
  token = "",
  state: unknown = null;
const tell = (kind: string, message = "") => {
  if (!offline)
    parent.postMessage(
      { protocol: "offerlab-player", token, kind, message },
      "*",
    );
};
const allowed = [
  "article",
  "aside",
  "section",
  "button",
  "nav",
  "strong",
  "label",
  "b",
  "i",
  "em",
  "small",
  "span",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "ul",
  "ol",
  "li",
  "header",
  "footer",
  "main",
  "p",
  "div",
  "input",
  "select",
  "option",
  "textarea",
  "br",
  "hr",
  "pre",
  "code",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "progress",
  "meter",
  "mark",
  "details",
  "summary",
  "time",
  "output",
  "dl",
  "dt",
  "dd",
];
async function run(action: string | null) {
  try {
    const engine = await vm;
    const inputs: Record<string, string> = Object.create(null);
    root
      .querySelectorAll<HTMLInputElement>(
        "input[name],textarea[name],select[name]",
      )
      .forEach((el) => {
        if (el.type === "radio" && !el.checked) return;
        inputs[el.name] =
          el.type === "checkbox"
            ? el.checked
              ? "1"
              : "0"
            : el.value.slice(0, 3000);
      });
    const args = JSON.stringify([state, action, inputs]);
    const body =
      '(function(previous, action, fields) { "use strict";\n' +
      app.js +
      '\n;const nextState=action===null ? init() : update(previous,action,fields); if(!nextState || typeof nextState!=="object")throw Error("请返回状态对象");const markup=render(nextState);if(typeof markup!=="string")throw Error("render 应返回 HTML 字符串");return JSON.stringify([nextState,markup]);})(...JSON.parse(' +
      JSON.stringify(args) +
      "))";
    const value = engine.evalCode(body, {
      memoryLimitBytes: 12 * 1024 * 1024,
      maxStackSizeBytes: 512 * 1024,
      shouldInterrupt: shouldInterruptAfterDeadline(Date.now() + 120),
    });
    if (typeof value !== "string" || value.length > 180000)
      throw Error("画面数据过大或格式无效");
    const [next, markup] = JSON.parse(value);
    if (typeof markup !== "string" || !next || typeof next !== "object")
      throw Error("未得到有效界面");
    const fragment = purifier.sanitize(markup, {
      ALLOWED_TAGS: allowed,
      ALLOW_DATA_ATTR: false,
      ALLOW_ARIA_ATTR: true,
      // Action identifiers such as page:2 are opaque values, never URLs.
      ADD_URI_SAFE_ATTR: ["data-action"],
      ALLOWED_ATTR: [
        "class",
        "type",
        "value",
        "name",
        "data-action",
        "placeholder",
        "selected",
        "checked",
        "disabled",
        "min",
        "max",
        "step",
        "rows",
        "maxlength",
        "title",
        "readonly",
        "colspan",
        "open",
      ],
      RETURN_DOM_FRAGMENT: true,
    });
    if (!fragment) throw Error("没有可展示的页面");
    for (const el of fragment.querySelectorAll<HTMLInputElement>("input")) {
      if (
        ![
          "text",
          "search",
          "range",
          "number",
          "date",
          "time",
          "checkbox",
          "radio",
          "color",
        ].includes(el.type)
      )
        el.type = "text";
    }
    if (
      !fragment.textContent?.trim() ||
      fragment.querySelectorAll("*").length > 1800
    )
      throw Error("画面为空或节点太多");
    if (!fragment.querySelector("button[data-action]:not([disabled])"))
      throw Error("请保留一个可用的 data-action 按钮");
    const changed =
      state !== null && JSON.stringify(next) !== JSON.stringify(state);
    root.replaceChildren(fragment);
    state = next;
    status.hidden = true;
    tell(changed ? "used" : "ready", action ?? "");
  } catch (error) {
    const message = String((error as Error)?.message || "代码运行失败").slice(
      0,
      200,
    );
    status.textContent = "运行提示　" + message;
    status.hidden = false;
    tell("error", message);
  }
}
function start(data: AppSource) {
  app = data;
  document.title = data.title + " · 模拟作品";
  style.textContent = data.css;
  void run(null);
}
root.addEventListener("click", (e) => {
  const target = (e.target as HTMLElement)?.closest<HTMLButtonElement>(
    "button[data-action]",
  );
  if (target && !target.disabled && e.isTrusted)
    void run(target.dataset.action!);
});
if (offline) start(offline);
else
  window.addEventListener("message", (event) => {
    if (
      event.source !== parent ||
      !event.data?.token ||
      token ||
      event.data.protocol !== "offerlab-start"
    )
      return;
    token = event.data.token;
    start(event.data.app);
  });
