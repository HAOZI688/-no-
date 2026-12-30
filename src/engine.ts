import type { StudioData } from "./studio/types";
import { current, interview } from "./studio/artifact";
import {
  angles,
  jdFocus,
  connection,
  evidence,
  label,
  options,
  personalizeMenu,
  type Angle,
} from "./experience";
import { activeProject, flowOf, type Project, type Flow } from "./projects";
export const examples = [
  "负责企业知识库问答，设计 RAG 检索评测、引用定位和无答案拒答策略。",
  "负责多模型 API 网关，设计模型路由、超时降级和单次调用成本对比。",
  "负责 AI 客服工单质检，设计违规话术识别、人工复核和申诉流程。",
  "负责 AI 客服知识库 RAG 问答，设计引用定位、无答案拒答与转人工流程。",
  "负责多模型 API 网关，设计供应商故障切换、价格对比和月度预算预警。",
  "负责 AI 短剧创作工具，设计剧本拆解、分镜批量生成、角色一致性校验与镜头编排。",
  "搭建企业 Agent 平台，支持工具调用、权限审批、异常恢复与任务执行日志。",
];
export type Profile = {
  name: string;
  contact: string;
  raw: string;
  sample?: boolean;
};
export const blank: Profile = { name: "", contact: "", raw: "" };
export const specs = {
  rag: {
    name: "知识库检索实验室",
    short: "知识库问答",
    tags: ["知识库", "引用", "检索", "RAG", "拒答", "溯源", "评测"],
    steps: ["输入有依据的问题", "查看引用原文", "试一次无依据提问"],
    pitch: "把检索结果和引用来源放在一起，演示证据不足时如何拒答。",
    why: "答案有内容却找不到依据时，用户如何判断可信度？",
    trade: "阈值过高会拒绝可答问题，过低会引用无关信息。",
    proof: "引用定位与无依据拒答",
    accent: "#227962",
  },
  routing: {
    name: "模型路由模拟器",
    short: "模型路由",
    tags: ["网关", "路由", "超时", "降级", "多模型", "API", "容灾", "异常重试"],
    steps: ["设置超时阈值", "模拟主模型超时", "对比切换前后的费用"],
    pitch: "让一次请求经历超时和降级，展示路由规则及单次成本。",
    why: "主模型超时后，何时切换比继续等待更合理？",
    trade: "更短的阈值减少等待，也会让更多请求落到备用模型。",
    proof: "超时降级与单次成本估算",
    accent: "#6755bb",
  },
  qa: {
    name: "工单复核工作台",
    short: "工单质检",
    tags: ["质检", "违规", "申诉", "工单", "复核", "话术", "审核"],
    steps: ["查看风险话术", "人工复核", "提交申诉并追踪处理"],
    pitch: "从违规识别到人工复核，保留每一次判断和申诉记录。",
    why: "如何区分违规承诺与对政策的正常解释？",
    trade: "规则越严格，人工复核的成本越高。",
    proof: "工单质检、人工复核与申诉",
    accent: "#b85e35",
  },
  handoff: {
    name: "客服转接助手",
    short: "智能客服",
    tags: [
      "转人工",
      "人工客服",
      "客服",
      "拒答",
      "机器人",
      "自助问答",
      "移交",
      "转接",
    ],
    steps: ["发起咨询", "触发无依据拒答", "携带摘要转人工"],
    pitch: "让无法回答的问题带着上下文进入人工队列。",
    why: "拒答之后，怎样减少用户再次说明问题的负担？",
    trade: "摘要过短会丢失上下文，过长可能暴露无关信息。",
    proof: "客服拒答与携带上下文转人工",
    accent: "#217f99",
  },
  budget: {
    name: "供应商预算看板",
    short: "模型预算",
    tags: [
      "预算",
      "预警",
      "比价",
      "报价",
      "供应商",
      "月度",
      "价格对比",
      "计费",
      "成本管理",
    ],
    steps: ["改变月调用量", "调整预算红线", "切换供应商并查看预警"],
    pitch: "在同一用量下比较供应商，查看月度预算何时触发预警。",
    why: "最便宜的供应商出现故障时，如何判断替代方案是否超支？",
    trade: "低单价与冗余保障需要同时考虑，不能单看报价。",
    proof: "月度成本比较与预算预警",
    accent: "#35705b",
  },
  film: {
    name: "分镜编排台",
    short: "AI 视频创作",
    tags: [
      "视频",
      "短剧",
      "剧本",
      "镜头",
      "分镜",
      "剪辑",
      "角色",
      "漫剧",
      "AIGC",
      "多媒体",
    ],
    steps: ["按段落拆分剧本", "调整镜头顺序", "检查角色一致性"],
    pitch: "把剧本拆成镜头，发现并修复跨镜头的角色差异。",
    why: "怎样避免批量调整分镜时破坏角色一致性？",
    trade: "统一角色设定会提升连贯性，也可能覆盖刻意安排的变化。",
    proof: "剧本拆分与跨镜头角色检查",
    accent: "#b95836",
  },
  agent: {
    name: "智能体权限沙盘",
    short: "Agent 编排",
    tags: [
      "Agent",
      "智能体",
      "工具调用",
      "审批",
      "权限",
      "执行日志",
      "MCP",
      "工作流",
    ],
    steps: ["发起工具任务", "选择批准或拒绝", "查看执行日志"],
    pitch: "拦截外部写入，在人工确认后模拟继续执行。",
    why: "哪些操作必须等待人工确认，用户拒绝后又该如何恢复？",
    trade: "逐项审批更可控，但也可能让高频任务效率下降。",
    proof: "智能体工具审批与异常恢复",
    accent: "#4358ae",
  },
  general: {
    name: "需求优先级实验室",
    short: "需求决策",
    tags: [
      "优先级",
      "产品规划",
      "需求分析",
      "用户研究",
      "数据分析",
      "用户反馈",
    ],
    steps: ["比较岗位任务", "调整价值和投入", "重排开发顺序"],
    pitch: "将岗位职责转成候选需求，演示在资源有限时如何决定优先级。",
    why: "如果只能保留一个需求，判断依据是什么？",
    trade: "评分便于对齐预期，仍需单独检查风险与依赖。",
    proof: "需求评估与优先级决策",
    accent: "#5570a1",
  },
};
export type Kind = keyof typeof specs;
export const kinds = Object.keys(specs) as Kind[];
export const groups = [
  "个人简介",
  "工作经历",
  "相关经历",
  "项目经历",
  "教育背景",
  "专业技能",
  "其他信息",
];
export function groupLines(lines: string[]) {
  let group = "相关经历";
  const headers: Record<string, string> = {
    自我评价: "个人简介",
    个人优势: "个人简介",
    职业概要: "个人简介",
    个人总结: "个人简介",
    工作经验: "工作经历",
    实习经历: "工作经历",
    任职经历: "工作经历",
    项目经验: "项目经历",
    项目实践: "项目经历",
    项目作品: "项目经历",
    教育经历: "教育背景",
    教育背景与荣誉: "教育背景",
    教育及荣誉: "教育背景",
    学历: "教育背景",
    专业能力: "专业技能",
    技能: "专业技能",
    技能清单: "专业技能",
    个人技能: "专业技能",
    证书: "其他信息",
    技能特长: "专业技能",
  };
  return lines.map((raw) => {
    const key = raw.replace(/[：:：#\s【】]/g, "");
    // A portfolio exercise reimported from an OfferLab resume is not work history.
    if (/^个人作品\s*·/.test(raw)) group = "其他信息";
    const section = groups.includes(key)
      ? key
      : Object.hasOwn(headers, key)
        ? headers[key]
        : undefined;
    if (section) {
      group = section;
      return { group, heading: true };
    }
    // Many single-page CVs start directly with an employer, role and a date range.
    // Keep that role and its following project descriptions together.
    if (
      group === "相关经历" &&
      raw.length <= 110 &&
      /公司|经理|工程师|设计师|运营|研究员|负责人|总监|实习生|开发人员|顾问|专员/.test(
        raw,
      ) &&
      /(?:19|20)\d{2}[.年/-]\d{1,2}月?\s*(?:至|到|[–—~～-])\s*(?:今|现在|当前|(?:19|20)\d{2})/.test(
        raw,
      )
    )
      group = "工作经历";
    const category =
      /^(教育背景|教育经历|学历)[ ：:｜]|大学.+(学士|硕士|本科|博士)/.test(raw)
        ? "教育背景"
        : /^(技能|产品工具|专业技能|工具)[ ：:｜]/.test(raw)
          ? "专业技能"
          : /^(工作经历|实习经历)[ ：:｜]/.test(raw)
            ? "工作经历"
            : group;
    return { group: category, heading: false };
  });
}
export type Fact = {
  group: string;
  id: number;
  text: string;
  hit: string[];
  on: boolean;
  sim: number;
};
export type Job = {
  studio?: StudioData;
  project?: Project & { factId: number };
  design?: Flow;
  // undefined identifies V1 snapshots. null is an explicit exercise without a CV source.
  basisId?: number | null;

  parameters?: Limits;
  id: string;
  created: number;
  company: string;
  role: string;
  jd: string;
  profile: Profile;
  menu: Kind[];
  kind: Kind;
  theme: string;
  notes: string[];
  facts: Fact[];
  semantic: boolean;
  verified: boolean;
  contribution: string;
  confirmed: boolean;
  answered: string[];
  q: string;
  accent: string;
};
export type Limits = { ms: number; thousands: number; ceiling: number };
export function limits(jd: string): Limits {
  const timeout = jd.match(
    /(?:超时|延迟|时延|阈值)[^0-9。；]{0,10}(\d+(?:\.\d+)?)\s*(ms|毫秒|秒|s)/i,
  );
  const budget = jd.match(/预算[^0-9。；]{0,8}(\d+)\s*元/);
  const monthly = jd.match(/月[^0-9。；]{0,8}(\d+)\s*万次/);
  const cap = (x: number, low: number, high: number, d: number) =>
    x >= low && x <= high ? x : d;
  return {
    ms: timeout
      ? cap(
          Math.round(
            +timeout[1] * (/^(ms|毫秒)$/i.test(timeout[2]) ? 1 : 1000),
          ),
          200,
          2600,
          800,
        )
      : 800,
    thousands: cap(Number(monthly?.[1]), 10, 200, 100),
    ceiling: cap(Number(budget?.[1]), 50, 1000, 400),
  };
}
export type Preview = {
  flow?: Flow;
  storyboard?: boolean;
  angle?: Angle;

  parameters?: Limits;
  name: string;
  role: string;
  kind: Kind;
  title: string;
  summary: string;
  contribution: string;
  accent: string;
  tasks: string[];
  verified: boolean;
};
export const parts = (s: string) =>
  s
    .split(/[。；;\n！]+/)
    .map((t) => t.trim().replace(/^[-•\d.、\s]+/, ""))
    .filter((t) => t.length >= 4);
export const includes = (a: string, b: string) =>
  a.toLowerCase().includes(b.toLowerCase());
export function choose(jd: string) {
  const text = jdFocus(jd);
  return kinds
    .map((k) => {
      const hits = specs[k].tags.filter((tag) => includes(text, tag));
      let score = hits.length;
      if (k === "handoff" && /转人工|转接|人工客服/.test(text)) score += 10;
      if (k === "budget" && /预算|月度|预警/.test(text)) score += 7;
      if (k === "qa" && /申诉|工单质检/.test(text)) score += 6;
      if (k === "routing" && /路由|降级/.test(text)) score += 4;
      if (k === "rag" && /知识库|RAG|检索/i.test(text)) score += 2;
      if (k === "film" && /分镜|剧本|漫剧/.test(text)) score += 5;
      return { k, score };
    })
    .sort((a, b) => b.score - a.score);
}
export function menuFor(jd: string) {
  const sorted = choose(jd)
    .filter((x) => x.score > 0)
    .map((x) => x.k);
  const main = sorted[0] || "general";
  const next: Record<Kind, Kind[]> = {
    rag: ["handoff", "agent"],
    handoff: ["rag", "qa"],
    routing: ["budget", "agent"],
    budget: ["routing", "general"],
    qa: ["handoff", "general"],
    film: ["agent", "general"],
    agent: ["rag", "general"],
    general: [],
  };
  return [...new Set<Kind>([main, ...sorted, ...next[main], "general"])].slice(
    0,
    3,
  );
}
export function titleOf(j: Job) {
  const version = current(j);
  if (version) return version.app.title;
  const e = evidence(j);
  return (
    j.theme.trim() ||
    flowOf(j)?.title ||
    specs[j.kind].name + (e ? " · " + angles[e.angle].name : "")
  );
}
export function splitFacts(raw: string) {
  return raw
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 160);
}
export function parseProfile(raw: string): Profile {
  const lines = splitFacts(raw);
  const proposed =
    raw.match(/姓名[：:\s]+([\u4e00-\u9fa5·]{2,6})/)?.[1] ||
    lines[0]?.match(/^[\u4e00-\u9fa5·]{2,4}(?=\s|$|[|｜])/u)?.[0] ||
    "";
  const name =
    /^(个人简历|简历|工作经历|工作经验|个人简介|教育背景|项目经历|联系方式|个人信息|求职意向)$/.test(
      proposed,
    )
      ? ""
      : proposed;
  const contact = [
    raw.match(/(?<!\d)1[3-9]\d[- ]?\d{4}[- ]?\d{4}(?!\d)/)?.[0],
    raw.match(/[\w.+-]+@[\w.-]+\.[a-z]+/i)?.[0],
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    name,
    contact,
    raw: lines
      .filter(
        (x, i) =>
          x !== name &&
          x !== contact &&
          !(
            i === 0 &&
            name &&
            x.startsWith(name) &&
            /^(?:[\s|｜]+)(?:AI ?|高级|资深)?(?:产品经理|设计师|开发工程师|运营|研究员)$/.test(
              x.slice(name.length),
            )
          ) &&
          !(
            i < 4 &&
            contact &&
            /@|1[3-9]\d[- ]?\d{4}[- ]?\d{4}/.test(x) &&
            !/参与|主导|负责|设计|搭建/.test(x)
          ),
      )
      .join("\n"),
  };
}
export const lineHits = (text: string, jd: string, kind: Kind) => {
  const bag = [
    ...new Set([
      ...specs[kind].tags,
      ...kinds.flatMap((k) => specs[k].tags),
      ...(jd.match(/[a-z][a-z0-9+#.-]{1,}/gi) || []),
      ...jd
        .split(/[^\u4e00-\u9fa5]+/)
        .flatMap((x) =>
          Array.from({ length: Math.max(0, x.length - 2) }, (_, i) =>
            x.slice(i, i + 3),
          ),
        ),
    ]),
  ];
  return bag.filter((t) => includes(jd, t) && includes(text, t)).slice(0, 6);
};
export function construct(
  profile: Profile,
  jd: string,
  role: string,
  company: string,
  sim: number[] = [],
  choice?: Kind,
  asset?: Project,
): Job {
  const defaults = menuFor(jd);
  const lines = splitFacts(profile.raw),
    metadata = groupLines(lines);
  const facts = lines
    .map((text, id) => ({
      group: metadata[id].group,
      text,
      id,
      hit: lineHits(text, jd, choice || defaults[0]),
      sim: sim[id] || 0,
      on: false,
    }))
    .filter((f) => !metadata[f.id].heading);
  const project = asset
    ? { ...asset, factId: lines.indexOf(asset.raw) }
    : undefined;
  const scope = { facts, profile, jd, project };
  const menu = personalizeMenu(scope, defaults, choose(jd), true);
  const kind = choice || menu[0];
  const primary = options(scope, kind, true)[0];
  const score = (f: Fact) =>
    (primary?.id === f.id ? 50 : 0) +
    f.sim * 4 +
    f.hit.length * 0.25 +
    specs[kind].tags.filter((t) => includes(f.text, t)).length * 0.55;
  // Keep dated positions and their following bullets in the order the author supplied.
  // Only independent project snippets can be reordered without losing attribution.
  const order = [
    "相关经历",
    "工作经历",
    "项目经历",
    "个人简介",
    "教育背景",
    "专业技能",
    "其他信息",
  ];
  facts.sort(
    (a, b) =>
      order.indexOf(a.group) - order.indexOf(b.group) ||
      (a.group === "相关经历" ? score(b) - score(a) : 0) ||
      a.id - b.id,
  );
  const used: Record<string, number> = {};
  facts.forEach((f) => {
    const max =
      (
        {
          个人简介: 1,
          工作经历: 160,
          相关经历: 4,
          教育背景: 2,
          专业技能: 2,
          项目经历: 160,
          其他信息: 1,
        } as Record<string, number>
      )[f.group] || 2;
    used[f.group] = (used[f.group] || 0) + 1;
    f.on =
      used[f.group] <= max &&
      !/^(?:电话|手机|邮箱|姓名|简历|个人简历|求职意向)[：:\s]/.test(f.text) &&
      !/@|1[3-9]\d[- ]?\d{4}[- ]?\d{4}/.test(f.text);
  });
  return {
    project,
    basisId: project
      ? (options(scope, kind).find((e) => e.id === project.factId)?.id ?? null)
      : (options(scope, kind)[0]?.id ?? null),
    parameters: limits(jd),
    id: crypto.randomUUID(),
    created: Date.now(),
    company,
    role: role.trim() || "AI 产品经理",
    jd,
    profile: { ...profile },
    menu,
    kind,
    theme: "",
    notes: [],
    facts,
    semantic: sim.length > 0,
    verified: false,
    confirmed: false,
    contribution: "",
    answered: [],
    q: "",
    accent: "",
  };
}
export const hasClaim = (j: Job) =>
  j.verified && j.confirmed && !!j.contribution.trim();
export const unsafeClaim = (s: string) =>
  /上线|实习|独立开发|投产|生产环境|真实用户|营收|增长|收益|节省|降低|%|％|公司业绩|服务了|落地|商用|实测提升|主导开发/.test(
    s,
  );
export function tasksOf(j: Job) {
  const chunks = j.jd
    .split(/[。；;\n，,、]/)
    .map((s) =>
      s
        .replace(
          /^(?:核心职责|岗位职责|工作职责|岗位要求|任职要求|负责|参与|设计|具备|需要|支持|完成|[0-9.、：:\s])+/g,
          "",
        )
        .trim(),
    )
    .filter(
      (x) =>
        x.length >= 3 &&
        x.length < 70 &&
        !/@|\d{8}|\bhttp|招聘|薪资|学历/.test(x),
    );
  return [...new Set([...chunks, ...specs[j.kind].steps])].slice(0, 3);
}
export function previewOf(j: Job): Preview {
  const e = evidence(j);
  return {
    flow: flowOf(j),
    storyboard:
      !!activeProject(j) &&
      j.kind === "agent" &&
      e?.angle === "content" &&
      !j.design,
    angle: e?.angle,
    parameters:
      j.kind === "routing" || j.kind === "budget" ? j.parameters : undefined,
    name: j.profile.name || "作品作者",
    role: j.role,
    kind: j.kind,
    title: titleOf(j),
    summary:
      specs[j.kind].pitch +
      (j.design?.problem || (e ? connection(j.kind, e.angle) : "")),
    contribution: hasClaim(j) ? j.contribution : "",
    accent: j.accent,
    verified: j.verified,
    tasks: j.kind === "general" ? tasksOf(j) : [],
  };
}
export const questions = (j: Job) => {
  const version = current(j);
  if (version) return interview(j, version);
  const e = evidence(j),
    story = e ? angles[e.angle] : null;
  const p = activeProject(j),
    flow = flowOf(j);
  if (p && flow)
    return [
      "你在「" +
        p.title +
        "」中亲自做了哪些事？" +
        (p.decision
          ? "为什么做出这个判断？请结合「" +
            p.decision.slice(0, 80) +
            "」来讲。"
          : "当时有哪些可选方案？"),
      "现场演示「" + flow.risk + "」。如何处理异常，为什么不能直接交付？",
      "新方案的验收方式是「" +
        flow.measure +
        "」。" +
        (p.result
          ? "你原项目的证据「" +
            p.result.slice(0, 80) +
            "」能证明什么，哪些仍需重新验证？"
          : "原项目尚未补充效果依据，怎样补充验证？"),
      ...(j.q ? [j.q] : []),
    ];
  if (j.basisId === undefined)
    return [
      specs[j.kind].why,
      "请现场演示“" +
        specs[j.kind].steps[1] +
        "”。如果输入变化，哪些结果应该跟着变？",
      "这份作品里，哪些决策由你负责？哪些功能使用了模拟数据？",
      ...(j.q ? [j.q] : []),
    ];
  return [
    e
      ? "原简历提到「" +
        e.terms.join("、") +
        "」。其中你具体负责什么？哪些结果有记录，哪些只能作为假设？"
      : "请先讲清「" +
        specs[j.kind].short +
        "」的练习范围。还需要什么证据才能证明实际效果？",
    "请现场演示“" +
      specs[j.kind].steps[1] +
      "”。如果输入变化，哪些结果应该跟着变？",
    story ? story.question + " 请区分原有经历和本次模拟。" : specs[j.kind].why,
    ...(j.q ? [j.q] : []),
  ];
};
export function resume(j: Job) {
  const selected = j.facts.filter((f) => f.on);
  const e = evidence(j),
    flow = flowOf(j);
  const sections: { title: string; lines: string[] }[] = [];
  for (const title of groups) {
    const lines = selected
      .filter((f) => (f.group || "相关经历") === title && f.text.trim())
      .map((f) => f.text.trim());
    if (lines.length) sections.push({ title, lines });
  }
  const version = current(j);
  if (hasClaim(j) && version)
    sections.push({
      title: "个人作品 · " + version.app.title,
      lines: [
        j.contribution.trim(),
        "模拟作品，AI 辅助制作。" + version.app.summary,
      ],
    });
  else if (hasClaim(j))
    sections.push({
      title: "个人作品 · " + titleOf(j),
      lines: [
        j.contribution.trim(),
        flow
          ? label(j) +
            "，使用模拟数据，AI 辅助制作。演示异常复核与恢复，验收方式为「" +
            flow.measure +
            "」。"
          : "在交互原型中演示" +
            specs[j.kind].proof +
            (e ? "，并可" + angles[e.angle].task : "。") +
            (j.basisId === undefined ? "" : label(j) + "，") +
            "使用模拟数据，AI 辅助制作。",
      ],
    });
  return {
    name: j.profile.name || "个人简历",
    subtitle: [j.role, j.profile.contact].filter(Boolean).join("  ·  "),
    sections,
  };
}
export async function request(op: string, body: any) {
  const res = await fetch("/api/" + op, {
    method: "POST",
    headers: { "x-offerlab": "local" },
    body: body instanceof Blob ? body : JSON.stringify(body),
  });
  if (!res.ok) {
    throw Error(
      (await res.json().catch(() => ({}))).error || "处理失败，请重试",
    );
  }
  return op === "print" ? res.blob() : res.json();
}
