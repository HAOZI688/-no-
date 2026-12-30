import type { Job } from "../engine";
import type { AppSource, Revision } from "./types";
import { actionsOf } from "../experience";

export const current = (j: Job) => j.studio?.versions[j.studio.at];
export function eligible(j: Job) {
  const lines = j.profile.raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return j.facts
    .filter(
      (f) =>
        f.on &&
        ["工作经历", "相关经历", "项目经历"].includes(f.group) &&
        actionsOf(lines[f.id] || "") &&
        !/@|1[3-9]\d[- ]?\d{4}[- ]?\d{4}/.test(lines[f.id]),
    )
    .map((f) => ({ id: f.id, raw: lines[f.id] }));
}
export function source(j: Job, rev = current(j)) {
  return eligible(j).find((x) => x.id === rev?.sourceId)?.raw || "";
}
export function validate(j: Job, r: unknown): AppSource {
  if (!r || typeof r !== "object") throw Error("项目结构不完整");
  const a = r as AppSource;
  const str = (s: unknown, field: string, max: number) => {
    if (typeof s !== "string" || !s.trim() || s.length > max)
      throw Error(field + " 需填写且不能超过 " + max + " 字符");
    return s.trim();
  };
  if (!Array.isArray(a.steps) || a.steps.length < 2 || a.steps.length > 7)
    throw Error("需要 2 至 7 个演示步骤。");
  const app = {
    title: str(a.title, "标题", 44),
    summary: str(a.summary, "简介", 450),
    check: str(a.check, "验收方法", 380),
    question: str(a.question, "追问", 200),
    steps: a.steps.map((v) => str(v, "步骤", 160)),
    js: str(a.js, "app.js", 22000),
    css: str(a.css, "style.css", 8000),
  };
  const text = Object.values(app).flat().join("\n");
  if (
    /[\w.+-]+@[\w.-]+\.[a-z]+|(?:^|[^\d])1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?!\d)|(?:sk-|github_pat_|ghp_)[a-z0-9_-]{8,}|<script|https?:\/\//i.test(
      text,
    )
  )
    throw Error("作品含联系方式、疑似密钥、脚本标签或外链，请检查后再试。");
  if (/url\s*\(|@import|@font-face|\\|image-set\s*\(/i.test(app.css))
    throw Error("样式仅支持本地排版，不允许外链或转义资源");
  const privateTerms = [
    j.jd,
    j.company,
    j.profile.contact,
    ...j.profile.raw.split(/\n+/),
    j.project?.title,
    j.project?.background,
    j.project?.result,
    j.project?.decision,
    j.project?.role,
    ...j.answered,
  ];
  if (
    privateTerms.some(
      (v) => v && v.trim().length >= 6 && text.includes(v.trim()),
    )
  )
    throw Error("作品含私有材料原文，请替换成虚构业务信息");
  if (!app.js.includes("data-action"))
    throw Error("请用 data-action 按钮提供可操作的功能。");
  return app;
}
export function readModel(j: Job, answer: string) {
  let value: unknown;
  try {
    value = JSON.parse(
      answer
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, ""),
    );
  } catch {
    throw Error(
      "模型未返回完整的项目 JSON，请缩短需求或换用支持长输出的模型。",
    );
  }
  return validate(j, value);
}
export function modelPrompt(
  j: Job,
  rev: Revision,
  command: string,
  taskOnly = false,
) {
  const ref = source(j, rev),
    p = j.project?.factId === rev.sourceId ? j.project : null;
  return [
    taskOnly
      ? "仅根据本次需求，从零编写一个可运行的中文前端交互应用。项目源码和说明仅用虚构业务内容，删除个人信息。"
      : "请自由编写一个可运行的中文前端交互应用，按这次需求完整改造当前项目。可以突破现有布局和功能，保留未要求删除的功能。项目源码和说明会公开，请只使用虚构内容，禁止复制个人信息、履历原文和真实业绩。",
    "仅返回完整 JSON 对象 {title, summary, steps, check, question, js, css}。steps 为 2 到 7 条中文操作路径的字符串数组，其余值为字符串。check 为验收方式，question 为面试追问，说明须与源码一致。",
    "js 为独立 QuickJS 程序，写三个同步函数 init() 返回 JSON 状态对象，render(s) 返回 HTML 字符串，update(s, action, fields) 根据动作返回新状态对象。只能使用纯 JS。没有 DOM、网络、外部库、模块、定时器或宿主对象。不写脚本标签、图片、事件属性、链接或表单。使用 button data-action 触发动作，fields 为所有具名 input、select、textarea 当前值的字符串映射，复选框值为 1 或 0。每个画面保留可用按钮，避免拼接未转义的输入。样式放 css 字段，使用 class 和普通 CSS，不用内联样式。包含模拟数据、可见状态变化、异常处理，适配手机。JS 尽量少于 6000 字符。",
    ...(taskOnly
      ? []
      : [
          "当前项目\n" + JSON.stringify(rev.app),
          "仅作背景的过往经历\n" +
            (ref.slice(0, 350) || "无，做独立练习") +
            (p
              ? "\n职责 " +
                p.role.slice(0, 200) +
                "\n决策 " +
                p.decision.slice(0, 200)
              : ""),
        ]),
    "本次需求\n" + command,
  ].join("\n\n");
}
export function interview(j: Job, revision: Revision) {
  const a = revision.app;
  return [
    source(j, revision)
      ? "原项目中哪项决策能迁移到「" + a.title + "」？原有资料能证明哪些结果？"
      : "这个练习需要补充什么证据，才能用于真实业务？",
    a.question,
    "请现场演示「" +
      a.steps.at(-1) +
      "」。输入变化时，你预期哪些结果会改变？如果结果不符，怎么排查？",
  ];
}
export function details(j: Job, r: Revision) {
  const a = r.app;
  return (
    "## 作品方案 · 模拟项目\n\n" +
    a.title +
    "\n\n" +
    a.summary +
    "\n\n## 演示路径\n\n" +
    a.steps.map((s, i) => i + 1 + ". " + s).join("\n") +
    "\n\n## 验收方法\n\n" +
    a.check +
    "\n\n## 个人复盘 · 仅自己查看\n\n" +
    (source(j, r) || "未引用经历，单独练习。") +
    "\n\n## 讲解参考\n\n" +
    (source(j, r)
      ? "先结合上面的经历，说明自己当时承担了什么工作，以及哪些做法可以沿用。\n\n"
      : "本次为独立练习。") +
    "围绕「" +
    a.title +
    "」，我会先演示「" +
    a.steps[0] +
    "」，再展示「" +
    a.steps.at(-1) +
    "」。我会逐项核对结果，确认" +
    a.check.replace(/[。.!！]+$/, "") +
    "。这些数据只用于演示。"
  );
}
