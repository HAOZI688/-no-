import { useState } from "react";
import {
  Archive,
  ArrowRight,
  Plus,
  Pencil,
  Trash2,
  Check,
  Sparkles,
} from "lucide-react";
import {
  type Job,
  type Profile,
  previewOf,
  groupLines,
  splitFacts,
  specs,
} from "./engine";
import {
  activeProject,
  blankProject,
  checkFlow,
  defaultFlow,
  fields,
  flowFields,
  flowOf,
  isDefault,
  parseFlow,
  prompts,
  recordOf,
  type Flow,
  type Project,
} from "./projects";
import { actionsOf } from "./experience";
import type { Generate } from "./Models";

type LibraryProps = {
  projects: Project[];
  profile: Profile;
  seed?: string;
  save: (items: Project[]) => void;
  choose: (p: Project) => void;
  generate?: Generate;
};
export function Library({
  projects,
  profile,
  seed,
  save,
  choose,
  generate,
}: LibraryProps) {
  const [item, set] = useState<Project | undefined>(() =>
    seed ? blankProject(seed) : undefined,
  );
  const [error, warn] = useState(""),
    [extra, ask] = useState(""),
    [pending, wait] = useState(false);
  const lines = splitFacts(profile.raw),
    groups = groupLines(lines);
  const sources = lines.filter(
    (x, i) =>
      !groups[i].heading &&
      ["工作经历", "项目经历", "相关经历"].includes(groups[i].group) &&
      !/@|1[3-9]\d{9}/.test(x),
  );
  const start = (p?: Project) => {
    set(p);
    ask("");
    warn("");
  };
  if (!item)
    return (
      <>
        <h2>
          <Archive size={21} /> 项目库
        </h2>
        <p>
          把亲历的项目保存一次，为不同岗位分别设计作品。项目库保存在当前浏览器，删除或修改不会改变已有求职记录。
        </p>
        <button
          className="soft"
          onClick={() => start(blankProject(sources[0]))}
        >
          <Plus size={15} />
          新建项目
        </button>
        {!projects.length && (
          <div className="projectEmpty">
            可以从简历原句开始，也可以手动输入一段经历。
          </div>
        )}
        {projects.map((p) => (
          <div className="assetCard" key={p.id}>
            <h3>{p.title}</h3>
            <p>{p.raw}</p>
            <small>
              {prompts.filter(([k]) => p[k].trim()).length} / 4 项复盘已填写
            </small>
            <div className="actions">
              <button className="textBtn" onClick={() => start(p)}>
                <Pencil size={14} />
                编辑项目
              </button>
              <button
                className="textBtn"
                aria-label="删除项目资料"
                onClick={() => {
                  if (confirm("从项目库删除这份资料？已生成的岗位副本会保留。"))
                    save(projects.filter((x) => x.id !== p.id));
                }}
              >
                <Trash2 size={14} />
              </button>
              <button className="primary" onClick={() => choose(p)}>
                用于新岗位 <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ))}
      </>
    );
  const p = item;
  const patch = (delta: Partial<Project>) => {
    set({ ...p, ...delta });
    warn("");
  };
  const missing = prompts.find(([k]) => !p[k].trim());
  const focus = p.raw.match(
    /分镜|剧本|角色|预算|账单|工单|超时|网关|权限|审批|问答|检索|访谈|视频|数据分析/,
  )?.[0];
  async function probe() {
    if (!generate) return;
    wait(true);
    ask("");
    warn("");
    try {
      const { answer } = await generate({
        jd: "",
        scenario: "复盘真实项目",
        prompt:
          "仅针对以下资料提出一个具体问题，优先核实" +
          (missing?.[1] || "决策依据") +
          "。不要代答或推断结果。原句《" +
          p.raw.slice(0, 240) +
          "》\n" +
          recordOf(p).slice(0, 1500),
      });
      ask(answer);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function store(use: boolean) {
    const raw = p.raw.trim();
    if (!raw || !p.role.trim() || !p.title.trim())
      return warn("请填写项目名称、简历原文和本人职责。");
    if (
      !actionsOf(raw + "\n" + p.role) ||
      /[\r\n@]|1[3-9]\d{9}|^个人作品\s*·/.test(raw)
    )
      return warn(
        "请选择一条包含实际行动的经历，去掉换行、联系方式和模拟项目。",
      );
    const result = { ...p, raw, title: p.title.trim() };
    save([result, ...projects.filter((x) => x.id !== p.id)]);
    if (use) choose(result);
    else start();
  }
  return (
    <>
      <h2>复盘一个真实项目</h2>
      <p>只记录你实际参与的工作。每份求职方案保留使用时的副本。</p>
      <div className="projectForm">
        {sources.length > 0 && (
          <label>
            从简历选择
            <select
              aria-label="从简历选择"
              value={sources.includes(p.raw) ? p.raw : ""}
              onChange={(e) => {
                if (
                  e.target.value !== p.raw &&
                  prompts.some(([k]) => p[k]) &&
                  !confirm("更换原句会清空当前表单的复盘回答，继续吗？")
                )
                  return;
                start({ ...blankProject(e.target.value), id: p.id });
              }}
            >
              <option value="">手动输入</option>
              {sources.map((s, i) => (
                <option key={i} value={s}>
                  {s.slice(0, 65)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          项目名称
          <input
            value={p.title}
            maxLength={60}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <label>
          简历原句
          <textarea
            aria-label="简历原句"
            rows={2}
            maxLength={900}
            value={p.raw}
            onChange={(e) => patch({ raw: e.target.value })}
          />
        </label>
        <div className="projectQuestion">
          <b>{focus ? "围绕「" + focus + "」复盘" : "项目访谈"}</b>
          <p>
            {extra ||
              missing?.[2] ||
              "哪些判断来自当时的记录，哪些是今天回看时的新想法？"}
          </p>
          {generate && (
            <button
              className="textBtn"
              disabled={pending || !p.raw.trim()}
              onClick={probe}
            >
              <Sparkles size={14} />
              {pending ? "正在生成…" : "根据回答继续追问"}
            </button>
          )}
        </div>
        {prompts.map(([k, label, question]) => (
          <label key={k}>
            {label}
            <textarea
              aria-label={label}
              rows={2}
              maxLength={500}
              value={p[k]}
              placeholder={question}
              onChange={(e) => patch({ [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <p>
        本人职责必填，其他问题可留空。补充的回答默认只供复盘，分享页不自动引用。
      </p>
      {error && (
        <p role="alert" className="warn">
          {error}
        </p>
      )}
      <div className="actions end">
        <button className="textBtn" onClick={() => start()}>
          返回项目库
        </button>
        <button
          className="soft"
          disabled={pending}
          onClick={() => store(false)}
        >
          保存项目
        </button>
        <button
          className="primary"
          disabled={pending}
          onClick={() => store(true)}
        >
          保存并用于新岗位
        </button>
      </div>
    </>
  );
}

export function Design({
  job,
  generate,
  apply,
}: {
  job: Job;
  generate?: Generate;
  apply: (data: Flow) => boolean;
}) {
  const f = flowOf(job),
    p = activeProject(job);
  const [draft, edit] = useState<Flow>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  if (!f || !p) return null;
  const flow = f,
    project = p;
  async function design() {
    if (!generate) return;
    wait(true);
    warn("");
    try {
      const { answer } = await generate({
        purpose: "design",
        jd: job.jd,
        scenario: specs[job.kind].short,
        prompt:
          "请基于原项目的方法和目标岗位设计新的可演示产品流程。仅返回单个 JSON 对象，键与示例完全一致，中文纯文本，标题不超过50字，其他每项不超过100字。说明输入、具体步骤、异常、修复、输出与验收。不得复述原句、公司名、个人信息或内部数字，不能声称已有业绩。只拟定新练习。\n原项目《" +
          project.raw +
          "》\n" +
          recordOf(project) +
          "\n示例结构\n" +
          JSON.stringify(flow),
      });
      edit(parseFlow(answer));
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="design">
      <div className="linehead">
        <h3>{f.title}</h3>
        <small>模拟产品方案</small>
      </div>
      <p>{f.problem}</p>
      <details>
        <summary>查看方案与验收方法</summary>
        {fields.slice(2).map((k) => (
          <p key={k}>
            <b>{flowFields[k]}　</b>
            {flow[k]}
          </p>
        ))}
      </details>
      <div className="actions">
        <button
          className="textBtn"
          disabled={busy}
          onClick={() => {
            edit(f);
            warn("");
          }}
        >
          编辑方案
        </button>
        {generate && (
          <button className="textBtn" disabled={busy} onClick={design}>
            <Sparkles size={14} />
            {busy ? "正在生成…" : "用第三方模型设计方案"}
          </button>
        )}
      </div>
      {draft && (
        <div className="projectForm">
          <p className="warn">
            下列内容将进入作品和分享页。请去掉公司名称、原始数据和未核实的业绩。
            {previewOf(job).storyboard && !isDefault(job, draft)
              ? "自定义方案使用通用复核流程，不再保留专用的分镜输入。"
              : ""}
          </p>
          {fields.map((k) => (
            <label key={k}>
              {flowFields[k]}
              <textarea
                aria-label={flowFields[k]}
                rows={2}
                maxLength={k === "title" ? 50 : 180}
                value={draft[k]}
                onChange={(e) => edit({ ...draft, [k]: e.target.value })}
              />
            </label>
          ))}
          <div className="actions end">
            <button className="textBtn" onClick={() => edit(defaultFlow(job))}>
              恢复本机草案
            </button>
            <button
              className="soft"
              onClick={() => {
                edit(undefined);
                warn("");
              }}
            >
              放弃修改
            </button>
            <button
              className="primary"
              onClick={() => {
                try {
                  const checked = checkFlow(draft);
                  if (
                    Object.values(checked).some((v) =>
                      [
                        p.raw,
                        p.background,
                        p.role,
                        p.decision,
                        p.result,
                        job.profile.contact,
                        job.company,
                      ].some(
                        (x) => x.trim().length >= 4 && v.includes(x.trim()),
                      ),
                    )
                  )
                    throw Error("检测到私有材料原文，请改用虚构的场景描述。");
                  if (apply(checked)) {
                    edit(undefined);
                    warn("");
                  }
                } catch (e) {
                  warn((e as Error).message);
                }
              }}
            >
              <Check size={14} />
              确认用于演示和分享
            </button>
          </div>
        </div>
      )}
      {error && (
        <div className="warn" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
