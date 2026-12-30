export type AppSource = {
  title: string;
  summary: string;
  steps: string[];
  check: string;
  question: string;
  js: string;
  css: string;
};
export type Sheet = { name: string; columns: string[]; rows: string[][] };
export type Plan = {
  title: string;
  entity: string;
  accent: string;
  pages: Sheet[];
  cost: boolean;
  team: boolean;
  retry: boolean;
  insight: string;
};
export type Revision = {
  id: string;
  sourceId: number | null;
  command: string;
  engine: "local" | "model" | "editor";
  app: AppSource;
  plan?: Plan;
  usage?: { input: number; output: number };
  parentId?: string;
  notes?: {
    verified: boolean;
    confirmed: boolean;
    contribution: string;
    answered: string[];
  };
};
export type StudioData = { versions: Revision[]; at: number; next: number };
