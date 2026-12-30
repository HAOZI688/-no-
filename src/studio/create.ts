import type { Job } from "../engine";
import { eligible, validate } from "./artifact";
import { compile, initialPlan } from "./local";
import type { Revision } from "./types";

export function startStudio(j: Job, fork = false): Job {
  const options = eligible(j);
  const selected =
    options.find((e) => e.id === j.project?.factId) ||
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
