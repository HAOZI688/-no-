import { useState } from "react";
import { type Angle, angles } from "./experience";
import type { Preview } from "./engine";
import { GitFork } from "lucide-react";

type Case = {
  label: string;
  min: number;
  max: number;
  start: number;
  unit: string;
  assumption: string;
  calculate: (n: number) => [string, string, string];
};
function experiment(a: Angle, p: Preview): Case {
  const limit = p.kind === "routing" ? p.parameters?.ms || 800 : 800;
  const base = p.kind === "budget" ? p.parameters?.thousands || 100 : 100;
  const ceiling = p.kind === "budget" ? p.parameters?.ceiling || 400 : 400;
  switch (a) {
    case "reliability":
      return {
        label: "最多重试",
        min: 0,
        max: 4,
        start: 1,
        unit: "次",
        assumption:
          "假设单次请求成功率为 80%，各次独立，每次最多等待 " + limit + " ms。",
        calculate: (n) => [
          (100 * (1 - 0.2 ** (n + 1))).toFixed(2) + "%",
          "最终成功概率",
          "最多等待 " +
            ((n + 1) * limit).toLocaleString() +
            " ms，包含首次请求。",
        ],
      };
    case "cost":
      return {
        label: "高价通道占比",
        min: 0,
        max: 100,
        start: 20,
        unit: "%",
        assumption:
          "模拟月用量 " +
          base +
          " 万次，标准通道每万次 3 元，高价通道每万次 5 元，预算 " +
          ceiling +
          " 元。",
        calculate: (n) => {
          const spend = base * (3 + (2 * n) / 100);
          return [
            "¥" + spend.toFixed(2),
            "预计月支出",
            spend > ceiling
              ? "超过上限 ¥" + (spend - ceiling).toFixed(2)
              : "可用余额 ¥" + (ceiling - spend).toFixed(2),
          ];
        },
      };
    case "content":
      return {
        label: "批次素材数",
        min: 5,
        max: 80,
        start: 20,
        unit: "份",
        assumption:
          "每批 2 份素材失败。整批重做会重新处理全部素材，局部重做只处理失败项。",
        calculate: (n) => [
          n - 2 + " 份",
          "局部重做可少处理",
          "整批重做 " + n + " 份，局部重做 2 份。",
        ],
      };
    case "service":
      return {
        label: "转交人工比例",
        min: 0,
        max: 100,
        start: 20,
        unit: "%",
        assumption: "每天收到 500 条请求，坐席共能处理 120 条，不计历史积压。",
        calculate: (n) => [
          Math.max(0, 5 * n - 120) + " 条",
          "当日积压",
          "需人工处理 " +
            5 * n +
            " 条，剩余容量 " +
            Math.max(0, 120 - n * 5) +
            " 条。",
        ],
      };
    case "control":
      return {
        label: "操作风险等级",
        min: 1,
        max: 5,
        start: 2,
        unit: "级",
        assumption:
          "模拟分级审批。只读操作可直接执行，写入要复核，敏感数据对外发送需要额外审批。",
        calculate: (n) => [
          n <= 2 ? "允许只读" : n <= 4 ? "需要复核" : "双人审批",
          "授权结果",
          n <= 2
            ? "只返回脱敏记录。"
            : n <= 4
              ? "模拟写入前等待负责人批准。"
              : "暂停对外发送，等待业务和安全负责人共同确认。",
        ],
      };
    case "quality":
      return {
        label: "每日抽检比例",
        min: 1,
        max: 100,
        start: 10,
        unit: "%",
        assumption:
          "每日 1,200 条回答，每条抽检耗时 2 分钟，每人每天可投入 6 小时。",
        calculate: (n) => [
          (n * 0.4).toFixed(1) + " 小时",
          "抽检总工时",
          "抽检 " + 12 * n + " 条，至少安排 " + Math.ceil(n / 15) + " 人。",
        ],
      };
    case "research":
      return {
        label: "新方案完成任务人数",
        min: 0,
        max: 100,
        start: 76,
        unit: "人",
        assumption:
          "两组各 100 人，旧方案有 70 人完成。仅用于比较观察值，不推断因果。",
        calculate: (n) => [
          (n > 70 ? "+" : "") + (n - 70) + " 个百分点",
          "完成率差异",
          "新方案 " + n + "%，旧方案 70%。",
        ],
      };
  }
}
export function Experiment({ s }: { s: Preview }) {
  const a = s.angle!;
  const info = angles[a];
  const config = experiment(a, s);
  const [value, set] = useState(config.start);
  const [metric, unit, desc] = config.calculate(value);
  return (
    <section className="angleLab" data-angle={a}>
      <h4>
        <GitFork size={16} />
        延伸演示 · {info.name}
        <small>独立模拟</small>
      </h4>
      <div className="angleGrid">
        <div>
          <p>{config.assumption}</p>
          <label className="range">
            <span>
              {config.label}
              <b>
                {value} {config.unit}
              </b>
            </span>
            <input
              type="range"
              aria-label={config.label}
              value={value}
              min={config.min}
              max={config.max}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
        </div>
        <div className="outcome" aria-live="polite">
          <small>{unit}</small>
          <b>{metric}</b>
          <p>{desc}</p>
        </div>
      </div>
    </section>
  );
}
