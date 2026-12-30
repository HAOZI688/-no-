import type { Job, Kind } from "./engine";

// This catalogue contains only fictional cases. No text from a CV enters the public model.
export const angles = {
  reliability: {
    name: "重试与恢复",
    task: "调节重试次数，比较恢复概率和最坏等待时间。",
    question: "多等一次重试，值得多长的等待？",
    metric: "恢复概率",
    trade: "延长重试可减少请求失败，也会占用用户的等待时间。",
  },
  cost: {
    name: "成本上限",
    task: "改变高价通道的流量比例，观察何时触及支出上限。",
    question: "成本触及上限时，哪些请求仍应保留在高价通道？",
    metric: "支出上限",
    trade: "压低高价通道的流量可以省钱，也可能牺牲关键任务的质量。",
  },
  service: {
    name: "人工承接能力",
    task: "调节人工处理比例，查看当日坐席能否消化新增任务。",
    question: "转交的任务超出坐席容量时，先处理哪一类？",
    metric: "待处理量",
    trade: "更多人工介入会减少误判，但也会延长队列。",
  },
  content: {
    name: "批量返工",
    task: "调整一次提交的素材数量，对比整批重做和仅重做失败项。",
    question: "批量任务中部分素材失败时，如何避免误改已通过的内容？",
    metric: "返工量",
    trade: "按失败项重做节省处理量，同时要求准确追踪素材版本。",
  },
  quality: {
    name: "答案抽检",
    task: "改变抽检比例，估算每日人工评测的工时。",
    question: "哪些低频但高风险的问题不适合只做随机抽检？",
    metric: "评测工时",
    trade: "随机抽样节省时间，但可能遗漏罕见错误。",
  },
  control: {
    name: "审批边界",
    task: "改变风险等级，检查哪些请求必须等待人工授权。",
    question: "审批太频繁时，哪些低风险操作可以自动通过？",
    metric: "审批范围",
    trade: "收紧权限能减少越权，但会增加等待。",
  },
  research: {
    name: "验证方案",
    task: "用两组模拟样本比较任务完成率，并检查差异是否值得继续验证。",
    question: "如何排除两组用户熟练度不同造成的偏差？",
    metric: "任务完成率",
    trade: "完成率可以反映任务是否顺利，仍需访谈解释放弃原因。",
  },
} as const;
export type Angle = keyof typeof angles;
const terms: Record<Angle, RegExp> = {
  reliability:
    /模型网关|网关|路由|超时|熔断|重试|故障|容灾|降级|限流|稳定性|可用率|调度|延迟|SLA|并发/gi,
  cost: /计费|账单|对账|核算|预算|结算|定价|价格|报价|成本|毛利|费率|支出|调价|比价/gi,
  service:
    /客服|工单|客户服务|售后|话术|投诉|申诉|转人工|坐席|质检|客诉|咨询接待/gi,
  content:
    /视频|漫剧|分镜|创作|短剧|素材|剪辑|成片|剧本|批量生成|社媒|内容运营|创作者|图像生成|多媒体/gi,
  quality:
    /RAG\b|知识库|召回|检索|问答|评测|评估集|拒答|抽检|引用|向量数据库|语料|标注|命中率/gi,
  control:
    /审批|权限|授权|工作流|智能体|Agent\b|审计|工具调用|操作日志|MCP\b|风险分级/gi,
  research:
    /用户访谈|需求访谈|访谈|可用性测试|用户研究|数据分析|转化率|漏斗|优先级|A\/B\s*测试|问卷|用户调研|用户反馈/gi,
};
const core: Record<Kind, RegExp> = {
  routing: /路由|网关|超时|降级|容灾|故障恢复|限流|重试/i,
  budget: /预算|对账|计费|核算|结算|报价|成本管理|比价|价格对比|定价|月度预警/i,
  qa: /工单|质检|违规|话术|申诉|复核/i,
  handoff:
    /转人工|上下文移交|人工客服|客服机器人|客服转接|移交人工|机器人客服/i,
  rag: /知识库|RAG\b|检索|拒答|问答|引用定位|召回/i,
  agent: /智能体|Agent\b|工具调用|工作流|MCP\b|审批|权限/i,
  film: /视频|素材|剧本|角色一致性|漫剧|分镜|短剧|剪辑/i,
  general: /需求分析|用户研究|优先级|数据分析|需求排序|访谈|用户反馈/i,
};
const order: Record<Kind, Angle[]> = {
  routing: [
    "reliability",
    "cost",
    "content",
    "service",
    "control",
    "quality",
    "research",
  ],
  budget: ["cost", "reliability", "content", "research", "service"],
  qa: ["service", "control", "quality", "research"],
  handoff: ["service", "quality", "control", "research"],
  rag: ["quality", "service", "control", "research", "content"],
  agent: [
    "control",
    "service",
    "reliability",
    "content",
    "quality",
    "cost",
    "research",
  ],
  film: ["content", "cost", "reliability", "control", "quality", "research"],
  general: [
    "research",
    "content",
    "cost",
    "control",
    "quality",
    "service",
    "reliability",
  ],
};
const action =
  /参与|设计|负责|维护|负责过|实现|制定|制作|构建|分析|搭建|交付|接入|管理|整理|跟进|处理|推动|解决|开发|规划|梳理|优化|改进|审核|执行|测试|完成|主导|组织|编写|访谈|调研|测算|绘制|运营|接待|落地|上线|复盘|支持|改造|排查|协助|验证|实施|设计过|built|designed|managed|implemented/i;
const negative =
  /没有|尚未|未曾|从未|未参与|不曾|并未|没做|不懂|未实际|不具备|并无|未负责|未做|未接触|不会|不熟|仅学习|未设计|未开发|未使用|未从事|有待学习|缺少|暂无|无.{0,12}经验|不涉及|不了解|未掌握|不负责|培训课程|计划学习|学习中|希望|想要|意向|准备|拟开展|计划做|仅了解|只了解|待补充|预计|TODO|no experience/i;
const evidenceGroups = ["相关经历", "工作经历", "项目经历"];
export const jdFocus = (jd: string) =>
  jd.replace(/(?:不要求|不涉及|无需|无须|不限|不负责)[^，,。；\n]*/g, "");
export const actionsOf = (s: string) =>
  s
    .split(/[。；;！\n]/)
    .filter((v) => !negative.test(v) && action.test(v))
    .join("。");
export type Evidence = {
  id: number;
  raw: string;
  angle: Angle;
  terms: string[];
  direct: boolean;
  score: number;
};
type Source = Pick<Job, "facts" | "jd" | "profile" | "project">;
export function options(job: Source, k: Kind, includeHidden = false) {
  const source = job.profile.raw
    .split(/\n+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const jd = jdFocus(job.jd);
  const candidates: Evidence[] = [];
  for (const f of job.facts) {
    if (
      (!includeHidden && !f.on) ||
      !evidenceGroups.includes(f.group) ||
      !f.text.trim()
    )
      continue;
    const raw = source[f.id] || "";
    if (
      !raw ||
      /@|1[3-9]\d{9}|^技能|^专业技能|^求职意向|^课程练习|^岗位职责|^任职要求|^课程|^学习|^擅长|^熟悉|^了解|^掌握/.test(
        raw,
      ) ||
      raw === job.jd.trim()
    )
      continue;
    const attached = job.project?.factId === f.id ? job.project : undefined;
    const text = actionsOf(
      attached ? [raw, attached.role, attached.decision].join("\n") : raw,
    );
    if (!text) continue;
    const direct = core[k].test(text) && core[k].test(jd);
    const picks = order[k]
      .map((angle, i) => {
        const hits = [...new Set(text.match(terms[angle]) || [])];
        const overlap = hits.filter((t) =>
          jd.toLowerCase().includes(t.toLowerCase()),
        );
        const weight = hits.length
          ? Math.min(4, hits.length) * 2 +
            Math.min(overlap.length, 4) * 2 +
            (i === 0 ? 2 : 0)
          : 0;
        return { angle, hits, weight };
      })
      .sort((a, b) => b.weight - a.weight);
    const best = picks[0];
    if (!best.weight) continue;
    // A transferable example is an analogy, never proof of having held the target role.
    if (k === "general" && !direct && !best.hits.some((t) => jd.includes(t)))
      continue;
    candidates.push({
      id: f.id,
      raw,
      angle: best.angle,
      terms: best.hits.slice(0, 4),
      direct,
      score:
        (attached ? 60 : 0) +
        (direct ? 30 : 0) +
        best.weight +
        Math.max(0, f.sim) * 2,
    });
  }
  return candidates.sort((a, b) => b.score - a.score || a.id - b.id);
}
export function evidence(j: Job) {
  if (j.basisId == null) return undefined;
  return options(j, j.kind).find((x) => x.id === j.basisId);
}
export function personalizeMenu(
  source: Source,
  defaults: Kind[],
  rank: { k: Kind; score: number }[],
  includeHidden = false,
) {
  const jd = jdFocus(source.jd);
  const primary = defaults[0];
  // Do not replace a single clear responsibility with an unrelated past job.
  const eligible = rank.filter((x) => x.score > 0 && core[x.k].test(jd));
  if (!eligible.some((x) => x.k === primary) || eligible.length < 2)
    return defaults;
  const scored = eligible
    .map(({ k, score }) => {
      const best = options(source, k, includeHidden)[0];
      return {
        k,
        n:
          Math.min(score, 14) +
          (best?.direct ? 12 + Math.min(4, (best.score - 30) / 3) : 0),
      };
    })
    .sort((a, b) => b.n - a.n);
  return [...new Set([...scored.map((x) => x.k), ...defaults])].slice(0, 3);
}
export function label(j: Job, e = evidence(j)) {
  return j.basisId === undefined
    ? "原版方案"
    : !e
      ? "补强练习"
      : e.direct
        ? "相关经历延伸"
        : "跨场景练习";
}
export function privateGuide(j: Job) {
  const e = evidence(j);
  return e
    ? label(j, e) +
        " · 原简历第 " +
        (e.id + 1) +
        " 条\n" +
        e.raw +
        "\n\n结合「" +
        e.terms.join("、") +
        "」的经历。" +
        connection(j.kind, e.angle) +
        angles[e.angle].task +
        "\n请单独说明原项目的本人贡献和新练习部分。"
    : label(j) + " · 未引用简历原文，不将练习当作过往业绩。";
}

// Interpret a transferable skill in the specific setting requested by the job.
// Every line below is a proposed exercise, not a statement about the candidate.
const connections: Record<Kind, Partial<Record<Angle, string>>> = {
  routing: {
    reliability: "主模型超时后，先重试还是直接切换？",
    cost: "把单次调用费换算成整月账单，限定高价备用通道的流量。",
    content:
      "把一批分镜当成独立请求。模型超时时只重试失败镜头，保留已通过的镜头。",
    service: "主备模型均超时后，将需要人处理的咨询送到坐席队列。",
    control: "按操作风险决定哪些请求允许自动切换到其他供应商。",
    quality: "模型切换后抽查答案，估算不同模型回复质量的复核成本。",
    research: "比较两种超时提示对用户完成任务的影响。",
  },
  budget: {
    reliability: "如果供应商调用失败，评估重试产生的等待与费用风险。",
    cost: "对比分配给两家供应商的流量，找出不超支的组合。",
    content: "将失败素材的重复生成次数作为预算中的隐性消耗。",
    service: "对比模型额度用尽后转交人工的承接能力。",
    research: "比较两种预算预警提示下的任务完成率。",
  },
  qa: {
    service: "判断当日有多少命中规则的工单可以进入人工复核。",
    control: "按风险决定哪类申诉必须升级复核。",
    quality: "估算抽检多大比例的对话才不会压垮质检团队。",
    research: "比较两种申诉入口的完成率。",
  },
  handoff: {
    service: "计算自动回复失败后，坐席能否接住当天转来的请求。",
    quality: "抽检转接前的答案，估算发现错误所需的人力。",
    control: "区分可以自动转交的内容与必须先获授权的内容。",
    research: "比较两种转接方式对问题解决率的影响。",
  },
  rag: {
    quality: "设置知识库回复的抽检比例，估算需要多少人核对引文。",
    service: "对无法给出依据的提问，估算人工兜底的工作量。",
    control: "按敏感级别决定资料能否进入回答。",
    content: "当引用素材失效时，只返工受影响的生成内容。",
    research: "比较有无引用入口时，用户核实答案的完成率。",
  },
  film: {
    content: "找出角色服装不一致的镜头，对比局部返工和整批重做。",
    cost: "将高质量模型留给重点镜头，控制试制预算。",
    reliability: "为分镜生成任务设定重试上限。",
    control: "区分个人预览、团队协作和对外发布的审批要求。",
    quality: "估算人工检查生成镜头的用时。",
    research: "比较手工分镜与批量分镜的任务完成率。",
  },
  agent: {
    control: "分清智能体可以自主完成哪些步骤，哪些必须等人批准。",
    service: "估算因工具执行失败需要转人工的任务量。",
    reliability: "评估工具调用失败后的重试上限。",
    content: "让智能体只重跑失败素材，保留已审核结果。",
    quality: "为智能体输出安排人工抽检。",
    cost: "控制工具任务转入高价模型的比例。",
    research: "比较两种审批路径的任务完成率。",
  },
  general: { research: "用小规模对照检验高优先级需求是否改善任务完成率。" },
};
export function connection(k: Kind, a: Angle) {
  return (
    connections[k][a] || "用「" + angles[a].metric + "」检验当前方案的取舍。"
  );
}
