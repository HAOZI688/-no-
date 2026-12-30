import { useState, useMemo } from "react";
import { ArrowUpRight, Route, Wallet, Clapperboard } from "lucide-react";
import { construct, examples, previewOf, questions, specs } from "./engine";
import { connection, evidence, label } from "./experience";
import { Mark } from "./Art";
import { Experiment } from "./Experiment";
import { Portfolio } from "./Demo";

const cases = [
  {
    title: "网关稳定性",
    icon: Route,
    raw: "网关项目 ｜ 参与路由策略设计，排查请求超时，复盘重试造成的延迟。",
  },
  {
    title: "商业化计费",
    icon: Wallet,
    raw: "商业化产品 ｜ 负责计费规则与账单核对，设计供应商成本预警。",
  },
  {
    title: "视频创作",
    icon: Clapperboard,
    raw: "创作工作台 ｜ 参与短剧分镜设计，优化视频素材的批量生成流程。",
  },
];
export function Compare({ offline = false }: { offline?: boolean }) {
  const [index, select] = useState(0);
  const [full, toggle] = useState(false);
  const job = useMemo(
    () =>
      construct(
        {
          name: "林知夏",
          contact: "",
          sample: true,
          raw: cases[index].raw,
        },
        examples[1],
        "AI 平台产品经理",
        "",
      ),
    [index],
  );
  const ref = evidence(job)!;
  const preview = previewOf(job);
  return (
    <main className="compare">
      <header>
        <Mark />
        {offline ? (
          <small>离线体验 · 虚构简历</small>
        ) : (
          <a href="/">
            打开工作台 <ArrowUpRight size={15} />
          </a>
        )}
      </header>
      <h1>同一个岗位，换一段经历试试</h1>
      <p>
        <b>目标岗位</b>　{job.role}　·　{job.jd}
      </p>
      <div className="switchCV" role="group" aria-label="切换虚构简历">
        {cases.map(({ title, icon: Icon }, i) => (
          <button
            key={title}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <Icon size={18} />
            {title}
          </button>
        ))}
      </div>
      <div className="compareBody">
        <article>
          <small>简历原文 · 虚构样本</small>
          <p>{ref.raw}</p>
          <small>
            {label(job)} · {specs[job.kind].short}
          </small>
          <h3>{connection(job.kind, ref.angle)}</h3>
        </article>
        <div
          className="liveSample"
          style={{ "--ink2": specs[job.kind].accent } as React.CSSProperties}
        >
          <Experiment key={index} s={preview} />
          <div className="followup">
            <small>面试追问</small>
            <p>{questions(job)[2]}</p>
          </div>
        </div>
      </div>
      <div className="compareFoot">
        <small>这里只使用虚构样本和模拟数据。切换不会改动你的经历库。</small>
        <button
          className="primary"
          aria-expanded={full}
          onClick={() => toggle(!full)}
        >
          {full ? "收起完整作品" : "查看招聘方看到的作品"}
        </button>
      </div>
      {full && (
        <div className="compareView" key={index}>
          <Portfolio s={preview} />
        </div>
      )}
    </main>
  );
}
