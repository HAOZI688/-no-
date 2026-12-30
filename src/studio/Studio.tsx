import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  Code2,
  Download,
  FileArchive,
  Files,
  Monitor,
  Smartphone,
  RefreshCw,
  History,
  Sparkles,
  Check,
  Eye,
  Archive,
  ShieldCheck,
  SquareArrowOutUpRight,
  Undo2,
} from "lucide-react";
import { type Job, hasClaim, unsafeClaim, questions, resume } from "../engine";
import { type Generate } from "../Models";
import { type exportJob } from "../files";
import { eligible, source, validate, readModel, modelPrompt } from "./artifact";
import { compile, initialPlan, changePlan } from "./local";
import type { Revision } from "./types";

type Props = {
  j: Job;
  update: (p: Partial<Job>) => void;
  back: () => void;
  remote: boolean;
  generate: Generate;
  settings: () => void;
  output: (format: Parameters<typeof exportJob>[1]) => void;
};
const engineName = {
  model: "第三方模型",
  local: "本机生成",
  editor: "手动编辑",
};
const fileNames = ["app.js", "style.css", "说明.json"] as const;

function CodeEditor({
  revision,
  run,
  changed,
}: {
  revision: Revision;
  run: (v: unknown) => void;
  changed: () => void;
}) {
  const { js, css, ...description } = revision.app;
  const [files, write] = useState([
      js,
      css,
      JSON.stringify(description, null, 2),
    ]),
    [i, focus] = useState(0),
    [error, warn] = useState("");
  return (
    <div className="sourceEditor">
      <div>
        {fileNames.map((x, n) => (
          <button
            className={i === n ? "chosen" : ""}
            key={x}
            onClick={() => focus(n)}
          >
            {x}
          </button>
        ))}
      </div>
      <textarea
        spellCheck={false}
        aria-label="代码编辑器"
        value={files[i]}
        onChange={(e) => {
          changed();
          write(files.map((v, n) => (n === i ? e.target.value : v)));
          warn("");
        }}
      />
      {error && <small role="alert">{error}</small>}
      <div>
        <small>
          用 init、render 和 update 实现交互。修改逻辑时请核对说明。
        </small>
        <button
          className="primary"
          onClick={() => {
            try {
              run({ ...JSON.parse(files[2]), js: files[0], css: files[1] });
            } catch (e) {
              warn((e as Error).message);
            }
          }}
        >
          运行修改
        </button>
      </div>
    </div>
  );
}
function Player({
  rev,
  loaded,
}: {
  rev: Revision;
  loaded: (s: string, message: string) => void;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const cb = useRef(loaded);
  cb.current = loaded;
  const token = useRef(crypto.randomUUID());
  useEffect(() => {
    const timer = setTimeout(
      () => cb.current("error", "预览启动超时，请重新运行。"),
      12000,
    );
    function receive(e: MessageEvent) {
      if (
        e.source !== ref.current?.contentWindow ||
        e.data?.protocol !== "offerlab-player" ||
        e.data.token !== token.current
      )
        return;
      clearTimeout(timer);
      cb.current(e.data.kind, e.data.message);
    }
    window.addEventListener("message", receive);
    return () => {
      window.removeEventListener("message", receive);
      clearTimeout(timer);
    };
  }, []);
  return (
    <iframe
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      ref={ref}
      onLoad={() =>
        ref.current?.contentWindow?.postMessage(
          { protocol: "offerlab-start", token: token.current, app: rev.app },
          "*",
        )
      }
      title="交互项目预览"
      src="/play.html"
    />
  );
}
export function Studio({
  j,
  update,
  back,
  remote,
  generate,
  settings,
  output,
}: Props) {
  const data = j.studio!,
    versions = data.versions,
    live = versions[data.at];
  const [draft, preview] = useState<Revision>(),
    [editing, edit] = useState(false),
    [phone, mobile] = useState(false),
    [wide, expand] = useState(false);
  const [serial, reload] = useState(0),
    [status, mark] = useState("loading"),
    [message, say] = useState(""),
    [codeError, fault] = useState("");
  const [prompt, type] = useState(""),
    [panel, select] = useState(0),
    [busy, wait] = useState(false),
    [tried, interact] = useState(false);
  const [mode, setMode] = useState("model"),
    [history, toggle] = useState(false);
  const version = draft || live,
    app = version.app;
  const model = remote && mode !== "local";
  const taskOnly = model && mode === "task";
  const sourceList = eligible(j);
  const currentSource = source(j, version);
  const jobRef = useRef(j);
  jobRef.current = j;
  const convo = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const loadProject = useRef<HTMLInputElement>(null);
  function leaveEditor() {
    if (dirty.current && !window.confirm("放弃尚未运行的源码修改？"))
      return false;
    dirty.current = false;
    edit(false);
    return true;
  }
  const locked = !!draft || busy || editing;
  const canExport = !locked && status === "ready";
  const lineage: Revision[] = [];
  for (
    let v: Revision | undefined = live;
    v && lineage.length < 5;
    v = versions.find((x) => x.id === v!.parentId)
  ) {
    if (lineage.includes(v)) break;
    lineage.unshift(v);
  }

  const number = (rev: Revision) =>
    data.next - versions.length + versions.indexOf(rev);
  const hasNewer = data.at < versions.length - 1;
  const suggestions = [
    ...(model ? ["结合岗位和经历，重新设计核心交互"] : []),
    "增加模型成本分析页面",
    "改成企业级 SaaS，支持只读角色",
    "增加异常任务重试机制",
    "新增巡检页，字段为站点、负责人、日期",
    "把主题色改为蓝色",
  ];
  useEffect(() => {
    convo.current?.scrollTo({ top: convo.current.scrollHeight });
  }, [live.id, draft?.id, busy]);
  function stage(r: Revision) {
    dirty.current = false;
    edit(false);
    if (
      JSON.stringify(r.app) === JSON.stringify(version.app) &&
      r.sourceId === version.sourceId
    ) {
      say("与当前版本一致，无需更新。");
      return;
    }
    say("");
    mark("loading");
    fault("");
    interact(false);
    preview(r);
  }
  function restore(index: number, newVersion?: Revision) {
    if (
      newVersion &&
      versions.length >= 12 &&
      !window.confirm(
        "已保留 12 个版本，继续会移除最早的版本及其回答。建议先切换并导出需要保留的内容。",
      )
    )
      return;
    const notes = {
      verified: j.verified,
      confirmed: j.confirmed,
      contribution: j.contribution,
      answered: j.answered,
    };
    const history = versions.map((v) =>
      v.id === live.id ? { ...v, notes } : v,
    );
    const list = newVersion
      ? [...history, { ...newVersion, parentId: live.id }].slice(-12)
      : history;
    const proof = (!newVersion && list[index].notes) || {
      verified: newVersion ? tried : false,
      confirmed: false,
      contribution: "",
      answered: [],
    };
    update({
      studio: {
        versions: list,
        at: newVersion ? list.length - 1 : index,
        next: data.next + (newVersion ? 1 : 0),
      },
      ...proof,
      q: "",
    });
    if (!newVersion) {
      mark("loading");
      reload((n) => n + 1);
    }
    toggle(false);
    preview(undefined);
    fault("");
    interact(false);
    say(
      newVersion ? "已保存，求职材料已同步。" : "已切换版本，求职材料已同步。",
    );
  }
  function propose(p: Revision["plan"], command: string, id = live.sourceId) {
    if (!p) return;
    stage({
      command,
      engine: "local",
      id: crypto.randomUUID(),
      sourceId: id,
      plan: p,
      app: validate(j, compile(p)),
    });
  }
  async function submit() {
    const q = prompt.trim();
    if (!q || locked) return;
    wait(true);
    say("");
    try {
      if (model) {
        const { answer, usage } = await generate({
          purpose: "studio",
          taskOnly,
          prompt: modelPrompt(j, live, q, taskOnly),
          jd: taskOnly ? "" : j.jd,
          scenario: taskOnly ? "" : j.role,
        });
        if (
          jobRef.current.studio?.versions[jobRef.current.studio.at].id !==
          live.id
        )
          throw Error("版本已变化，请在当前版本重新提出需求。");
        stage({
          id: crypto.randomUUID(),
          engine: "model",
          sourceId: live.sourceId,
          command: taskOnly ? "仅发需求 · " + q : q,
          app: readModel(j, answer),
          usage,
        });
      } else {
        if (!live.plan)
          throw Error(
            "该版本已自定义代码。请使用第三方模型或代码编辑器继续，或从历史返回本机生成版本。",
          );
        propose(changePlan(live.plan, q), q);
      }
      type("");
    } catch (e) {
      say((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function respond(kind: string, detail: string) {
    if (kind === "error") {
      mark("error");
      fault(detail);
      return;
    }
    mark("ready");
    fault("");
    if (
      kind === "used" &&
      (!version.plan ||
        /^(next:|fail:|retry:|calc$|save$|team$|role$)/.test(detail))
    ) {
      if (draft) interact(true);
      else if (!j.verified) update({ verified: true });
    }
  }
  const revisionNotes = (v: Revision) =>
    v.app.title + " · " + v.app.steps.length + " 步演示";
  const docs = resume(j);
  const draftText =
    "个人作品 · " +
    app.title +
    "\n" +
    app.summary +
    "\n交互原型使用模拟数据，AI 辅助制作。";
  const badges = (
    <span className={"stBadge " + status}>
      {status === "error"
        ? "运行异常"
        : status === "ready"
          ? "正在运行"
          : "正在加载"}
    </span>
  );
  return (
    <main className={"studio" + (wide ? " expanded" : "")}>
      <div className="studioTop">
        <button
          className="iconbtn"
          onClick={() => {
            if (leaveEditor()) back();
          }}
          aria-label="返回求职记录"
        >
          <ArrowLeft size={17} />
        </button>
        <div className="stTitle">
          <b>{app.title}</b>
          <small>
            {j.role}　/　{draft ? "待采纳草稿" : "V" + number(live)}
            {j.profile.sample ? "　·　虚构样例" : ""}
          </small>
        </div>
        <div className="stExports">
          <button
            className="soft"
            disabled={!canExport}
            onClick={() => output("source")}
          >
            <Files size={16} />
            下载源码
          </button>
          <button
            className="soft"
            disabled={!canExport}
            onClick={() => output("html")}
          >
            <Download size={16} />
            离线作品
          </button>
          <button
            className="primary"
            disabled={!canExport}
            onClick={() => output("zip")}
          >
            <FileArchive size={16} />
            求职包
          </button>
        </div>
      </div>
      <div className="stCols">
        <aside className="stPane stChat">
          <div className="stHead">
            <h3>
              <Sparkles size={17} />
              创作对话
            </h3>
            <button onClick={settings} disabled={busy}>
              {remote ? "接口设置" : "接入模型"}
            </button>
          </div>
          <div className="stSource">
            <details>
              <summary>
                岗位与经历依据 <ChevronDown size={14} />
              </summary>
              <p>{j.jd}</p>
              <label>
                作品参考经历
                <select
                  aria-label="作品参考经历"
                  disabled={locked}
                  value={version.sourceId ?? ""}
                  onChange={(e) => {
                    const id =
                      e.target.value === "" ? null : Number(e.target.value);
                    if (
                      !window.confirm(
                        "更换依据会基于这段经历重新生成本机初稿，当前版本保留在历史中。继续吗？",
                      )
                    )
                      return;
                    try {
                      propose(
                        initialPlan(j, id),
                        "更换原始经历，重新生成初稿",
                        id,
                      );
                    } catch (e) {
                      say((e as Error).message);
                    }
                  }}
                >
                  <option value="">独立练习</option>
                  {sourceList.map((e) => (
                    <option value={e.id} key={e.id}>
                      {e.raw.slice(0, 30)}
                    </option>
                  ))}
                </select>
              </label>
              <p>{currentSource || "未引用简历经历，本次按独立练习制作。"}</p>
            </details>
            <small>
              {currentSource
                ? "原文第 " +
                  (version.sourceId! + 1) +
                  " 条 · " +
                  (version.plan?.insight || "参考经历")
                : "独立练习"}
              {" · 仅供核对"}
            </small>
          </div>
          <div className="stDialog" ref={convo}>
            {lineage.map((v) => (
              <div key={v.id}>
                <p className="stMe">{v.command}</p>
                <div className="stReply">
                  <b>
                    V{number(v)} · {engineName[v.engine]}
                  </b>
                  <p>{revisionNotes(v)}</p>
                  {v.usage && (
                    <small>
                      输入 {v.usage.input} · 输出 {v.usage.output} tokens
                    </small>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <p className="stReply">
                正在准备项目代码，长输出最多等待 8 分钟。请勿重复提交。
              </p>
            )}
            {draft && (
              <div className="stReply">
                <b>草稿已生成</b>
                {draft.usage && (
                  <small>
                    输入 {draft.usage.input} · 输出 {draft.usage.output} tokens
                  </small>
                )}
                <p>{draft.command}。请先操作预览，再采纳新版本。</p>
              </div>
            )}
          </div>
          <div className="stPrompt">
            {message && <p role="status">{message}</p>}
            {taskOnly && !draft && !busy && (
              <p>
                从零生成。只附上本次需求和通用代码要求，原有版本保留在本机。
              </p>
            )}
            {!taskOnly && !draft && !busy && (model || live.plan) && (
              <div className="stIdeas">
                {suggestions
                  .filter(
                    (t) =>
                      !(
                        (t.includes("成本") && live.plan?.cost) ||
                        (t.includes("企业") && live.plan?.team) ||
                        (t.includes("重试") && live.plan?.retry)
                      ),
                  )
                  .filter(
                    (t) =>
                      !live.plan?.pages.some((page) =>
                        t.startsWith("新增" + page.name + "页"),
                      ),
                  )
                  .slice(0, 3)
                  .map((s) => (
                    <button key={s} disabled={locked} onClick={() => type(s)}>
                      {s}
                    </button>
                  ))}
              </div>
            )}
            <textarea
              aria-label="项目需求"
              disabled={locked}
              value={prompt}
              maxLength={1800}
              placeholder={
                taskOnly
                  ? "简述用户、任务和验收条件。请去掉个人或内部信息。"
                  : model
                    ? "描述你希望模型新增或修改的功能…"
                    : live.plan
                      ? "例如，新增补货页，字段为货号、数量、仓库"
                      : "自定义代码请接入模型或在「代码」中修改。"
              }
              onChange={(e) => type(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void submit();
                }
              }}
            />
            <div className="stSend">
              {remote ? (
                <select
                  aria-label="创作模式"
                  value={mode}
                  disabled={locked}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="model">第三方模型 · 继续修改</option>
                  <option value="task">第三方模型 · 仅发需求</option>
                  <option value="local">本机规则</option>
                </select>
              ) : (
                <button onClick={settings}>本机规则 · 切换模型</button>
              )}
              <button
                className="sendBuild"
                aria-label="生成修改"
                disabled={locked || !prompt.trim()}
                onClick={submit}
              >
                <ArrowUp size={18} />
              </button>
            </div>
          </div>
        </aside>
        <section className="stPane stCenter">
          <div className="stHead">
            <div className="viewSwitch">
              <button
                className={!editing ? "chosen" : ""}
                onClick={leaveEditor}
              >
                <Eye size={15} />
                预览
              </button>
              <button
                className={editing ? "chosen" : ""}
                disabled={busy}
                onClick={() => edit(true)}
              >
                <Code2 size={15} />
                代码
              </button>
            </div>
            <div className="stTools">
              {badges}
              <button
                aria-label="切换显示宽度"
                title="切换显示宽度"
                onClick={() => mobile(!phone)}
              >
                {phone ? <Smartphone size={16} /> : <Monitor size={16} />}
              </button>
              <button
                aria-label="重新运行"
                onClick={() => {
                  fault("");
                  mark("loading");
                  reload((v) => v + 1);
                }}
              >
                <RefreshCw size={15} />
              </button>
              <button aria-label="展开预览" onClick={() => expand(!wide)}>
                <SquareArrowOutUpRight size={15} />
              </button>
            </div>
          </div>
          {draft && (
            <div className="stDraft">
              <span>未保存 · 请核对源码与公开文字</span>
              <button
                className="textBtn"
                onClick={() => {
                  if (!leaveEditor()) return;
                  preview(undefined);
                  interact(false);
                  say("");
                  fault("");
                  mark("loading");
                }}
              >
                放弃草稿
              </button>
              <button
                className="primary"
                disabled={status !== "ready" || editing}
                onClick={() => restore(0, draft)}
              >
                采纳版本
              </button>
            </div>
          )}
          {codeError && (
            <div className="stError" role="alert">
              {codeError}。请编辑代码或放弃草稿。
            </div>
          )}
          {editing && (
            <CodeEditor
              key={version.id}
              revision={version}
              changed={() => {
                dirty.current = true;
              }}
              run={(v) =>
                stage({
                  id: crypto.randomUUID(),
                  command: "手动修改源码与项目说明",
                  engine: "editor",
                  app: validate(j, v),
                  sourceId: version.sourceId,
                })
              }
            />
          )}
          <div
            className={"stageFrame" + (phone ? " phone" : "")}
            hidden={editing}
          >
            <Player
              rev={version}
              key={version.id + ":" + serial}
              loaded={respond}
            />
          </div>
          <input
            hidden
            type="file"
            aria-label="选择项目 JSON"
            accept=".json"
            ref={loadProject}
            onChange={async (e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              if (locked || !file) return;
              wait(true);
              say("");
              try {
                if (file.size > 160000)
                  throw Error("项目 JSON 过大，请精简内容。");
                const app = readModel(j, await file.text());
                if (
                  jobRef.current.studio?.versions[jobRef.current.studio.at]
                    .id !== live.id
                )
                  return;
                stage({
                  id: crypto.randomUUID(),
                  engine: "editor",
                  command: "导入项目 JSON · " + app.title,
                  app,
                  sourceId: live.sourceId,
                });
              } catch (error) {
                say((error as Error).message);
              } finally {
                wait(false);
              }
            }}
          />
          <div className="stBottom">
            <span>
              <ShieldCheck size={14} />
              隔离预览 · 模拟数据
            </span>
            <button
              title="导入完整的作品 JSON，预览后再采纳"
              disabled={locked}
              onClick={() => loadProject.current?.click()}
            >
              导入 JSON
            </button>
            <button onClick={() => toggle(!history)}>
              <History size={15} />
              版本记录 ({versions.length})
            </button>
          </div>
          {history && (
            <div className="stVersions">
              <small>保留最近 12 版，每版独立保存贡献和面试回答。</small>
              {versions.map((v, i) => (
                <button
                  key={v.id}
                  disabled={locked || i === data.at}
                  onClick={() => restore(i)}
                >
                  <b>V{number(v)}</b>
                  <span>{v.command}</span>
                  {i === data.at ? <Check size={15} /> : <Undo2 size={15} />}
                </button>
              ))}
            </div>
          )}
        </section>
        <aside className="stPane stMaterials">
          <div className="stHead">
            <h3>
              <Archive size={16} />
              求职材料
            </h3>
            <small>
              {draft ? "草稿预览" : "V" + number(live) + " · 已同步"}
            </small>
          </div>
          <div className="stTabs">
            {["简历", "产品方案", "面试"].map((t, i) => (
              <button
                className={i === panel ? "chosen" : ""}
                key={i}
                onClick={() => select(i)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="stScroll">
            {panel === 0 && (
              <>
                <small>个人作品草稿</small>
                <div className="stResume">{draftText}</div>
                {currentSource && (
                  <details>
                    <summary>核对引用经历</summary>
                    <p>{currentSource}</p>
                  </details>
                )}
                {!draft && (
                  <>
                    <h4>本人贡献</h4>
                    <p>
                      {j.verified
                        ? "请写你实际操作和验证的内容。"
                        : "先在预览中改变一次业务状态，再确认贡献。"}
                    </p>
                    <textarea
                      aria-label="工作室本人贡献"
                      maxLength={220}
                      disabled={!j.verified}
                      value={j.contribution}
                      rows={3}
                      placeholder="说明你的设计取舍和验证过程"
                      onChange={(e) =>
                        update({
                          contribution: e.target.value,
                          confirmed: false,
                        })
                      }
                    />
                    {unsafeClaim(j.contribution) && (
                      <p className="warn">请去掉未经证明的业绩或上线表述。</p>
                    )}
                    {hasClaim(j) ? (
                      <button
                        className="soft"
                        onClick={() => update({ confirmed: false })}
                      >
                        撤回简历关联
                      </button>
                    ) : (
                      <button
                        className="primary"
                        disabled={
                          !j.verified ||
                          j.contribution.trim().length < 6 ||
                          unsafeClaim(j.contribution)
                        }
                        onClick={() => update({ confirmed: true })}
                      >
                        确认写入简历
                      </button>
                    )}
                    <details>
                      <summary>查看当前简历</summary>
                      <b>{docs.name}</b>
                      <p>{docs.subtitle}</p>
                      {docs.sections.map((s, i) => (
                        <section key={i}>
                          <b>{s.title}</b>
                          {s.lines.map((v, k) => (
                            <p key={k}>{v}</p>
                          ))}
                        </section>
                      ))}
                    </details>
                    <div className="stMini">
                      <button
                        onClick={() => output("pdf")}
                        disabled={!canExport}
                      >
                        简历 PDF
                      </button>
                      <button
                        onClick={() => output("docx")}
                        disabled={!canExport}
                      >
                        简历 Word
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
            {panel === 1 && (
              <>
                <small>业务目标</small>
                <h3>{app.title}</h3>
                <p>{app.summary}</p>
                <h4>操作流程</h4>
                {app.steps.map((s, i) => (
                  <p key={i}>
                    {i + 1}. {s}
                  </p>
                ))}
                <h4>验收方法</h4>
                <p>{app.check}</p>
                <small>所有业务参数均为模拟，未连接真实系统。</small>
              </>
            )}
            {panel === 2 && (
              <>
                <small>现场演示</small>
                <p>{app.steps.join(" → ")}</p>
                <h4>面试追问</h4>
                {draft ? (
                  <p>{app.question}</p>
                ) : (
                  questions(j).map((q, i) => (
                    <div key={i}>
                      <p>
                        {i + 1}. {q}
                      </p>
                      <textarea
                        aria-label={"面试回答 " + (i + 1)}
                        rows={3}
                        placeholder="填写回答，随岗位保存在本机"
                        value={j.answered[i] || ""}
                        onChange={(e) => {
                          const a = [...j.answered];
                          a[i] = e.target.value;
                          update({ answered: a });
                        }}
                      />
                    </div>
                  ))
                )}
              </>
            )}
          </div>
          <div className="stCaution">
            {hasNewer
              ? "当前是历史版本。采纳修改将另存新版本。"
              : "求职包包含私人材料，请只分享检查过的作品或源码。"}
          </div>
        </aside>
      </div>
    </main>
  );
}
