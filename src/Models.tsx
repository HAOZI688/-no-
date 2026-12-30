import { useState, useRef } from "react";
import { Cable, LockKeyhole, X, ShieldCheck, ArrowUpRight } from "lucide-react";
import { request } from "./engine";

type Config = {
  protocol: "openai" | "anthropic";
  base: string;
  model: string;
  key: string;
};
export type Query = {
  jd: string;
  scenario: string;
  prompt: string;
  purpose?: "design" | "coach" | "studio";
  taskOnly?: boolean;
};
export type Generate = (
  input: Query,
) => Promise<{ answer: string; usage?: { input: number; output: number } }>;
const empty: Config = { protocol: "openai", base: "", model: "", key: "" };
const target = (cfg: Config) => {
  try {
    const url = new URL(cfg.base);
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !["http:", "https:"].includes(url.protocol)
    )
      return "";
    const suffix =
      cfg.protocol === "openai" ? "/chat/completions" : "/messages";
    const path = url.pathname.replace(/\/+$/, "") || "/v1";
    return url.origin + path + (path.endsWith(suffix) ? "" : suffix);
  } catch {
    return "";
  }
};
function redact(text: string) {
  return text
    .replace(/[\w.%+-]+@[\w.-]+\.[A-Za-z]+/g, "[邮箱]")
    .replace(/(?:\+?86[ -]?)?1[3-9]\d[- ]?\d{4}[- ]?\d{4}/g, "[手机]")
    .replace(/(?:sk-|ghp_|github_pat_)[\w-]{8,}/gi, "[密钥]");
}
function Settings({
  current,
  apply,
  close,
}: {
  current: Config | null;
  apply: (v: Config | null) => void;
  close: () => void;
}) {
  const [cfg, set] = useState(current || empty);
  const [waiting, wait] = useState(false);
  const [note, show] = useState("");
  const [ok, pass] = useState(false);
  const normalized = {
    ...cfg,
    base: cfg.base.trim(),
    key: cfg.key.trim(),
    model: cfg.model.trim(),
  };
  const url = target(normalized);
  const loopback = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  const valid =
    (url.startsWith("https://") || loopback) &&
    !!normalized.model &&
    (!!normalized.key || loopback);
  function change(part: Partial<Config>) {
    set({ ...cfg, ...part });
    show("");
    pass(false);
  }
  async function test() {
    wait(true);
    show("");
    try {
      await request("provider", { purpose: "test", config: normalized });
      pass(true);
      show("接口已返回有效文本。启用后本页的 AI 功能会使用此服务。");
    } catch (e) {
      pass(false);
      show((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div
      className="screen models"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <section className="modal setup" role="dialog" aria-label="模型设置">
        <button className="dismiss" onClick={close} aria-label="关闭模型设置">
          <X size={17} />
        </button>
        <h2>
          <Cable size={20} /> 模型设置
        </h2>
        <p>
          当前使用{current ? "第三方接口 · " + current.model : "本机模式"}
          。基础匹配和本地模拟始终可用。
        </p>
        <fieldset disabled={waiting}>
          <label>
            接口协议
            <select
              aria-label="接口协议"
              value={cfg.protocol}
              onChange={(e) =>
                change({
                  protocol: e.target.value as Config["protocol"],
                  base: "",
                  model: "",
                  key: "",
                })
              }
            >
              <option value="openai">OpenAI 兼容 · Chat Completions</option>
              <option value="anthropic">Anthropic · Messages</option>
            </select>
          </label>
          <label>
            API 基础地址
            <input
              autoComplete="off"
              value={cfg.base}
              placeholder="https://api.example.com/v1"
              onChange={(e) =>
                change({
                  base: e.target.value,
                  ...(cfg.key ? { key: "" } : {}),
                })
              }
            />
          </label>
          <small className="urlLine">
            {url
              ? "请求地址　" + url
              : "支持完整端点或含版本号的基础地址。仅本机可用 HTTP。"}
          </small>
          <label>
            模型 ID
            <input
              autoComplete="off"
              placeholder="服务商提供的模型名称"
              value={cfg.model}
              onChange={(e) => change({ model: e.target.value })}
            />
          </label>
          <label>
            API Key
            <input
              type="password"
              autoComplete="new-password"
              placeholder={
                loopback ? "本机接口可不填" : "仅保留在当前标签页，刷新后清除"
              }
              value={cfg.key}
              onChange={(e) => change({ key: e.target.value })}
            />
          </label>
        </fieldset>
        <div className="safeBox">
          <LockKeyhole size={15} />
          <span>
            仅连接你信任的地址，修改地址会清空密钥。测试只发送固定问候，可能产生少量费用。每次提交个人材料前都可编辑或取消。
          </span>
        </div>
        {note && (
          <p role="status" className={ok ? "good" : "warn"}>
            {note}
          </p>
        )}
        <div className="actions end">
          {current && (
            <button className="textBtn" onClick={() => apply(null)}>
              清除密钥并切回本机
            </button>
          )}
          <button className="soft" disabled={!valid || waiting} onClick={test}>
            {waiting ? "连接中…" : "测试连接"}
          </button>
          <button
            className="primary"
            disabled={!valid || waiting}
            onClick={() => apply(normalized)}
          >
            启用第三方
          </button>
        </div>
      </section>
    </div>
  );
}

export function useModels() {
  const [config, set] = useState<Config | null>(null),
    [open, toggle] = useState(false);
  const [draft, edit] = useState<string | null>(null);
  const [limit, setLimit] = useState(8000);
  const [taskOnly, setTaskOnly] = useState(false);
  const next = useRef<((s: string | null) => void) | null>(null);
  function resolve(text: string | null) {
    const fn = next.current;
    next.current = null;
    edit(null);
    fn?.(text);
  }
  const generate: Generate = async (input) => {
    if (!config) return request("coach", input);
    if (next.current) throw Error("请先处理正在确认的请求");
    setLimit(input.purpose === "studio" ? 40000 : 8000);
    setTaskOnly(!!input.taskOnly);
    const preview = redact(
      [
        input.prompt,
        input.scenario ? "主题《" + input.scenario + "》" : "",
        input.jd ? "岗位片段《" + input.jd.slice(0, 1000) + "》" : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
    );
    const text = await new Promise<string | null>((r) => {
      next.current = r;
      edit(preview);
    });
    if (!text?.trim()) throw Error("已取消，未发送材料");
    return request("provider", {
      config,
      text,
      purpose: input.purpose || "coach",
    });
  };
  return {
    remote: !!config,
    model: config?.model,
    open: () => toggle(true),
    generate,
    dialogs: (
      <>
        {open && (
          <Settings
            current={config}
            apply={(x) => {
              set(x);
              toggle(false);
            }}
            close={() => toggle(false)}
          />
        )}
        {draft !== null && config && (
          <div
            className="screen models"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                resolve(null);
              }
            }}
          >
            <section
              role="dialog"
              aria-label="确认外发"
              className="modal setup"
            >
              <h2>
                <ShieldCheck size={20} /> 检查即将发送的内容
              </h2>
              <p className="urlLine">
                {target(config)}　·　{config.model}
              </p>
              <textarea
                aria-label="待发送内容"
                autoFocus
                rows={10}
                maxLength={limit}
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
              <small>
                {draft.length > limit
                  ? `已超过 ${limit} 字符上限，请删减后再发送。`
                  : null}
                {limit > 8000 &&
                  (taskOnly
                    ? "本次未自动附加岗位、简历或现有源码。"
                    : "本次包含项目源码及所选背景材料。")}
                {limit > 8000 && "推理用量可能另计，实际费用以服务商账单为准。"}
                以下操作可能计费。已尝试遮盖常见邮箱、手机号和密钥，请自行检查姓名、公司、内部信息。删改只影响本次请求。
              </small>
              <div className="actions end">
                <button className="soft" onClick={() => resolve(null)}>
                  取消发送
                </button>
                <button
                  className="primary"
                  disabled={!draft.trim() || draft.length > limit}
                  onClick={() => resolve(draft)}
                >
                  确认发送一次 <ArrowUpRight size={15} />
                </button>
              </div>
            </section>
          </div>
        )}
      </>
    ),
  };
}
