import type { ReadingSource } from './model.ts';
export interface FlowStep {
  edge: string;
  source?: string;
  actor: string;
  action: string;
  rule: string;
  result: string;
  changes: Record<string, string>;
}
export interface FlowCase {
  id: string;
  title: string;
  inputs: string[];
  path: string[];
  final: string;
  returned: string;
  remains: string;
  against: string;
  route?: string;
  recover?: string;
  boundary?: string;
  assertion?: string;
  run?: string;
  lifecycle?: string;
  budget?: number;
}
export interface FlowGroup {
  id: string;
  label: string;
  question: string;
  subject: string;
  axes: string[];
  fields: [string, string, string, string][];
  contract: string;
  steps: Record<string, FlowStep>;
  cases: FlowCase[];
  ranking?: {
    dense: string[];
    sparse: string[];
    records: Record<string, string>;
    alpha: number;
    k: number;
  };
}
export interface FlowCatalog {
  citations: Record<string, Omit<ReadingSource, 'excerpt'> & { match: string }>;
  groups: FlowGroup[];
}
