import { useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  ChevronDown,
  Check,
  Link2,
  ShieldCheck,
} from "lucide-react";
import { type Job, type Kind, specs, choose, menuFor } from "./engine";
import {
  angles,
  connection,
  evidence,
  label,
  options,
  personalizeMenu,
} from "./experience";
export function Basis({
  j,
  change,
  go,
}: {
  j: Job;
  change: (id: number | null, kind: Kind) => void;
  go: () => void;
}) {
  const basis = evidence(j),
    list = options(j, j.kind),
    legacy = j.basisId === undefined;
  const [open, toggle] = useState(false);
  const recommended = personalizeMenu(j, menuFor(j.jd), choose(j.jd))[0];
  const top = options(j, recommended)[0];
  const pick = (id: number | null, k: Kind) => {
    toggle(false);
    change(id, k);
  };
  const detail = basis ? angles[basis.angle] : null;
  return (
    <div className="basis" data-mode={label(j)}>
      <div className="basisTitle">
        <BookOpenText size={17} />
        <strong>作品依据</strong>
        <span>{label(j)}</span>
        <button onClick={() => toggle(!open)} aria-expanded={open}>
          {open ? "收起" : "选择经历"}
          <ChevronDown size={14} />
        </button>
      </div>
      {basis && detail ? (
        <>
          <blockquote>{basis.raw}</blockquote>
          <div className="bridge">
            <b>{basis.terms.join("、")}</b>
            <ArrowRight size={14} />
            {specs[j.kind].short}
            <ArrowRight size={14} />
            <strong>{detail.name}</strong>
          </div>
          <p>
            {basis.direct ? "" : "借用原有经验做新练习。"}
            {connection(j.kind, basis.angle)}
          </p>
        </>
      ) : (
        <p>
          {legacy
            ? "这条记录保留了原方案。可以基于已选经历重新推荐。"
            : list.length
              ? "当前按独立练习制作，尚未关联已有经历。"
              : "已选材料里没有找到可直接引用的相关实践。可以先做独立练习，或在「定制简历」中勾选其他经历。"}
        </p>
      )}
      {open && (
        <div className="candidates">
          {list.map((e) => (
            <button
              className={basis?.id === e.id ? "pinned" : ""}
              key={e.id}
              onClick={() => pick(e.id, j.kind)}
            >
              <div>
                <strong>{angles[e.angle].name}</strong>
                <small>
                  原文第 {e.id + 1} 条 · {e.direct ? "方向相关" : "可借鉴思路"}
                </small>
                <p>{e.raw}</p>
              </div>
              {basis?.id === e.id && <Check size={17} />}
            </button>
          ))}
          <div className="actions">
            {list.length > 0 && (
              <button className="textBtn" onClick={() => pick(null, j.kind)}>
                不引用经历，单独练习
              </button>
            )}
            <button className="textBtn" onClick={go}>
              管理简历条目
            </button>
          </div>
        </div>
      )}
      {(legacy || recommended !== j.kind || (top && basis?.id !== top.id)) && (
        <button
          className="refreshBasis"
          onClick={() => pick(top?.id ?? null, recommended)}
        >
          <Link2 size={14} />
          按已选经历重新推荐 · {specs[recommended].short}
        </button>
      )}
      <small className="privacyLine">
        <ShieldCheck size={13} />
        原文仅自己可见，分享页使用模拟数据
      </small>
    </div>
  );
}
