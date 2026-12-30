import type { Job, Kind } from "./engine";
import { angles, connection, evidence, type Angle } from "./experience";

export type Project = {
  id: string;
  title: string;
  raw: string;
  background: string;
  role: string;
  decision: string;
  result: string;
};
export const prompts = [
  [
    "background",
    "业务背景",
    "当时谁遇到了什么具体问题？原来的处理方式为何不够好？",
  ],
  ["role", "本人职责", "你亲自负责哪一步？交付了什么？哪些工作由其他人完成？"],
  ["decision", "关键决策", "你比较过哪些方案？最后选了哪一个，放弃了什么？"],
  [
    "result",
    "结果与依据",
    "结果如何核实？可以填验收记录、用户反馈或数据口径，没有依据可留空。",
  ],
] as const;
export const blankProject = (raw = ""): Project => ({
  id: crypto.randomUUID(),
  title: raw
    .split(/[｜|：:，。]/)[0]
    .trim()
    .slice(0, 26),
  raw,
  background: "",
  role: "",
  decision: "",
  result: "",
});
export function recordOf(p: Project) {
  return prompts
    .map(([k, label]) => label + "　" + (p[k].trim() || "未提供"))
    .join("\n");
}
export function activeProject(j: Job) {
  const p = j.project;
  return p && evidence(j)?.id === p.factId ? p : undefined;
}

// Only an approved scenario is shared. Project notes stay in the job snapshot.
export const flowFields = {
  title: "方案名称",
  problem: "要解决的问题",
  input: "任务输入",
  process: "处理步骤",
  risk: "异常情形",
  recovery: "纠正方式",
  output: "交付内容",
  measure: "验收方法",
};
export type Flow = Record<keyof typeof flowFields, string>;
export const fields = Object.keys(flowFields) as (keyof Flow)[];
export function checkFlow(data: unknown) {
  if (!data || typeof data !== "object") throw Error("方案格式异常");
  const f = {} as Flow;
  for (const k of fields) {
    const v = (data as Flow)[k];
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > (k === "title" ? 50 : 180) ||
      /[<>\u0000-\u001f]|@|https?:|1[3-9]\d{9}|sk-[a-z0-9_-]{8,}|已上线|实际营收|真实业绩/i.test(
        v,
      )
    )
      throw Error("请检查「" + flowFields[k] + "」的内容、长度或敏感信息");
    f[k] = v.trim();
  }
  return f;
}
export function parseFlow(text: string) {
  let object: unknown;
  try {
    object = JSON.parse(
      text
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, ""),
    );
  } catch {
    throw Error("模型没有返回完整 JSON，原方案未变。可以手动编辑。");
  }
  return checkFlow(object);
}
const domains: Record<Angle, [string, string, string, string]> = {
  content: [
    "分镜素材",
    "整理剧本和角色设定",
    "镜头服装与设定不符",
    "锁定已通过的镜头，只重做异常镜头",
  ],
  cost: [
    "供应商报价",
    "核对调用量与单价",
    "供应商计费单位不一致",
    "统一用量单位并重新核算",
  ],
  service: [
    "客服工单",
    "归纳问题和处理时限",
    "转接记录缺少原始诉求",
    "补齐上下文，退回人工复核",
  ],
  reliability: [
    "模型请求",
    "读取超时和调用日志",
    "备用通道也超时",
    "停止重复调用并保留恢复点",
  ],
  quality: [
    "知识库回答",
    "收集问题和对应来源",
    "引用内容无法支撑回答",
    "标记为无依据，交给人工确认",
  ],
  control: [
    "工具调用",
    "识别所需权限和范围",
    "工具请求越过授权范围",
    "缩小授权范围并提交复核",
  ],
  research: [
    "访谈记录",
    "归纳任务和用户分组",
    "两组样本的熟练度不同",
    "按熟练度分层重新抽样",
  ],
};
const targets: Record<Kind, [string, string, string, string]> = {
  agent: [
    "多智能体工作台",
    "规划智能体拆解任务，执行智能体生成候选结果，审核智能体拦截异常",
    "经人工授权的任务清单与执行日志",
    "拒绝后不执行后续操作，修正后仅恢复受影响的任务",
  ],
  routing: [
    "路由决策台",
    "按风险选模型，模拟主通道超时并选择备用路径",
    "主备选择、超时原因与调用明细",
    "检查重试是否有上限，核对切换前后费用",
  ],
  budget: [
    "预算评审台",
    "按供应商估算用量和费用，检查超支风险",
    "含异常消耗的模拟账单与预警",
    "对照明细重算总额，标出超支来源",
  ],
  film: [
    "制作排期台",
    "拆分场次，检查依赖和角色连续性",
    "经复核的镜头排期与版本记录",
    "核对修正前后的镜头，确保未动正常版本",
  ],
  rag: [
    "检索核对台",
    "检索原始资料，核对来源，不足时拒答",
    "可追踪引文的回答和待补资料",
    "抽查回答与来源是否一致，无依据时停止输出",
  ],
  qa: [
    "质检复核台",
    "标记异常，提交复核并允许申诉",
    "判定和申诉复核记录",
    "复查撤销原因及最终处置是否完整",
  ],
  handoff: [
    "人工协作台",
    "尝试自助处理，不能解决时带摘要转接",
    "转交摘要和后续处理记录",
    "核实人工接手时是否有足够上下文",
  ],
  general: [
    "优先级评审台",
    "按影响和投入排序，标出依赖项",
    "带有取舍说明的需求清单",
    "检查异常处理前后优先级是否合理",
  ],
};
export function defaultFlow(j: Job): Flow | undefined {
  const e = evidence(j);
  if (!activeProject(j) || !e) return;
  const [domain, input, risk, recovery] = domains[e.angle],
    [name, process, output, measure] = targets[j.kind];
  return {
    title: domain + name,
    problem: connection(j.kind, e.angle),
    input,
    process,
    risk,
    recovery,
    output,
    measure,
  };
}
export function isDefault(j: Job, flow: Flow) {
  const original = defaultFlow(j);
  return !!original && fields.every((k) => original[k] === flow[k]);
}
export function flowOf(j: Job) {
  const local = defaultFlow(j);
  return local ? j.design || local : undefined;
}
export function talkTrack(p: Project, f: Flow) {
  const sentence = (s: string) => s.trim().replace(/[。！？]+$/, "");
  return [
    "之前的「" + p.title + "」里，" + sentence(p.role) + "。",
    p.decision.trim() ? "当时的考虑是「" + sentence(p.decision) + "」。" : "",
    p.result.trim()
      ? "关于原项目的结果，我能确认的是「" + sentence(p.result) + "」。"
      : "原项目的效果还需要补充证据。",
    "针对这次岗位，我用模拟数据演练了「" + f.title + "」。",
    "如果出现「" +
      sentence(f.risk) +
      "」，流程会暂停交付。我的处理思路是" +
      sentence(f.recovery) +
      "。",
    "验收时，我会核对「" +
      sentence(f.measure) +
      "」。这是新方案的验证思路，无法据此推断线上效果。",
  ].join("");
}
export const flowSteps = ["运行项目流程", "退回并修正异常", "复核通过并交付"];
export function privatePlan(j: Job) {
  const f = flowOf(j),
    p = activeProject(j),
    e = evidence(j);
  if (!f || !p || !e) return "";
  return (
    "\n\n## 项目复盘 · 仅本人查看\n\n" +
    p.title +
    "\n\n" +
    recordOf(p) +
    "\n\n## 产品方案 · 模拟作品\n\n" +
    fields.map((k) => "**" + flowFields[k] + "**　" + f[k]).join("\n\n") +
    "\n\n## 面试讲解顺序\n\n先说明原项目的职责和证据，再介绍新岗位的练习目标。" +
    f.problem +
    " 现场演示「" +
    f.risk +
    "」，展示如何" +
    f.recovery +
    "。最后说明验收方式和局限。" +
    angles[e.angle].trade +
    "\n\n## 讲解参考稿 · 请按事实核对\n\n" +
    talkTrack(p, f)
  );
}
