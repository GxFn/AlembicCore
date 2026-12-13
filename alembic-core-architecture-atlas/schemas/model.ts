export interface TestEvidence {
  line?: number;
  relation: 'direct' | 'indirect' | 'none';
  path?: string;
  caseTitle?: string;
  anchorSymbol?: string;
  assertedBehavior?: string;
  assertionExcerpt?: string;
  scenarioKind?: string;
  reason?: string;
}
export interface SourceAnchor {
  line?: number;
  path: string;
  symbol: string;
  excerpt: string;
}
export type FileRole = 'entry' | 'domain' | 'service' | 'store' | 'shared' | 'contract';
export interface DependencyGuide {
  title: string;
  lead: string;
  authority: string;
  failure: string;
  proof: string[];
  files: Record<string, [FileRole, string, 'entry' | 'main' | 'more']>;
}
export interface GraphNode {
  exports?: string[];
  declarations?: string[];
  id: string;
  label: string;
  role: string;
  path?: string;
  symbol?: string;
}
export interface DependencyExplanation {
  from: string;
  to: string;
  binding: string;
  title: string;
  text: string;
  edge: string;
}
export interface GraphEdge {
  dependency?: ImportEdge;
  explanation?: DependencyExplanation;

  id: string;
  from: string;
  to: string;
  label: string;
  kind: string;
  source: SourceAnchor;
  test: TestEvidence;
}
export interface Comparison {
  id: string;
  title: string;
  choices: { when: string; result: string; why: string; edge: string }[];
}
export interface Graph {
  format?: 'state' | 'sequence';
  id: string;
  title: string;
  description: string;
  viewType: string;
  nodes: GraphNode[];
  edges: GraphEdge[];
}
export interface Consumer {
  repository: string;
  path: string;
  excerpt: string;
  meaning: string;
  sha256?: string;
}
export interface ReadingSource {
  path: string;
  symbol: string;
  start: number;
  end: number;
  excerpt: string;
  relation?: 'direct' | 'indirect';
}
export interface ReadingBranch {
  id: string;
  title: string;
  answer: string;
  path: [string, string][];
  values: string[];
  before?: string[];
  stop: string;
  check: string;
  boundary: string;
  assertion?: string;
  run?: string;
  compare?: string;
}
export interface ReadingLab {
  title: string;
  record: string;
  contract: string;
  rows: [string, string, string][];
  routes: ReadingBranch[];
  citations: Record<string, Omit<ReadingSource, 'excerpt'> & { match: string }>;
}
export interface AtlasDocument {
  businessFlows?: import('./flows.ts').FlowCatalog;
  readingLab?: ReadingLab;
  readingSources?: Record<string, ReadingSource>;
  observedCases?: Record<
    string,
    { time: string; digest: string; testPath: string; testTitle: string }
  >;
  dependencyGuide?: DependencyGuide;
  dependencyNotes?: DependencyExplanation[];
  compare?: Comparison[];
  moduleDetails?: ModuleDetail[];
  failureModes?: FailureMode[];
  path: string;
  topicId: string;
  title: string;
  question: string;
  truthKind: string;
  baselineCommit: string;
  reviewDepth: string;
  reviewedAt: string;
  sourcePaths: string[];
  testPaths: string[];
  configPaths: string[];
  consumerRefs: Consumer[];
  risks: string[];
  diagrams: Graph[];
  sourceFingerprint: string;
  contextFingerprint: string;
  body: string;
  freshness: string;
  dependencySelection: string[];
  reviewOrigin: string;
}
export interface SourceFile {
  reviewRecordId?: string;
  reviewOrigin?: string;
  reviewedAt?: string;
  reviewMethod?: string;
  path: string;
  sha256: string;
  bytes: number;
  category: string;
  topicId: string | null;
  readLevel: string;
  responsibility: string;
  flow: string;
  reviewStatus: string;
}
export interface ImportEdge {
  bindings?: Array<{
    name: string;
    local: string;
    typeOnly: boolean;
    definition?: { path: string; line: number; excerpt?: string };
    sites: Array<{ owner: string; line: number; excerpt: string }>;
  }>;

  id: string;
  from: string;
  to: string | null;
  specifier: string;
  kind: string;
  line: number;
  excerpt: string;
  resolution: string;
}
export interface ModuleDetail {
  id?: string;
  aliases?: string[];
  graphRefs?: string[];
  failureRefs?: string[];
  apiRefs?: string[];
  name: string;
  entry: SourceAnchor;
  input: string;
  output: string;
  calls: string;
  sideEffects: string;
  limits: string;
}
export interface FailureMode {
  aliases?: string[];
  moduleRefs?: string[];
  graphRefs?: string[];
  apiRefs?: string[];
  runbook?: {
    preconditions: string;
    checks: Array<{ observe: string; meaning: string; source?: SourceAnchor; fields?: string[] }>;
    action: string;
    identity: string;
    verify: string;
    stop: string;
  };
  id: string;
  trigger: string;
  remainingState: string;
  automaticAction: string;
  explicitRecovery: string;
  stopCondition: string;
  source: SourceAnchor;
  test: TestEvidence;
}
