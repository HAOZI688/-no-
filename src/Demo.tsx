import { Workflow } from "./Workflow";
import { Experiment } from "./Experiment";
import { angles } from "./experience";
import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  RotateCcw,
  ArrowUp,
  BookOpen,
  Route,
  Headset,
  BadgeCheck,
  ChartNoAxesCombined,
  Clapperboard,
  Workflow as WorkflowIcon,
  Layers3,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";
import { type Preview, specs } from "./engine";
export const icons = {
  rag: BookOpen,
  routing: Route,
  qa: BadgeCheck,
  handoff: Headset,
  budget: ChartNoAxesCombined,
  film: Clapperboard,
  agent: WorkflowIcon,
  general: Layers3,
};
function Range({
  label,
  n,
  set,
  min,
  max,
  unit,
  step = 1,
}: {
  label: string;
  n: number;
  set: (n: number) => void;
  min: number;
  max: number;
  unit: string;
  step?: number;
}) {
  return (
    <label className="range">
      <span>
        {label}
        <b>
          {n.toLocaleString()} {unit}
        </b>
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Lab({ s, done }: { s: Preview; done: () => void }) {
  const [n, N] = useState(
      s.kind === "budget"
        ? (s.parameters?.ceiling ?? 400) * 2
        : (s.parameters?.ms ?? 800),
    ),
    [m, M] = useState(
      s.kind === "budget" ? (s.parameters?.thousands ?? 100) * 10 : 1000,
    ),
    [flag, F] = useState(false),
    [alt, A] = useState(false),
    [step, S] = useState(0),
    [field, T] = useState(""),
    [result, R] = useState(""),
    [log, L] = useState<string[]>([]),
    [scenes, G] = useState<string[]>([]),
    [ranks, H] = useState(
      s.tasks.map((t, i) => ({ t, value: 5 - i, effort: 2 + i })),
    );
  function progress(a: string) {
    L((v) => [...v, a]);
  }
  const tick = (a: string) => {
    progress(a);
    done();
  };
  const trail = log.length ? (
    <ol className="trail">
      {log.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ol>
  ) : null;
  if (s.kind === "routing") {
    const wait = flag
        ? Math.max(2200, (s.parameters?.ms ?? 800) + 300)
        : Math.min(360, s.parameters?.ms ?? 800),
      down = wait > n,
      rate = down ? 0.012 : 0.004;
    return (
      <div className="duo">
        <div>
          <h4>请求参数</h4>
          <Range
            label="单次用量"
            n={m}
            set={M}
            min={500}
            max={8000}
            step={500}
            unit="tokens"
          />
          <Range
            label="切换阈值"
            n={n}
            set={(v) => {
              N(v);
              if (v < wait && flag) done();
            }}
            min={200}
            max={2600}
            step={1}
            unit="ms"
          />
          <button
            className={"control " + (flag ? "lit" : "")}
            onClick={() => {
              F(!flag);
              if (!flag && n < Math.max(2200, (s.parameters?.ms ?? 800) + 300))
                done();
            }}
          >
            {flag ? "恢复正常响应" : "模拟主模型超时"}
          </button>
          <p className="micro">
            只按最终响应计费。主模型 ¥0.004 / 千 tokens，备用 ¥0.012 / 千
            tokens。
          </p>
        </div>
        <div className="simcard">
          <small>本次路由</small>
          <div className="flowline">
            输入 <ArrowRight size={15} />
            <b>主模型</b>
            <ArrowRight size={15} />
            <b className={down ? "on" : "off"}>备用模型</b>
          </div>
          <h3>{down ? "已降级至备用模型" : "主模型返回"}</h3>
          <p>
            主模型需要 {wait} ms，{down ? "超过" : "未超过"} {n} ms 阈值。
          </p>
          <div className="amount">¥{((m * rate) / 1000).toFixed(4)}</div>
          <small>
            比主模型单次多 ¥{((m * (rate - 0.004)) / 1000).toFixed(4)}
          </small>
        </div>
      </div>
    );
  }
  if (s.kind === "budget") {
    const volume = m / 10,
      limit = n / 2;
    return (
      <>
        <div className="duo">
          <div>
            <h4>月度成本假设</h4>
            <Range
              label="月调用量"
              n={volume}
              set={(v) => M(v * 10)}
              min={10}
              max={200}
              step={1}
              unit="万次"
            />
            <Range
              label="月度预算"
              n={limit}
              set={(v) => {
                N(v * 2);
                if (v < volume * (flag ? 5 : 3)) done();
              }}
              min={50}
              max={1000}
              step={1}
              unit="元"
            />
            <button
              className="control"
              onClick={() => {
                F(!flag);
                if (!flag) done();
              }}
            >
              {flag ? "恢复供应商 A" : "模拟供应商 A 故障"}
            </button>
          </div>
          <div className="simcard">
            <small>预算使用情况</small>
            {[3, 5].map((price, i) => (
              <div className="budget" key={price}>
                <span>
                  供应商 {i ? "B" : "A"} · ¥{price}/万次{" "}
                  <b>¥{price * volume}</b>
                </span>
                <div>
                  <i
                    style={{
                      width:
                        Math.min(100, ((price * volume) / limit) * 100) + "%",
                      background:
                        price * volume > limit ? "#d66538" : "var(--ink2)",
                    }}
                  />
                </div>
              </div>
            ))}
            <strong>
              {flag ? "已切换至 B" : "当前使用 A"} ·{" "}
              {volume * (flag ? 5 : 3) > limit
                ? "超出预算 ¥" + (volume * (flag ? 5 : 3) - limit)
                : "预算内，剩余 ¥" + (limit - volume * (flag ? 5 : 3))}
            </strong>
          </div>
        </div>
      </>
    );
  }
  if (s.kind === "rag" || s.kind === "handoff") {
    const hand = s.kind === "handoff",
      q = hand ? "订单可以在几天内退货？" : "出差住宿报销上限是多少？",
      other = hand ? "海外运费可以免单吗？" : "宠物可以带进办公室吗？";
    const ok =
      result &&
      (hand ? /退货|退换/.test(result) : /报销|差旅|住宿/.test(result));
    function query(text: string) {
      if (!text.trim()) return;
      T(text);
      R(text);
      A(false);
      S(0);
      if (!hand && flag && !/报销|差旅|住宿/.test(text)) done();
    }
    return (
      <>
        <div className="choices">
          <button onClick={() => query(q)}>{q}</button>
          <button onClick={() => query(other)}>{other}</button>
        </div>
        <form
          className="rowtext"
          onSubmit={(e) => {
            e.preventDefault();
            query(field);
          }}
        >
          <input
            aria-label="试问问题"
            value={field}
            onChange={(e) => T(e.target.value)}
            placeholder="输入问题或选择上方案例"
          />
          <button className="primary">提问</button>
        </form>
        <div className="simcard">
          <small>{hand ? "客服会话" : "本地案例库 · 关键词检索"}</small>
          {!result ? (
            <p>试试先问一个有依据的问题，再换成资料没有覆盖的问题。</p>
          ) : (
            <>
              <h4>{result}</h4>
              {ok ? (
                <>
                  <p>
                    {hand
                      ? "签收后 7 天内可以申请退货。"
                      : "普通城市的差旅住宿上限为每晚 450 元。"}
                  </p>
                  <button
                    className="control"
                    onClick={() => {
                      A(!alt);
                      F(true);
                    }}
                  >
                    查看引用原文
                  </button>
                  {alt && (
                    <blockquote>
                      {hand
                        ? "《售后政策》§2 · 商品签收后 7 天内且包装完好，可申请退货。"
                        : "《差旅政策》§3 · 普通城市住宿报销上限为 450 元 / 人 / 晚，须提供有效发票。"}
                    </blockquote>
                  )}
                </>
              ) : (
                <>
                  <p>没有找到可靠依据，暂时无法回答。</p>
                  {hand ? (
                    step ? (
                      <blockquote>
                        已转人工 · 工单 CS-031
                        <br />
                        移交摘要　{result}（资料未覆盖，请人工核实）
                      </blockquote>
                    ) : (
                      <button
                        className="control"
                        onClick={() => {
                          S(1);
                          done();
                        }}
                      >
                        携带摘要转人工
                      </button>
                    )
                  ) : (
                    <small>
                      {flag
                        ? "已对照引用与拒答结果"
                        : "请先查看有依据问题的引用，再尝试此题。"}
                    </small>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </>
    );
  }
  if (s.kind === "qa") {
    return (
      <div className="duo">
        <div>
          <h4>工单 #0168</h4>
          <blockquote>客服　今天申请的话，我保证明天一定到账。</blockquote>
          <p>规则命中「绝对承诺」。客服不能确认银行的入账时间。</p>
          <button
            className="control"
            disabled={step !== 0}
            onClick={() => {
              S(1);
              progress("复核员确认违规，通知客服");
            }}
          >
            人工复核 · 确认违规
          </button>
        </div>
        <div className="simcard">
          <small>处理记录</small>
          {step === 0 ? <p>等待人工复核</p> : trail}
          {step === 1 && (
            <>
              <input
                aria-label="申诉理由"
                value={field}
                placeholder="填写申诉理由"
                onChange={(e) => T(e.target.value)}
              />
              <button
                className="control"
                disabled={!field.trim()}
                onClick={() => {
                  S(2);
                  progress("收到申诉 · " + field);
                }}
              >
                提交申诉
              </button>
            </>
          )}
          {step === 2 && (
            <div className="choices">
              {["维持原判", "撤销判定"].map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    S(3);
                    tick("已结案 · " + x);
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  if (s.kind === "film") {
    return (
      <div className="duo">
        <div>
          <h4>剧本草稿</h4>
          <textarea
            rows={5}
            aria-label="剧本"
            defaultValue={
              "阿遥骑车经过老街。\n阿遥在路口停下。\n她把花放在门前。"
            }
            onChange={(e) => {
              T(e.target.value);
              S(1);
            }}
          />
          <button
            className="control"
            onClick={() => {
              G(
                (step
                  ? field
                  : "阿遥骑车经过老街。\n阿遥在路口停下。\n她把花放在门前。"
                )
                  .split(/[。\n]+/)
                  .filter(Boolean)
                  .slice(0, 8),
              );
              F(false);
            }}
          >
            生成分镜
          </button>
          <p className="micro">
            按句拆分，模拟角色服装连续性。仅生成镜头清单。
          </p>
        </div>
        <div className="simcard">
          <small>镜头序列 · {scenes.length} 镜</small>
          {scenes.map((x, i) => (
            <div className="shot" key={i}>
              <span>
                {i + 1}　{x}
                <br />
                <em>
                  {i === 1 && !flag ? "蓝色外套 · 与首镜不一致" : "杏色外套"}
                </em>
              </span>
              {i > 0 && (
                <button
                  aria-label="上移"
                  onClick={() => {
                    const a = [...scenes];
                    [a[i], a[i - 1]] = [a[i - 1], a[i]];
                    G(a);
                  }}
                >
                  <ArrowUp size={16} />
                </button>
              )}
            </div>
          ))}
          {scenes.length < 2 ? (
            <p>至少需要两句剧本。</p>
          ) : flag ? (
            <p>角色服装检查通过</p>
          ) : (
            <button
              className="control"
              onClick={() => {
                F(true);
                done();
              }}
            >
              统一角色服装
            </button>
          )}
        </div>
      </div>
    );
  }
  if (s.kind === "agent") {
    return (
      <div className="duo">
        <div>
          <h4>业务任务</h4>
          <p>
            {s.flow
              ? "模拟对外发送「" + s.flow.output + "」，先交由负责人审批。"
              : "汇总本周高优先级工单，将处理摘要发送给项目组。"}
          </p>
          <button
            disabled={step === 1}
            className="control"
            onClick={() => {
              S(1);
              L([
                s.flow ? "读取 · " + s.flow.input : "读取示例工单 · 3 条",
                s.flow ? "准备 · " + s.flow.output : "生成摘要 · 1 条待处理",
                "调用发送工具 · 等待授权",
              ]);
            }}
          >
            {step ? "重新执行" : "启动任务"}
          </button>
        </div>
        <div className="simcard">
          <small>执行日志</small>
          {trail || <p>尚未开始，不会发送真实消息。</p>}
          {step === 1 && (
            <div className="choices">
              {["拒绝", "批准"].map((x) => (
                <button
                  key={x}
                  onClick={() => {
                    S(2);
                    tick(
                      x === "拒绝"
                        ? "授权被拒，已停止"
                        : "已获批准，模拟发送成功",
                    );
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <>
      <p>拖动影响力与工作量，按两者的比值排列优先级。</p>
      {ranks.map((x, i) => (
        <div key={x.t + i} className="rank">
          <strong>{x.t}</strong>
          {(["value", "effort"] as const).map((k) => (
            <Range
              label={k === "value" ? "影响力" : "工作量"}
              key={k}
              n={x[k]}
              min={1}
              max={10}
              unit=""
              set={(v) =>
                H(ranks.map((old, j) => (j === i ? { ...old, [k]: v } : old)))
              }
            />
          ))}
          <b>{(x.value / x.effort).toFixed(1)}</b>
        </div>
      ))}
      <button
        className="control"
        onClick={() => {
          H([...ranks].sort((a, b) => b.value / b.effort - a.value / a.effort));
          F(true);
          done();
        }}
      >
        重排开发顺序
      </button>
      {flag && <p>优先验证　{ranks[0]?.t}</p>}
    </>
  );
}
export function Demo({ s, onDone }: { s: Preview; onDone?: () => void }) {
  const [reset, set] = useState(0),
    [ok, pass] = useState(false);
  const Icon = icons[s.kind];
  return (
    <section
      className="demo"
      style={
        { "--ink2": s.accent || specs[s.kind].accent } as React.CSSProperties
      }
    >
      <div className="dhead">
        <div className="dicon">
          <Icon size={22} />
        </div>
        <div>
          <h3>{s.title}</h3>
          <small>交互原型 · 模拟数据</small>
        </div>
        <button
          className="reset"
          onClick={() => {
            set(reset + 1);
            pass(false);
          }}
        >
          <RotateCcw size={14} />
          重置
        </button>
      </div>
      {s.flow && (
        <Workflow
          key={"wf-" + reset}
          flow={s.flow}
          story={s.storyboard}
          done={() => {
            pass(true);
            onDone?.();
          }}
        />
      )}
      <div className="simbody">
        <Lab
          s={s}
          key={reset}
          done={() => {
            if (s.flow) return;
            pass(true);
            onDone?.();
          }}
        />
      </div>
      {s.angle && <Experiment s={s} key={"exp-" + reset} />}
      <footer>
        {ok ? (
          <>
            <Check size={16} /> 已体验关键操作
          </>
        ) : (
          <>
            <ShieldCheck size={15} />
            {s.flow
              ? "完成项目流程的复核与交付后即为已体验"
              : "仅在当前页面模拟，重置可恢复初始状态"}
          </>
        )}
      </footer>
    </section>
  );
}
export function Portfolio({ s }: { s: Preview }) {
  const x = specs[s.kind];
  return (
    <div
      className="folio"
      style={{ "--ink2": s.accent || x.accent } as React.CSSProperties}
    >
      <div className="foliohead">
        <b>
          {s.name}　/　{s.role}
        </b>
        <span>
          <LockKeyhole size={13} /> 离线作品
        </span>
      </div>
      <div className="fintro">
        <small>PRODUCT CASE　/　个人作品</small>
        <h1>{s.title}</h1>
        <p>{s.summary}</p>
      </div>
      <Demo s={s} />
      <div className="fgrid">
        <div>
          <small>01　要验证的问题</small>
          <h3>{s.flow?.problem || x.why}</h3>
        </div>
        <div>
          <small>02　设计取舍</small>
          <p>
            {x.trade}
            {s.angle ? angles[s.angle].trade : ""}
          </p>
        </div>
        <div>
          <small>03　体验路径</small>
          <p>
            {s.flow
              ? "运行项目流程 → 退回重做 → 复核交付"
              : x.steps.join(" → ")}
            {s.angle ? " → " + angles[s.angle].task : ""}
          </p>
        </div>
        {s.contribution && (
          <div>
            <small>04　我的贡献</small>
            <p>{s.contribution}</p>
          </div>
        )}
      </div>
      <footer>
        个人练习作品 · AI 辅助制作 · 所有数据均为模拟，未接入生产服务
      </footer>
    </div>
  );
}
