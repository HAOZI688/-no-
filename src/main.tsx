import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  FileText,
  Plus,
  FolderOpen,
  Paperclip,
  Download,
  LockKeyhole,
  Columns2,
  BriefcaseBusiness,
  NotebookTabs,
  ChevronDown,
  ChevronRight,
  Trash2,
  X,
  CheckCircle2,
  RefreshCw,
  LoaderCircle,
  UserRound,
  Sparkles,
  Eye,
} from "lucide-react";
import {
  type Job,
  type Kind,
  type Profile,
  examples,
  specs,
  kinds,
  groups,
  blank,
  request,
  construct,
  parseProfile,
  menuFor,
  choose,
  titleOf,
  questions,
  hasClaim,
  unsafeClaim,
  splitFacts,
  previewOf,
  resume,
  includes,
  lineHits,
} from "./engine";
import { Cable, Archive } from "lucide-react";
import { Library, Design } from "./ProjectLibrary";
import {
  type Project,
  activeProject,
  flowOf,
  recordOf,
  flowSteps,
  talkTrack,
  isDefault,
  fields,
} from "./projects";
import { useModels, type Generate } from "./Models";
import { sample } from "./sample";
import { startStudio } from "./studio/create";
import { Studio } from "./studio/Studio";
import { Code2 } from "lucide-react";
import { Compare } from "./Compare";
import { Basis } from "./Basis";
import {
  angles,
  actionsOf,
  connection,
  options,
  evidence,
  label,
  jdFocus,
  personalizeMenu,
} from "./experience";
import { Art, Flight, Mark } from "./Art";
import { Demo, Portfolio, icons } from "./Demo";
import { readFile, exportJob } from "./files";
type Page = "home" | "list" | "space";
type Modal = "projects" | "" | "profile" | "share" | "remove";
const get = <T,>(key: string, init: T): T => {
  try {
    return JSON.parse(localStorage.getItem("ol:" + key) ?? "null") ?? init;
  } catch {
    return init;
  }
};
const tabs = ["岗位分析", "定制简历", "项目 Demo", "面试准备"];
const defRole = "AI 产品经理";
const accepts = ".pdf,.docx,.txt,.md,image/*";
function App() {
  const models = useModels();
  const [projects, Projects] = useState<Project[]>(() => get("projects", []));
  const [selected, select] = useState("");
  const [seed, Seed] = useState<string>();
  const picked = projects.find((x) => x.id === selected);
  const library = (initial?: string) => {
    Seed(initial);
    Modal("projects");
  };
  const [jobs, setJobs] = useState<Job[]>(() => get("jobs", [])),
    [profile, setProfile] = useState<Profile>(() => get("profile", blank));
  const [draft, Draft] = useState(profile),
    [modal, Modal] = useState<Modal>(""),
    [page, Page] = useState<Page>(() =>
      location.hash === "#list"
        ? "list"
        : jobs.some((j) => j.id === location.hash.slice(1))
          ? "space"
          : "home",
    );
  const [id, Id] = useState(location.hash.slice(1)),
    [tab, Tab] = useState(0),
    [jd, JD] = useState(""),
    [role, Role] = useState(""),
    [company, Company] = useState(""),
    [busy, Busy] = useState(""),
    [toast, Toast] = useState(""),
    [resumeAfter, ResumeAfter] = useState(false),
    [filter, Filter] = useState(""),
    [sampleOn, SampleOn] = useState(false),
    [llm, Llm] = useState(false),
    [storageError, StorageError] = useState(false);
  const jdFile = useRef<HTMLInputElement>(null),
    cvFile = useRef<HTMLInputElement>(null),
    area = useRef<HTMLTextAreaElement>(null),
    timer = useRef(0);
  const current = jobs.find((j) => j.id === id),
    p = sampleOn ? sample : profile;
  function say(msg: string) {
    Toast(msg);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => Toast(""), 4000);
  }
  const setPage = (page: Page, id = "") => {
    Toast("");
    Page(page);
    Id(id);
    Modal("");
    Filter("");
    Tab(0);
    window.scrollTo(0, 0);
  };
  function go(page: Page, id = "") {
    setPage(page, id);
    history.pushState(null, "", "#" + (page === "space" ? id : page));
  }
  useEffect(() => {
    const load = () => {
      const h = location.hash.slice(1);
      setPage(
        jobs.some((j) => j.id === h) ? "space" : h === "list" ? "list" : "home",
        h,
      );
    };
    window.addEventListener("popstate", load);
    return () => window.removeEventListener("popstate", load);
  }, [jobs]);
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((x) => Llm(x.llm))
      .catch(() => {});
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("ol:jobs", JSON.stringify(jobs));
      localStorage.setItem("ol:profile", JSON.stringify(profile));
      localStorage.setItem("ol:projects", JSON.stringify(projects));
      StorageError(false);
    } catch {
      StorageError(true);
    }
  }, [jobs, profile, projects]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape" && !document.querySelector(".models")) Modal("");
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  async function task(label: string, fn: () => Promise<void>) {
    if (busy) return;
    Busy(label);
    try {
      await fn();
    } catch (e) {
      say(e instanceof Error ? e.message : "处理失败，请重试");
    } finally {
      Busy("");
    }
  }
  function edit(after = false) {
    Draft(profile);
    ResumeAfter(after);
    Modal("profile");
  }
  function read(file: File, cv: boolean) {
    if (file)
      task("正在本机提取文字", async () => {
        const text = await readFile(file);
        if (cv) Draft(parseProfile(text));
        else {
          JD(text);
          if (!role)
            Role(
              text.match(
                /(?:职位名称|岗位名称|岗位名|岗位)[：: ]+([^\n，。]{2,30})/,
              )?.[1] || "",
            );
        }
        say("已读取，请核对提取的文字");
      });
  }
  function run(
    person = p,
    jtext = jd,
    jobTitle = role,
    firm = company,
    studio = false,
  ) {
    const text = jtext.trim();
    if (text.length < 6 || /^https?:\/\/\S+$/.test(text)) {
      area.current?.focus();
      return say("请粘贴至少 6 个字的岗位职责，或上传招聘截图");
    }
    if (picked && !splitFacts(person.raw).includes(picked.raw))
      person = { ...blank, raw: picked.raw };
    if (!person.raw.trim() && !studio) {
      edit(true);
      return;
    }
    if (text.length > 12000) return say("请将岗位正文整理到 12000 字以内");
    task("正在匹配经历与岗位任务", async () => {
      const sim = await request("semantic", [
        text,
        ...splitFacts(person.raw),
      ]).catch(() => []);
      const job = construct(
        person,
        text,
        jobTitle || defRole,
        firm,
        sim,
        undefined,
        picked,
      );
      select("");
      const created = studio ? startStudio(job) : job;
      setJobs((old) => [created, ...old]);
      JD("");
      Role("");
      Company("");
      SampleOn(false);
      go("space", created.id);
    });
  }
  function exampleStudio() {
    const person: Profile = {
      name: "林知夏",
      contact: "",
      sample: true,
      raw: "客户服务 ｜ 参与服务工单的派发和处理流程设计，分析客户跟进记录。",
    };
    const job = startStudio(
      construct(
        person,
        "负责城市充电站运维，设计巡检派单、进度跟进和故障处理流程。",
        "新能源产品经理",
        "",
      ),
    );
    setJobs((old) => [job, ...old]);
    go("space", job.id);
  }
  function update(delta: Partial<Job>) {
    setJobs((old) => old.map((j) => (j.id === id ? { ...j, ...delta } : j)));
  }
  function output(type: Parameters<typeof exportJob>[1]) {
    if (!current) return;
    task("正在准备文件", async () => {
      await exportJob(current, type);
      say("文件已交给浏览器下载");
    });
  }
  function useExample(i: number) {
    JD(examples[i]);
    Role(i === 5 ? "AI 视频产品经理" : i === 1 ? "AI 平台产品经理" : defRole);
    Company("");
    SampleOn(!picked && !profile.raw.trim());
    area.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  const trimmed = jobs.filter((j) =>
    includes([j.company, j.role, j.jd, titleOf(j)].join(" "), filter),
  );
  function jobRows(list: Job[]) {
    return (
      <div className="jobRows">
        {list.map((j) => {
          const Icon = icons[j.kind];
          return (
            <div className="jobRow" key={j.id}>
              <button onClick={() => go("space", j.id)}>
                <span
                  className="dicon"
                  style={
                    { "--ink2": specs[j.kind].accent } as React.CSSProperties
                  }
                >
                  <Icon />
                </span>
                <div>
                  <b>
                    {j.company ? j.company + " · " : ""}
                    {j.role}
                  </b>
                  <small>
                    {j.studio ? "代码作品 · " : ""}
                    {titleOf(j)}　
                    {j.profile.sample ? "示例简历" : j.profile.name}
                  </small>
                </div>
                <span className="status">
                  {hasClaim(j)
                    ? "已关联作品"
                    : j.verified
                      ? "已体验"
                      : "已生成"}
                </span>
                <time>{new Date(j.created).toLocaleDateString("zh-CN")}</time>
                <ChevronRight size={16} />
              </button>
              <button
                aria-label="删除项目"
                onClick={() => {
                  Id(j.id);
                  Modal("remove");
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <>
      <header className="top">
        <div className="nav">
          <button className="brandBtn" onClick={() => go("home")}>
            <Mark />
          </button>
          <nav>
            {(
              [
                ["home", "工作台", Columns2],
                ["list", "我的求职", BriefcaseBusiness],
                ["profile", "经历库", NotebookTabs],
                ["projects", "项目库", Archive],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                className={
                  page === k || (k === "list" && page === "space") ? "here" : ""
                }
                onClick={() =>
                  k === "profile"
                    ? edit()
                    : k === "projects"
                      ? library()
                      : go(k)
                }
                key={k}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <div className="righttop">
            <button
              className={"modelBtn" + (models.remote ? " external" : "")}
              aria-label="模型设置"
              title="模型设置"
              onClick={models.open}
            >
              <Cable size={16} />
              <span>{models.remote ? "第三方 API" : "模型设置"}</span>
            </button>
            <button
              className="avatar"
              aria-label="编辑个人档案"
              onClick={() => edit()}
            >
              {profile.name ? (
                profile.name.slice(0, 1)
              ) : (
                <UserRound size={18} />
              )}
            </button>
          </div>
        </div>
      </header>
      {storageError && (
        <div role="alert" className="warn">
          浏览器存储空间不足。当前修改未保存，请先导出材料。
        </div>
      )}
      {page === "home" && (
        <main className="home">
          <section className="hero">
            <Flight />
            <h1>
              把一份 JD，变成你的
              <span>
                作品
                <svg viewBox="0 0 110 14" fill="none">
                  <path
                    d="M3 10Q53-1 107 7"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p>
              根据岗位要求和你的真实经历，生成定制简历、交互 Demo 和面试提纲。
            </p>
          </section>
          <section
            className="composer"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              read(e.dataTransfer.files[0], false);
            }}
          >
            <textarea
              ref={area}
              aria-label="岗位 JD"
              maxLength={12000}
              value={jd}
              onChange={(e) => JD(e.target.value)}
              onPaste={(e) => {
                if (e.clipboardData.files.length) {
                  e.preventDefault();
                  read(e.clipboardData.files[0], false);
                }
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run();
              }}
              placeholder="粘贴岗位 JD，或将招聘截图拖到这里…"
            />
            {picked && (
              <div className="pickedProject">
                <div>
                  <b>项目库 · {picked.title}</b>
                  <small>
                    {splitFacts(p.raw).includes(picked.raw)
                      ? "结合当前简历，优先使用这段项目经历"
                      : "原句不在当前简历中，将只使用这个项目，其他档案不带入"}
                  </small>
                </div>
                <button aria-label="取消使用项目" onClick={() => select("")}>
                  <X size={16} />
                </button>
              </div>
            )}
            {jd && (
              <div className="fields inline">
                <input
                  aria-label="目标岗位"
                  placeholder="目标岗位（默认 AI 产品经理）"
                  value={role}
                  onChange={(e) => Role(e.target.value)}
                  maxLength={50}
                />
                <input
                  aria-label="目标公司"
                  value={company}
                  placeholder="目标公司（选填）"
                  onChange={(e) => Company(e.target.value)}
                  maxLength={50}
                />
              </div>
            )}
            <div className="actions">
              <button className="soft" onClick={() => jdFile.current?.click()}>
                <Paperclip size={16} />
                上传 JD
              </button>
              <button className="soft profileBtn" onClick={() => edit()}>
                <FileText size={16} />
                {p.raw
                  ? p.sample
                    ? "示例简历"
                    : p.name || "我的简历"
                  : "关联简历"}
                <ChevronDown size={13} />
              </button>
              {sampleOn && (
                <button
                  className="clear"
                  aria-label="取消示例简历"
                  onClick={() => SampleOn(false)}
                >
                  <X size={13} />
                </button>
              )}
              <button className="primary generate" onClick={() => run()}>
                生成求职方案
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
          <div className="studioLaunch">
            <span>
              <Code2 size={17} />
              <b>项目工作室</b>
              <small>用对话写代码，实时预览</small>
            </span>
            <div>
              <button className="textBtn" onClick={exampleStudio}>
                体验示例
              </button>
              <button
                className="soft"
                onClick={() => run(p, jd, role, company, true)}
              >
                用 JD 创建项目 <ArrowRight size={14} />
              </button>
            </div>
          </div>
          <div className="private">
            <LockKeyhole size={13} />
            {models.remote
              ? "匹配在本机进行，调用第三方 AI 前需逐次确认"
              : "材料在本机处理，仅保存在当前浏览器"}
          </div>
          <section className="inspire">
            <div className="linehead">
              <h2>从示例开始</h2>
              <a
                href="#compare"
                target="_blank"
                rel="noopener"
                className="compareLink"
              >
                对比三份简历 <ArrowUpRight size={14} />
              </a>
            </div>
            <div className="cards">
              {(
                [
                  ["企业知识库", "RAG 问答与引用溯源", 0, "rag"],
                  ["大模型平台", "路由策略与超时降级", 1, "routing"],
                  ["AI 视频创作", "分镜编排与角色管理", 5, "film"],
                ] as const
              ).map(([t, d, i, k]) => (
                <button
                  className={"example " + k}
                  key={i}
                  onClick={() => useExample(i)}
                >
                  <div>
                    <strong>{t}</strong>
                    <p>{d}</p>
                    <ArrowUpRight size={18} />
                  </div>
                  <Art kind={k} />
                </button>
              ))}
            </div>
          </section>
          {jobs.length > 0 && (
            <section className="recent">
              <div className="linehead">
                <h2>最近的求职</h2>
                <button className="textBtn" onClick={() => go("list")}>
                  查看全部
                  <ChevronRight size={14} />
                </button>
              </div>
              {jobRows(jobs.slice(0, 3))}
            </section>
          )}
        </main>
      )}
      {page === "list" && (
        <main className="library">
          <div className="linehead">
            <h1>
              我的求职 <small>{jobs.length}</small>
            </h1>
            <button className="primary" onClick={() => go("home")}>
              <Plus size={16} />
              新建求职
            </button>
          </div>
          <input
            placeholder="搜索岗位、公司或作品"
            value={filter}
            onChange={(e) => Filter(e.target.value)}
          />
          {jobRows(trimmed)}
          {!trimmed.length && (
            <div className="empty">
              <FolderOpen size={38} />
              <h3>{filter ? "没有匹配的记录" : "还没有求职记录"}</h3>
              <button
                className="soft"
                onClick={() => (filter ? Filter("") : go("home"))}
              >
                {filter ? "清除搜索" : "去工作台开始"}
              </button>
            </div>
          )}
        </main>
      )}
      {page === "space" && current?.studio && (
        <Studio
          j={current}
          key={id}
          update={update}
          back={() => go("list")}
          generate={models.generate}
          settings={models.open}
          output={output}
          remote={models.remote}
        />
      )}
      {page === "space" && current && !current.studio && (
        <Workspace
          forkStudio={() => {
            try {
              const copy = startStudio(current, true);
              setJobs((old) => [copy, ...old]);
              go("space", copy.id);
            } catch (e) {
              say((e as Error).message);
            }
          }}
          key={id}
          j={current}
          update={update}
          back={() => go("list")}
          tab={tab}
          show={(i) => {
            Tab(i);
            window.scrollTo({ top: 0 });
          }}
          output={output}
          preview={() => Modal("share")}
          task={task}
          say={say}
          llm={llm || models.remote}
          generate={models.generate}
          remote={models.remote}
          library={library}
        />
      )}
      <input
        type="file"
        hidden
        ref={jdFile}
        aria-label="上传岗位文件"
        accept={accepts}
        onChange={(e) => {
          read(e.target.files![0], false);
          e.target.value = "";
        }}
      />
      <input
        type="file"
        hidden
        ref={cvFile}
        aria-label="上传简历文件"
        accept={accepts}
        onChange={(e) => {
          read(e.target.files![0], true);
          e.target.value = "";
        }}
      />
      {modal && (
        <div
          className="screen"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) Modal("");
          }}
        >
          <section role="dialog" aria-label="详情" className={"modal " + modal}>
            <button
              className="dismiss"
              aria-label="关闭"
              onClick={() => Modal("")}
            >
              <X size={18} />
            </button>
            {modal === "projects" && (
              <Library
                projects={projects}
                profile={seed && current ? current.profile : profile}
                seed={seed}
                save={Projects}
                generate={llm || models.remote ? models.generate : undefined}
                choose={(asset) => {
                  select(asset.id);
                  SampleOn(false);
                  if (seed && current) {
                    JD(current.jd);
                    Role(current.role);
                    Company(current.company);
                  }
                  go("home");
                  say("已选项目。核对 JD 后可生成新的独立方案");
                }}
              />
            )}
            {modal === "profile" && (
              <>
                <h2>我的经历库</h2>
                <p>
                  一行一条经历。建议每条写清项目、本人职责与结果。已生成的岗位保留各自版本。
                </p>
                <div className="fields">
                  <input
                    placeholder="姓名"
                    aria-label="姓名"
                    value={draft.name}
                    onChange={(e) => Draft({ ...draft, name: e.target.value })}
                  />
                  <input
                    aria-label="联系方式"
                    placeholder="联系方式（选填）"
                    value={draft.contact}
                    onChange={(e) =>
                      Draft({ ...draft, contact: e.target.value })
                    }
                  />
                </div>
                <textarea
                  aria-label="经历原文"
                  rows={10}
                  placeholder="粘贴简历，或导入下方文件。导入后请检查姓名、分行与联系方式。"
                  value={draft.raw}
                  onChange={(e) => Draft({ ...draft, raw: e.target.value })}
                />
                <div className="actions">
                  <button
                    className="soft"
                    onClick={() => cvFile.current?.click()}
                  >
                    <Paperclip size={15} />
                    导入简历
                  </button>
                  <span className="micro">PDF / DOCX / TXT / 图片</span>
                  <button
                    className="textBtn"
                    onClick={() => Draft({ ...sample })}
                  >
                    填入示例
                  </button>
                </div>
                <div className="actions end">
                  <button
                    className="textBtn"
                    onClick={() => {
                      if (
                        confirm(
                          "清空经历库？已生成的岗位副本需在「我的求职」中单独删除。",
                        )
                      ) {
                        Draft(blank);
                        setProfile(blank);
                        SampleOn(false);
                        Modal("");
                      }
                    }}
                  >
                    清空经历库
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      if (!draft.raw.trim()) return say("请补充经历原文");
                      if (draft.raw.length > 30000)
                        return say("请将经历库整理到 30000 字以内");
                      if (
                        splitFacts(draft.raw).length >= 160 &&
                        draft.raw.split(/\n+/).filter((l) => l.trim()).length >
                          160
                      )
                        return say("请整理到 160 条经历以内");
                      setProfile(draft);
                      SampleOn(false);
                      Modal("");
                      if (resumeAfter) run(draft);
                      else say("经历已保存至当前浏览器");
                    }}
                  >
                    {resumeAfter ? "保存并生成" : "保存经历"}
                  </button>
                </div>
              </>
            )}
            {modal === "remove" && (
              <>
                <h2>删除求职记录？</h2>
                <p>将移除该岗位的简历、原型和面试记录，保留基础经历库。</p>
                <div className="actions end">
                  <button onClick={() => Modal("")}>取消</button>
                  <button
                    className="primary"
                    onClick={() => {
                      setJobs(jobs.filter((j) => j.id !== id));
                      Modal("");
                    }}
                  >
                    确认删除
                  </button>
                </div>
              </>
            )}
            {modal === "share" && current && (
              <>
                <div className="sharebar">
                  <h3>招聘方预览</h3>
                  <button className="primary" onClick={() => output("html")}>
                    <Download size={16} />
                    下载离线作品
                  </button>
                </div>
                <p className="micro">
                  请核对下方姓名、任务和贡献。HTML
                  可离线打开，不会上传公网。求职包另含个人简历和私有面试笔记，请勿整包转发。
                </p>
                <Portfolio s={previewOf(current)} />
              </>
            )}
          </section>
        </div>
      )}
      {models.dialogs}
      {busy && (
        <div className="screen loader">
          <div>
            <LoaderCircle className="spin" />
            {busy}
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </>
  );
}
type Props = {
  j: Job;
  forkStudio: () => void;
  update: (d: Partial<Job>) => void;
  back: () => void;
  tab: number;
  show: (n: number) => void;
  output: (t: Parameters<typeof exportJob>[1]) => void;
  preview: () => void;
  task: (s: string, fn: () => Promise<void>) => void;
  say: (s: string) => void;
  llm: boolean;
  generate: Generate;
  remote: boolean;
  library: (s?: string) => void;
};

function Workspace({
  j,
  forkStudio,
  update,
  back,
  tab,
  show,
  output,
  preview,
  task,
  say,
  llm,
  generate,
  remote,
  library,
}: Props) {
  const [proposal, Proposal] = useState<{ id: number; text: string } | null>(
      null,
    ),
    [cmd, Cmd] = useState(""),
    [more, More] = useState(false),
    [confirm, Confirm] = useState<Kind | null>(null);
  const sourceMatch = evidence(j);
  const asset = activeProject(j),
    flow = flowOf(j);
  const angle = sourceMatch ? angles[sourceMatch.angle] : null;
  const originLines = splitFacts(j.profile.raw);
  const selectedOriginal = j.facts
    .filter(
      (f) =>
        f.on &&
        f.text.trim() &&
        ["项目经历", "相关经历", "工作经历"].includes(f.group),
    )
    .map((f) => originLines[f.id] || "")
    .join("\n");
  const validSelected = actionsOf(selectedOriginal);
  const hasProgress =
    j.verified ||
    !!j.contribution ||
    j.answered.some(Boolean) ||
    !!j.q ||
    !!j.notes.length ||
    !!j.theme ||
    !!j.design;
  const resetWork = {
    design: undefined,
    verified: false,
    confirmed: false,
    contribution: "",
    q: "",
    answered: [],
    notes: [],
    theme: "",
  };
  function refocus(id: number | null, kind: Kind) {
    if (j.basisId === id && j.kind === kind) return;
    if (
      hasProgress &&
      !window.confirm(
        "更换作品依据将清空本岗位已有的定制方案、自定义标题、体验记录、作品关联、助手对话和面试回答。继续吗？",
      )
    )
      return;
    const menu = personalizeMenu(j, menuFor(j.jd), choose(j.jd));
    update({
      ...resetWork,
      kind,
      basisId: id,
      menu: [kind, ...menu.filter((t) => t !== kind)].slice(0, 3),
    });
  }
  function setFacts(facts: Job["facts"]) {
    const changed = !!sourceMatch && !evidence({ ...j, facts });
    if (
      changed &&
      hasProgress &&
      !window.confirm(
        "这条经历正用于当前作品。移除后将切换为独立练习，并清空已有的定制方案、自定义标题、作品关联、体验记录、助手对话和练习回答。继续吗？",
      )
    )
      return;
    update({ facts, ...(changed ? { ...resetWork, basisId: null } : {}) });
  }
  const s = specs[j.kind],
    selected = j.facts.filter((f) => f.on),
    doc = resume(j);
  const found = s.tags.filter((t) => includes(jdFocus(j.jd), t)),
    missing = found.filter((t) => !includes(validSelected, t));
  const metadata = (k: "company" | "role") => (
    <input
      aria-label={k === "role" ? "岗位名称" : "公司名称"}
      value={j[k]}
      maxLength={50}
      placeholder={k === "role" ? "岗位名称" : "公司名称（选填）"}
      onChange={(e) => update({ [k]: e.target.value })}
    />
  );
  function plan(k: Kind) {
    if (k === j.kind) {
      show(2);
      return;
    }
    if (hasProgress) {
      Confirm(k);
      return;
    }
    apply(k);
  }
  function apply(k: Kind) {
    update({
      kind: k,
      basisId: options(j, k)[0]?.id ?? null,
      design: undefined,
      notes: [],
      theme: "",
      contribution: "",
      verified: false,
      confirmed: false,
      q: "",
      answered: [],
      accent: "",
    });
    Confirm(null);
    show(2);
  }
  function edit(i: number, delta: Partial<Job["facts"][number]>) {
    setFacts(j.facts.map((f, n) => (i === n ? { ...f, ...delta } : f)));
  }
  function rewrite(i: number) {
    task("正在生成改写建议", async () => {
      const f = j.facts[i];
      const { answer } = await generate({
        jd: j.jd,
        scenario: "简历措辞",
        prompt:
          "请精简以下一条真实经历。只保留原句事实，不得添加未提及的数字、责任、技术或成果。不要提问，直接返回一句改写后的简历。原句《" +
          f.text.slice(0, 145) +
          "》",
      });
      if (!answer) throw Error("未生成可用建议");
      Proposal({ id: f.id, text: answer });
    });
  }
  function move(i: number, n: number) {
    const list = [...j.facts];
    [list[n], list[i]] = [list[i], list[n]];
    update({ facts: list });
  }
  function ask(prompt: string, quiz = false) {
    if (!llm) return say("本机未安装问答模型，仍可使用固定面试提纲");
    task("正在准备模型回答", async () => {
      const { answer } = await generate({
        jd: j.jd,
        scenario: titleOf(j),
        prompt: sourceMatch
          ? prompt +
            " 仅结合原项目“" +
            sourceMatch.terms.join("、") +
            "”的经验和新练习“" +
            angle?.name +
            "”对比。不得假定做过模拟项目。" +
            (asset && flow
              ? "新方案要解决「" + flow.risk + "」，请追问取舍。"
              : "")
          : prompt,
      });
      if (!answer) throw Error("模型未返回有效回答");
      if (quiz) {
        update({ q: answer, answered: j.answered.slice(0, 3) });
        show(3);
      } else
        update({
          notes: [...j.notes.slice(-6), "你　" + prompt, "AI　" + answer],
        });
    });
  }
  function command() {
    const q = cmd.trim();
    if (!q) return;
    Cmd("");
    if (/改名|改成|改为|改标题|换成|调整为|切换/.test(q)) {
      const color = q.match(/蓝色?|紫色?|绿色?|橙色?/)?.[0][0];
      if (color) {
        update({
          accent: (
            {
              蓝: "#2856ad",
              紫: "#7441c1",
              绿: "#18795a",
              橙: "#ca521e",
            } as Record<string, string>
          )[color],
        });
        show(2);
        return;
      }
      if (/改名|标题|名称/.test(q)) {
        const name = q
          .split(/改为|改成|改名为?|名称|标题|换成/)
          .pop()
          ?.replace(/^[\s「“:：]+|[」”。]+$/g, "")
          .trim();
        if (name) {
          update({ theme: name.slice(0, 40), confirmed: false });
          show(2);
          return;
        }
      }
      if (choose(q)[0].score) {
        plan(menuFor(q)[0]);
        return;
      }
    }
    if (/突出|优先展示|强调/.test(q)) {
      const query = q
        .split(/突出|优先展示|强调/)
        .pop()!
        .replace(/相关|经历|经验|项目|能力|[。，！\s]/g, "");
      if (!query || !j.facts.some((f) => includes(f.text, query)))
        return say("没有找到对应原文。请使用经历中的关键词");
      // Promote independent snippets only. Keep employer headings with their duties.
      const snippets = j.facts
        .filter((f) => f.group === "相关经历")
        .sort((a, b) => +includes(b.text, query) - +includes(a.text, query));
      let cursor = 0;
      const facts = j.facts
        .map((f) => (f.group === "相关经历" ? snippets[cursor++] : f))
        .map((f) => (includes(f.text, query) ? { ...f, on: true } : f));
      update({ facts });
      show(1);
      return;
    }
    if (
      /面试题|生成追问|问我/.test(q) &&
      (!j.answered[3] || window.confirm("替换上一条追问和回答？"))
    )
      return ask(
        "围绕“" + s.why + "”提出一个具体的面试追问，只输出问题。",
        true,
      );
    ask(q);
  }
  return (
    <main className="work">
      <div className="bar">
        <button className="iconbtn" aria-label="返回我的求职" onClick={back}>
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2>
            {j.company ? j.company + " · " : ""}
            {j.role || defRole}
          </h2>
          <span>
            {j.profile.sample ? "示例简历 · " : ""}
            {j.profile.name || "我的简历"}　/　当前岗位独立保存
          </span>
        </div>
        <div className="right">
          <button
            className="soft"
            onClick={forkStudio}
            title="保留当前方案，另建代码作品"
          >
            <Code2 size={16} />
            项目工作室
          </button>
          <button className="soft" onClick={preview}>
            <Eye size={16} />
            分享预览
          </button>
          <button className="primary" onClick={() => output("zip")}>
            <Download size={16} />
            导出求职包
          </button>
        </div>
      </div>
      <div className="layout">
        <aside className="assistant">
          <h3>
            <Sparkles size={19} />
            求职助手
          </h3>
          <p className="small">
            {sourceMatch
              ? "建议从原简历第 " +
                (sourceMatch.id + 1) +
                " 条切入，重点展示「" +
                angle?.name +
                "」。"
              : "当前按岗位要求设计「" + s.name + "」，不将作品当作既有经历。"}
            简历已选 {selected.length} 条材料。
          </p>
          <div className="checks">
            {[
              "已拆解岗位要求",
              "已生成定制简历",
              j.verified ? "已体验关键交互" : "体验项目 Demo",
              hasClaim(j) ? "作品已写入简历" : "确认本人贡献",
            ].map((x, i) => (
              <button key={i} onClick={() => show(i === 3 ? 2 : i)}>
                {i < 2 ||
                (i === 2 && j.verified) ||
                (i === 3 && hasClaim(j)) ? (
                  <CheckCircle2 size={16} />
                ) : (
                  <span className="circle" />
                )}
                {x}
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
          <div className="thread">
            {j.notes.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </div>
          <div className="ask">
            <p className="small">
              {remote
                ? "第三方 API · 发送前将先确认"
                : llm
                  ? "本地 Qwen · 建议需自行核实"
                  : "本机编辑指令"}
            </p>
            <div className="choices">
              {[
                "改成蓝色",
                "突出" + (selected[0]?.hit[0] || s.tags[0]),
                ...(llm ? ["生成追问"] : []),
              ].map((t) => (
                <button key={t} onClick={() => Cmd(t)}>
                  {t}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                command();
              }}
            >
              <textarea
                maxLength={220}
                rows={3}
                aria-label="助手指令"
                value={cmd}
                onChange={(e) => Cmd(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    command();
                  }
                }}
                placeholder="试试「标题改为策略实验台」，或询问面试建议…"
              />
              <button
                className="primary"
                aria-label="发送指令"
                disabled={!cmd.trim()}
              >
                <ArrowUp size={16} />
              </button>
            </form>
          </div>
        </aside>
        <div className="stage">
          <nav className="tabs">
            {tabs.map((t, i) => (
              <button
                key={t}
                className={tab === i ? "active" : ""}
                onClick={() => show(i)}
              >
                {t}
              </button>
            ))}
          </nav>
          <div className="inner">
            {tab === 0 && (
              <>
                <div className="minihead">JOB BRIEF　/　01</div>
                <h2>这个岗位需要你证明什么？</h2>
                <div className="fields inline">
                  {metadata("role")}
                  {metadata("company")}
                </div>
                <details>
                  <summary>查看原始 JD</summary>
                  <p>{j.jd}</p>
                </details>
                <Basis j={j} change={refocus} go={() => show(1)} />
                {asset ? (
                  <details className="projectDetail">
                    <summary>项目复盘 · {asset.title}　仅本人可见</summary>
                    <p>{recordOf(asset)}</p>
                  </details>
                ) : (
                  <div className="assetsLink">
                    {j.project && (
                      <p>
                        当前依据未关联所选项目。可调整已选条目或选择其他作品方向。
                      </p>
                    )}
                    <button
                      className="textBtn"
                      onClick={() => library(sourceMatch?.raw)}
                    >
                      <Archive size={15} />
                      {sourceMatch
                        ? "复盘这段经历，存入项目库"
                        : "从项目库选择经历"}
                    </button>
                  </div>
                )}
                {asset && (
                  <Design
                    key={j.kind + ":" + j.basisId}
                    job={j}
                    generate={remote ? generate : undefined}
                    apply={(d) => {
                      if (flow && fields.every((k) => flow[k] === d[k]))
                        return true;
                      if (
                        hasProgress &&
                        !window.confirm(
                          "采纳后将清空上一方案的体验记录、作品标题、本人贡献、助手对话和面试回答，是否继续？",
                        )
                      )
                        return false;
                      update({
                        ...resetWork,
                        design: isDefault(j, d) ? undefined : d,
                      });
                      say("已更新工作流程与面试材料");
                      return true;
                    }}
                  />
                )}
                <div className="signals">
                  <section>
                    <h4>已选原文中提及</h4>
                    {found
                      .filter((t) => !missing.includes(t))
                      .map((t) => (
                        <span key={t}>{t}</span>
                      ))}
                    {found.length === missing.length && (
                      <p>暂未找到直接重合词</p>
                    )}
                  </section>
                  <section>
                    <h4>建议补充证据</h4>
                    {missing.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                    {!missing.length && <p>核实本人职责与效果数据</p>}
                  </section>
                </div>
                <p className="micro">
                  根据原文重合词做初筛，年限、学历和线上业绩需另行核实。
                </p>
                {j.kind === "general" && (
                  <p className="warn">
                    当前使用通用练习，展示页会包含从 JD
                    提取的任务短句。分享前请核对内容。
                  </p>
                )}
                <div className="linehead">
                  <h3>推荐作品方向</h3>
                  <button className="textBtn" onClick={() => More(!more)}>
                    {more ? "只看推荐" : "全部场景"}
                    <ChevronDown size={15} />
                  </button>
                </div>
                {(more ? kinds : j.menu).map((k, i) => {
                  const Icon = icons[k];
                  const ref = k === j.kind ? sourceMatch : options(j, k)[0];
                  return (
                    <button
                      key={k}
                      className={"plan " + (k === j.kind ? "picked" : "")}
                      onClick={() => plan(k)}
                    >
                      <div
                        className="dicon"
                        style={
                          { "--ink2": specs[k].accent } as React.CSSProperties
                        }
                      >
                        <Icon size={21} />
                      </div>
                      <div>
                        <h4>
                          {specs[k].name}
                          {k === j.kind && <small>已选择</small>}
                        </h4>
                        <p>{specs[k].pitch}</p>
                        <span className="optionBasis">
                          {ref
                            ? "原文第 " +
                              (ref.id + 1) +
                              " 条 · " +
                              angles[ref.angle].name
                            : "独立练习"}
                        </span>
                      </div>
                      <ArrowUpRight size={17} />
                    </button>
                  );
                })}
                <div className="actions end">
                  <button className="soft" onClick={() => show(1)}>
                    查看简历
                  </button>
                  <button className="primary" onClick={() => show(2)}>
                    体验推荐作品
                    <ArrowRight size={16} />
                  </button>
                </div>
              </>
            )}
            {tab === 1 && (
              <>
                <div className="linehead">
                  <h2>定制简历</h2>
                  <div className="actions">
                    <button className="soft" onClick={() => output("docx")}>
                      Word
                    </button>
                    <button className="primary" onClick={() => output("pdf")}>
                      <Download size={15} />
                      PDF
                    </button>
                  </div>
                </div>
                <p className="micro">
                  {j.semantic
                    ? "已结合本机中文语义模型与原文重合词排序"
                    : "已按原文重合词排序"}
                  ，请复核选中内容。编辑仅影响这个岗位。
                </p>
                <article className="paper">
                  <h2>{doc.name}</h2>
                  <small>{doc.subtitle}</small>
                  {doc.sections.map((sec) => (
                    <section key={sec.title}>
                      <h4>{sec.title}</h4>
                      {sec.lines.map((x, i) => (
                        <p key={i}>{x}</p>
                      ))}
                    </section>
                  ))}
                  {!doc.sections.length && <p>请勾选下方经历。</p>}
                </article>
                {!hasClaim(j) && (
                  <button className="note" onClick={() => show(2)}>
                    体验 Demo 并确认本人贡献后，才会加入个人作品。
                    <ChevronRight size={16} />
                  </button>
                )}
                <div className="fields">
                  <input
                    aria-label="简历姓名"
                    value={j.profile.name}
                    placeholder="姓名"
                    onChange={(e) =>
                      update({
                        profile: { ...j.profile, name: e.target.value },
                      })
                    }
                  />
                  <input
                    aria-label="简历联系方式"
                    value={j.profile.contact}
                    placeholder="联系方式"
                    onChange={(e) =>
                      update({
                        profile: { ...j.profile, contact: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="linehead">
                  <h3>选择与编辑经历</h3>
                  <button
                    className="textBtn"
                    onClick={() =>
                      setFacts(
                        j.facts.map((f) => ({ ...f, on: !selected.length })),
                      )
                    }
                  >
                    {selected.length ? "取消全选" : "全部选中"}
                  </button>
                </div>
                {j.facts.map((f, i) => {
                  const source = splitFacts(j.profile.raw)[f.id];
                  return (
                    <div className="fact" key={f.id}>
                      <input
                        type="checkbox"
                        aria-label={"选中经历 " + i}
                        checked={f.on}
                        onChange={() => edit(i, { on: !f.on })}
                      />
                      <div>
                        <div className="facthead">
                          <select
                            aria-label={"经历分组 " + i}
                            value={f.group || "相关经历"}
                            onChange={(e) => edit(i, { group: e.target.value })}
                          >
                            {groups.map((g) => (
                              <option key={g}>{g}</option>
                            ))}
                          </select>
                          {sourceMatch?.id === f.id && (
                            <small className="sourceBadge">作品依据</small>
                          )}
                          {llm && (
                            <button
                              onClick={() => rewrite(i)}
                              className="textBtn"
                            >
                              <Sparkles size={13} />
                              AI 改写
                            </button>
                          )}
                        </div>
                        <textarea
                          aria-label={"编辑经历 " + i}
                          value={f.text}
                          onChange={(e) =>
                            edit(i, {
                              text: e.target.value,
                              hit: lineHits(e.target.value, j.jd, j.kind),
                            })
                          }
                        />
                        <small>
                          {f.hit.length
                            ? "重合词　" + f.hit.join(" · ")
                            : "未直接命中，建议复核"}
                        </small>
                        {proposal?.id === f.id && (
                          <div className="rewrite">
                            <p>{proposal.text}</p>
                            {(() => {
                              const risk = (
                                proposal.text.match(
                                  /\d+(?:\.\d+)?%?|主导|独立开发|负责|生产环境|上线|提升|增长|落地|部署/g,
                                ) || []
                              ).some((x) => !source.includes(x));
                              return (
                                <>
                                  <small>
                                    {risk
                                      ? "发现新增数字或职责表述，请保留原文或手动核实。"
                                      : "建议由模型生成，请对照事实再采纳。"}
                                  </small>
                                  <div className="actions">
                                    <button
                                      className="textBtn"
                                      onClick={() => Proposal(null)}
                                    >
                                      放弃
                                    </button>
                                    <button
                                      disabled={risk}
                                      className="textBtn"
                                      onClick={() => {
                                        edit(i, {
                                          text: proposal.text,
                                          hit: lineHits(
                                            proposal.text,
                                            j.jd,
                                            j.kind,
                                          ),
                                        });
                                        Proposal(null);
                                      }}
                                    >
                                      已核对，采纳
                                    </button>
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        )}
                        {f.text !== source && (
                          <div className="warn">
                            已修改，原文为「{source}」{" "}
                            <button
                              onClick={() =>
                                edit(i, {
                                  text: source,
                                  hit: lineHits(source, j.jd, j.kind),
                                })
                              }
                            >
                              恢复
                            </button>
                          </div>
                        )}
                      </div>
                      <div>
                        <button
                          aria-label="上移经历"
                          disabled={i === 0}
                          onClick={() => move(i, i - 1)}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          aria-label="下移经历"
                          disabled={i === j.facts.length - 1}
                          onClick={() => move(i, i + 1)}
                        >
                          <ArrowDown size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
            {tab === 2 && (
              <>
                <div className="linehead">
                  <h2>项目 Demo</h2>
                  <button className="textBtn" onClick={() => show(0)}>
                    更换方案
                    <RefreshCw size={14} />
                  </button>
                </div>
                <div className="refNote">
                  <div>
                    <strong>{label(j)}</strong>
                    {sourceMatch
                      ? connection(j.kind, sourceMatch.angle)
                      : "本次作品单独演示，不引用既有项目。"}
                  </div>
                  <button onClick={() => show(0)}>选择依据</button>
                </div>
                <div className="editor">
                  <input
                    aria-label="作品标题"
                    maxLength={40}
                    value={titleOf(j)}
                    onChange={(e) =>
                      update({ theme: e.target.value, confirmed: false })
                    }
                  />
                  <input
                    type="color"
                    aria-label="主题色"
                    value={j.accent || s.accent}
                    onChange={(e) => update({ accent: e.target.value })}
                  />
                </div>
                <div className="steps">
                  {(flow ? flowSteps : s.steps).map((step, i) => (
                    <span key={i}>
                      <b>{i + 1}</b>
                      {step}
                    </span>
                  ))}
                </div>
                <Demo
                  s={previewOf(j)}
                  key={j.kind + ":" + j.basisId}
                  onDone={() => update({ verified: true })}
                />
                <div className="contrib">
                  <h3>
                    {j.verified ? (
                      <CheckCircle2 size={18} />
                    ) : (
                      <LockKeyhole size={16} />
                    )}{" "}
                    本人贡献
                  </h3>
                  <p className="small">
                    {j.verified
                      ? "写明你亲自完成的判断或设计。简历和分享页会标注为模拟作品。"
                      : "先完成关键交互，再确认你在这份作品中的具体贡献。"}
                  </p>
                  <textarea
                    disabled={!j.verified}
                    aria-label="本人贡献"
                    value={j.contribution}
                    maxLength={220}
                    onChange={(e) =>
                      update({ contribution: e.target.value, confirmed: false })
                    }
                    placeholder="例如，我对比了两种策略，说明了选择当前方案的原因。"
                  />
                  {unsafeClaim(j.contribution) && (
                    <div className="warn">
                      模拟作品无法证明上线业绩或独立开发，请仅描述个人实践。
                    </div>
                  )}
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={
                        !j.verified ||
                        j.contribution.trim().length < 6 ||
                        unsafeClaim(j.contribution)
                      }
                      onClick={() => {
                        update({ confirmed: true });
                        show(1);
                      }}
                    >
                      {hasClaim(j) ? "查看简历" : "确认贡献并写入简历"}
                    </button>
                    {hasClaim(j) && (
                      <button
                        className="textBtn"
                        onClick={() => update({ confirmed: false })}
                      >
                        撤回关联
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
            {tab === 3 && (
              <>
                <div className="minihead">INTERVIEW　/　04</div>
                <h2>把设计决定讲清楚</h2>
                <p>{s.pitch}</p>
                {sourceMatch && (
                  <div className="interviewSource">
                    <small>复盘原文 · 仅自己可见</small>
                    <p>{sourceMatch.raw}</p>
                    <p>{angle?.task} 面试时请区分参与过的工作和这次模拟。</p>
                  </div>
                )}
                <div className="simcard">
                  {asset && flow && (
                    <>
                      <small>原项目复盘 · 仅本人可见</small>
                      <p className="recordLines">{recordOf(asset)}</p>
                      <small>面试讲解参考稿 · 请按事实核对</small>
                      <p>{talkTrack(asset, flow)}</p>
                    </>
                  )}
                  <small>演示提纲</small>
                  <p>{(flow ? flowSteps : s.steps).join(" → ")}</p>
                  <small>取舍提示</small>
                  <p>
                    {s.trade}
                    {angle?.trade}
                  </p>
                </div>
                {questions(j).map((question, i) => (
                  <div className="quiz" key={i}>
                    <h4>
                      {i + 1}. {question}
                    </h4>
                    <textarea
                      rows={3}
                      aria-label={"回答 " + (i + 1)}
                      value={j.answered[i] || ""}
                      onChange={(e) => {
                        const a = [...j.answered];
                        a[i] = e.target.value;
                        update({ answered: a });
                      }}
                      placeholder="写下你的回答、证据与可改进之处…"
                    />
                  </div>
                ))}
                {llm && (
                  <button
                    className="soft"
                    onClick={() => {
                      if (
                        !j.answered[3] ||
                        window.confirm("将替换上一个 AI 追问及其答案，继续吗？")
                      )
                        ask(
                          "请针对" +
                            s.proof +
                            "，只提出一个需要候选人解释设计理由的具体中文面试问题。",
                          true,
                        );
                    }}
                  >
                    <Sparkles size={16} />
                    生成 AI 追问
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      {confirm && (
        <div className="screen">
          <div className="modal">
            <h3>切换项目方向？</h3>
            <p>
              原来的定制方案、自定义标题、体验记录、本人贡献、助手对话和练习回答将清空，简历中的作品关联也会移除。
            </p>
            <div className="actions end">
              <button onClick={() => Confirm(null)}>取消</button>
              <button className="primary" onClick={() => apply(confirm)}>
                确认切换
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(
  location.hash === "#compare" ? <Compare /> : <App />,
);
