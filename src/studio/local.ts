import type { AppSource, Plan, Sheet } from "./types";
import type { Job } from "../engine";
import CORE_CODE from "./core.txt";
import COST_CODE from "./cost.txt";
import TEAM_CODE from "./team.txt";
import RETRY_CODE from "./retry.txt";
import CORE_STYLE from "./theme.txt";

const entityWords =
  /充电站|充电桩|仓库|库存|车辆|司机|配送|采购|门店|巡检|设备|病房|床位|房源|订单|票务|活动|课程|预约|招聘|候选人|合同|质检|工单|用户|分镜|剧本|供应商|模型|知识库|工具调用|智能体|报销|客服|需求|项目/;
const domains: Record<string, string[]> = {
  充电站: ["滨江停车场", "松林路北站", "科创中心", "南岸广场", "花园里站"],
  分镜: ["开场远景", "主角出场", "街角转场", "人物特写", "结尾定帧"],
  门店: ["西区旗舰店", "东街体验店", "南山店", "花园店", "海滨店"],
  库存: ["入库单 A01", "退货单 B07", "备货单 C02", "调拨单 D21", "领料单 E09"],
  模型: ["对话模型", "推理模型", "图像模型", "嵌入模型", "视频模型"],
};
const colors: Record<string, string> = {
  蓝: "#295cba",
  紫: "#7351bf",
  绿: "#087861",
  橙: "#c84e19",
  黑: "#222637",
  红: "#bd424a",
  青: "#08758a",
};
const baseStyle = CORE_STYLE;
function page(name: string, columns: string[], entity: string): Sheet {
  const items =
    domains[entity] ||
    ["01", "02", "03", "04", "05"].map((n) => entity + " " + n);
  const rows = items.map((s, i) =>
    columns.map((c, k) =>
      /日期|时间/.test(c)
        ? "06-" + (18 + i)
        : /金额|价格|费用|数量|用量|库存/.test(c)
          ? String((i + 1) * 25)
          : /负责人|人员|跟进人/.test(c)
            ? ["林澄", "许乐", "吴青"][i % 3]
            : !k
              ? s
              : /优先级/.test(c)
                ? ["紧急", "普通", "普通", "高", "普通"][i]
                : c + " " + (i + 1),
    ),
  );
  return { name, columns, rows };
}
function baseEntity(j: Job) {
  const jd = j.jd;
  if (/短剧|分镜|视频创作|影视制作/.test(jd)) return "分镜";
  if (/人工确认|转人工|交接耗时|人工接管/.test(jd)) return "协作任务";
  if (/开放平台|开发者平台/.test(jd)) return "接口";
  const specific = jd.match(
    /充电站|充电桩|库存|分镜|工单|门店|合同|车辆|课程|房源|票务|病房|设备|配送|采购|知识库|供应商|预约|候选人/,
  );
  if (specific) return specific[0];
  return jd.match(entityWords)?.[0] || "任务";
}
export function initialPlan(j: Job, sourceId: number | null): Plan {
  const entity = baseEntity(j);
  const ref =
    sourceId === null
      ? ""
      : j.profile.raw
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean)[sourceId] || "";
  const project = j.project?.factId === sourceId ? j.project : undefined;
  const context =
    ref + " " + (project?.role || "") + " " + (project?.decision || "");
  const focus =
    entity === "分镜" && /分镜|逐镜|视频生成/.test(context)
      ? "版本复核"
      : entity === "协作任务" && /转人工|人工接管|多轮/.test(context)
        ? "服务跟进"
        : /计费|预算|对账|成本/.test(context)
          ? "成本分析"
          : /分镜|视频|返工/.test(context)
            ? "版本复核"
            : /权限|审批/.test(context)
              ? "角色权限"
              : /重试|网关|故障/.test(context)
                ? "异常重试"
                : /客服|工单|投诉/.test(context)
                  ? "服务跟进"
                  : /访谈|调研/.test(context)
                    ? "反馈记录"
                    : "";
  const isOps = /运维|巡检|派单|检修/.test(j.jd);
  const cost = focus === "成本分析" || /模型成本|费用测算|计费分析/.test(j.jd);
  const pages = [
    page(
      isOps ? "运维工单" : entity + "台账",
      [entity + "名称", "负责人", "优先级"],
      entity,
    ),
  ];
  if (focus && /复核|跟进|反馈/.test(focus))
    pages.push(page(focus, [entity + "名称", "负责人", "复核日期"], entity));
  return {
    title:
      entity === "协作任务"
        ? "任务交接台"
        : entity + (isOps ? "运维中心" : "协作台"),
    entity,
    pages,
    accent: "#067562",
    cost,
    retry: focus === "异常重试" || /重试|故障恢复/.test(j.jd),
    team: focus === "角色权限" || /多租户|企业级\s*SaaS/i.test(j.jd),
    insight: focus,
  };
}
export function changePlan(prev: Plan, command: string): Plan {
  const p = structuredClone(prev);
  const text = command.trim().replace(/[「」“”]/g, "");
  const drop = /删除|去掉|移除|取消/.test(text);
  const intent = text.split(/字段|包含|表头/)[0];
  const title = intent.match(
    /(?:标题|项目名称|项目名|名称|改名)(?:改成|叫|为|换成|改为|设置为|设为)?\s*([^，。\n；]{2,26})/,
  );
  if (title) p.title = title[1].trim();
  const color = text.match(
    /(?:改成|换成|设为|改为|变为|主题色|配色|使用)?\s*([蓝紫绿橙黑红青])色/,
  );
  if (color) p.accent = colors[color[1]];
  const cost = /成本|费用分析|用量分析|账单分析/.test(intent);
  const retry = /重试|重跑|异常恢复/.test(intent);
  const team = /多租户|企业版|SaaS|角色权限|企业级|团队切换/i.test(intent);
  if (cost) p.cost = !drop;
  if (retry) p.retry = !drop;
  if (team) p.team = !drop;
  const parts = text.split(/[,，。；\n]/);
  const sheet = parts[0].match(
    /(?:新增|增加|新建|添加|做|加入|加|删除|去掉|移除)(?:一?个|一张|一个名为)?\s*(.{1,18}?)(?:的)?(?:页面|页|看板|模块|表单|列表|台账)$/,
  );
  const cols = text
    .match(
      /(?:字段(?:为|包括|有|包含|是|改为|设为)?|包含|表头为)[：:\s]*(.+)/,
    )?.[1]
    ?.split(/[,，、，。；\n和]/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (
    cols &&
    (cols.length > 5 ||
      cols.some((x) => x.length > 12) ||
      new Set(cols).size !== cols.length)
  )
    throw Error("请提供 1 到 5 个不重复的字段，每个字段不超过 12 个字。");
  if (sheet && !cost && !team && !retry) {
    const name = sheet[1].replace(/^(?:一个|名为|一个名为)/, "").trim();
    if (!name) throw Error("请填写页面名称");
    const i = p.pages.findIndex((q) => q.name === name);
    if (drop) {
      if (i <= 0) throw Error("没有找到该附加页面，主页面需要保留。");
      p.pages.splice(i, 1);
    } else {
      const next = page(
        name,
        cols?.length ? cols : ["名称", "负责人", "日期"],
        name,
      );
      if (i === -1) p.pages.push(next);
      else if (cols) p.pages[i] = next;
    }
  } else if (cols?.length) {
    const target = p.pages.find((q) => text.includes(q.name)) || p.pages[0];
    const add = /增加|添加|新增/.test(text) && !text.includes("改为");
    const names = drop
      ? target.columns.filter((x) => !cols.includes(x))
      : add
        ? [...new Set([...target.columns, ...cols])]
        : cols;
    if (!names.length || names.length > 5)
      throw Error("每页支持 1 到 5 个字段。");
    const updated = page(
      target.name,
      names,
      target.name === p.pages[0].name ? p.entity : target.name,
    );
    p.pages[p.pages.indexOf(target)] = updated;
  }
  if (p.pages.length > 6) throw Error("本地模式最多支持 6 个业务页面。");
  if (JSON.stringify(prev) === JSON.stringify(p))
    throw Error(
      "没有可应用的更改。试试「新增巡检页，字段为站点、负责人、日期」，或切换到第三方模型自由编程。",
    );
  return p;
}
export function compile(p: Plan): AppSource {
  const capabilities = [
    ...p.pages.map((s) => s.name),
    ...(p.cost ? ["模型成本分析"] : []),
    ...(p.team ? ["多租户与只读权限"] : []),
    ...(p.retry ? ["异常重试"] : []),
  ];
  const actions = [
    "选择一条" + p.entity + "记录并开始处理",
    "检查任务状态与汇总数字是否改变",
  ];
  if (p.pages.length > 1)
    actions.push(
      "进入「" + p.pages.at(-1)!.name + "」新增一条记录，检查待办列表",
    );
  if (p.team) actions.push("切换团队或只读角色，核对数据与按钮权限");
  if (p.retry) actions.push("模拟失败并重试，检查次数与恢复状态");
  if (p.cost) actions.push("调整调用量与单价，重新计算成本");
  const checks = [
    "完成任务后统计同步更新",
    ...(p.cost ? ["总成本等于万次用量乘以单价"] : []),
    ...(p.team ? ["不同团队数据隔离，只读角色无法写入"] : []),
    ...(p.retry ? ["失败可恢复，重试次数可核对"] : []),
  ];
  const facts = {
    title: p.title,
    pages: p.pages,
    team: p.team,
    cost: p.cost,
    retry: p.retry,
  };
  const js =
    "// 本项目的初始数据和功能开关。所有记录均为虚构。\nconst config = " +
    JSON.stringify(facts, null, 2) +
    ";\n" +
    CORE_CODE +
    (p.cost ? COST_CODE : "") +
    (p.retry ? RETRY_CODE : "") +
    (p.team ? TEAM_CODE : "");
  return {
    title: p.title,
    summary:
      "为" +
      p.entity +
      "业务团队提供" +
      capabilities.join("、") +
      "，跟踪每一条任务从待办到办结的过程。",
    steps: actions,
    check: checks.join("，") + "。",
    question: p.retry
      ? "重复提交同一任务时，你如何保证重试不会产生重复结果？"
      : p.team
        ? "团队成员调岗后，如何避免权限残留？"
        : p.cost
          ? "用量增长时如何判断哪些调用值得保留？"
          : "如果「" +
            p.pages.at(-1)!.name +
            "」的待办堆积，你如何判断先处理哪一条？",
    js,
    css: baseStyle.replaceAll("$accent", p.accent),
  };
}
