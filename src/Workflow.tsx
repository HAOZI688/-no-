import { useState } from "react";
import { Check, GitBranch, RotateCcw } from "lucide-react";
import { type Flow } from "./projects";

export function Workflow({
  flow,
  done,
  story = false,
}: {
  flow: Flow;
  done?: () => void;
  story?: boolean;
}) {
  const [script, write] = useState(
    "阿遥推开旧书店的门。她从书架抽出一本地图册。她将一张车票夹在地图里。",
  );
  const [costume, dress] = useState("橙色外套");
  const shots = script
    .split(/[。！？；\n]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  const [stage, step] = useState<
    "idle" | "review" | "blocked" | "fixed" | "sent"
  >("idle");
  const complete = stage === "sent";
  const blocked = stage === "blocked";
  const corrected = stage === "fixed";
  const [round, setRound] = useState(0);
  const [logs, log] = useState<string[]>([]);
  function reset() {
    step("idle");
    log([]);
    setRound(0);
  }
  return (
    <section className="workflow">
      <div className="linehead">
        <h4>
          <GitBranch size={17} />{" "}
          {story ? "分镜协作与版本复核" : "异常处理与交付"}
        </h4>
        <button aria-label="重置项目流程" onClick={reset}>
          <RotateCcw size={15} />
        </button>
      </div>
      <p>{flow.problem}</p>
      <ol className="pipeline">
        {["输入", "处理", "复核", "交付"].map((item, i) => {
          const n = stage === "idle" ? 0 : complete ? 4 : blocked ? 1 : 2;
          return (
            <li key={i} className={n > i ? "finished" : n === i ? "now" : ""}>
              {n > i ? <Check size={14} /> : i + 1} {item}
            </li>
          );
        })}
      </ol>
      {story && (
        <div className="storyLab">
          {stage === "idle" ? (
            <>
              <label>
                示例剧本
                <textarea
                  rows={2}
                  aria-label="示例剧本"
                  value={script}
                  onChange={(e) => write(e.target.value)}
                  maxLength={500}
                />
              </label>
              <label>
                主角设定
                <select
                  value={costume}
                  onChange={(e) => dress(e.target.value)}
                  aria-label="主角设定"
                >
                  {["橙色外套", "深蓝风衣", "白色衬衫"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <small>
                分镜助手按句拆分 2 至 6
                镜，造型助手模拟一次设定偏差，由审核助手拦截。只演练流程，不生成视频。
              </small>
            </>
          ) : (
            <>
              <div className="linehead">
                <b>分镜清单 · {shots.length} 镜</b>
                <small>
                  {corrected || complete
                    ? "造型已统一 · " + (shots.length - 1) + " 镜保留原版本"
                    : "审核助手 · 第 2 镜造型冲突"}
                </small>
              </div>
              {shots.map((shot, i) => {
                const bad = i === 1 && !corrected && !complete;
                return (
                  <div
                    key={i}
                    className={"storyRow" + (bad ? " conflict" : "")}
                  >
                    <b>0{i + 1}</b>
                    <span>{shot}</span>
                    <span>
                      {bad ? "灰色毛衣" : costume} · v{i === 1 ? 1 + round : 1}
                    </span>
                    <b>
                      {bad
                        ? blocked
                          ? "待重做"
                          : "异常"
                        : i === 1
                          ? "已修正"
                          : "已锁定"}
                    </b>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
      <div className="flowScenario">
        <div>
          <small>
            {stage === "idle"
              ? "模拟任务"
              : complete
                ? "交付记录"
                : blocked
                  ? "已退回 · 暂停交付"
                  : corrected
                    ? "修正完成 · 再次审核"
                    : "发现异常 · 等待复核"}
          </small>
          <strong>
            {stage === "idle"
              ? flow.input
              : complete
                ? flow.output
                : blocked || corrected
                  ? flow.recovery
                  : flow.risk}
          </strong>
          <p>
            {complete
              ? "验收方式　" + flow.measure
              : stage === "idle"
                ? flow.process
                : blocked
                  ? "保留原有进度，只重做当前问题。"
                  : corrected
                    ? "已局部重做 " + round + " 次，是否通过复核？"
                    : "目前不能交付，请先处理异常。"}
          </p>
          <div className="actions">
            {stage === "idle" && (
              <button
                className="control"
                disabled={story && shots.length < 2}
                onClick={() => {
                  step("review");
                  log([
                    story
                      ? "分镜助手 · 拆分 " + shots.length + " 镜"
                      : "已接收 · " + flow.input,
                    story
                      ? "造型助手 · 套用" + costume + "设定"
                      : "已处理 · " + flow.process,
                    story ? "审核助手 · 拦截第 2 镜" : "拦截 · " + flow.risk,
                  ]);
                }}
              >
                运行项目流程
              </button>
            )}
            {(stage === "review" || corrected) && (
              <button
                className="soft"
                onClick={() => {
                  step("blocked");
                  log([...logs, "人工退回 · 暂停交付"]);
                }}
              >
                退回重做
              </button>
            )}
            {blocked && (
              <button
                className="control"
                onClick={() => {
                  step("fixed");
                  setRound(round + 1);
                  log([...logs, "局部修正 · " + flow.recovery]);
                }}
              >
                仅重做异常步骤
              </button>
            )}
            {(stage === "review" || corrected) && (
              <button
                className="control"
                disabled={!corrected}
                onClick={() => {
                  step("sent");
                  log([...logs, "批准 · " + flow.output]);
                  done?.();
                }}
              >
                复核通过并交付
              </button>
            )}
            {complete && (
              <button className="soft" onClick={reset}>
                重新演练
              </button>
            )}
          </div>
        </div>
        <div className="flowLog" aria-live="polite">
          <small>执行记录 · 模拟数据</small>
          {logs.length ? (
            logs.slice(-6).map((s, i) => <p key={i}>{s}</p>)
          ) : (
            <p>启动后可体验拦截、局部重做与授权交付。</p>
          )}
        </div>
      </div>
    </section>
  );
}
