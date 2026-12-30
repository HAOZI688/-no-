import type { Job } from "../engine";
import { eligible, validate } from "./artifact";
import { compile, initialPlan } from "./local";
import type { Revision } from "./types";
import { actionsOf, jdFocus } from "../experience";

// Prefer specific actions over generic mentions of a technology, cost or growth.
function taskMatch(j: Job, options: ReturnType<typeof eligible>) {
  const tasks = jdFocus(j.jd);
  const groups: [RegExp, RegExp[]][] = [
    [
      /短剧|分镜|视频创作|影视制作|多模态创作/,
      [/剧本|脚本/, /分镜|镜头|逐镜/, /短剧|视频生成|图像生成/],
    ],
    [
      /人机协作|转人工|人工确认|智能接待|交接耗时|人工接管/,
      [
        /转人工|人工接管|人工复核|人机协作/,
        /知识检索|多轮|客服|接待/,
        /自动回复|交接|评测集/,
      ],
    ],
    [
      /开放平台|开发者平台|模型网关|API\s*平台/i,
      [
        /网关|API\s*接入|开放平台/i,
        /接入|调用诊断|开发者/,
        /企业|客户集成|接口文档/,
      ],
    ],
  ];
  const matches = groups.filter(([q]) => q.test(tasks));
  const scored = options
    .map((o) => {
      const raw = actionsOf(o.raw);
      return {
        ...o,
        n: Math.max(
          0,
          ...matches.map(([, cues]) => cues.filter((c) => c.test(raw)).length),
        ),
      };
    })
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n);
  return scored[0]?.n > (scored[1]?.n ?? 0) ? scored[0] : undefined;
}

export function startStudio(j: Job, fork = false): Job {
  const options = eligible(j);
  const selected =
    options.find((e) => e.id === j.project?.factId) ||
    (!fork && !j.project ? taskMatch(j, options) : undefined) ||
    options.find((e) => e.id === j.basisId);
  const sourceId =
    selected?.id ??
    (!fork && j.basisId == null ? (options[0]?.id ?? null) : null);
  const plan = initialPlan(j, sourceId);
  const v: Revision = {
    id: crypto.randomUUID(),
    engine: "local",
    command: "根据岗位和选定的经历建立独立交互项目",
    sourceId,
    plan,
    app: validate(j, compile(plan)),
  };
  return {
    ...j,
    id: fork ? crypto.randomUUID() : j.id,
    created: Date.now(),
    studio: { versions: [v], at: 0, next: 2 },
    theme: "",
    contribution: "",
    confirmed: false,
    verified: false,
    answered: [],
    notes: [],
    q: "",
  };
}
