export type ThreatZone =
  | 'Input Surfaces'
  | 'Planning & Reasoning'
  | 'Tool Execution'
  | 'Memory & State'
  | 'Inter-System Communication';

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFORMATIONAL';

export interface ThreatItem {
  id: string;
  zone: ThreatZone;
  threatVector: string;
  owaspMapping: string; // e.g., "OWASP LLM01: Prompt Injection" or "OWASP A03: Injection"
  severity: SeverityLevel;
  scenario: string;
  countermeasure: string;
  mitigationStatus: 'Enforced' | 'Recommended' | 'Configured';
  sampleAttackPayload?: string;
  defensePattern: string;
}

export interface ThreatModelReport {
  id: string;
  timestamp: string;
  targetSystem: string;
  systemDescription: string;
  overallRiskScore: number; // 0 - 100
  threats: ThreatItem[];
  executiveSummary: string;
  recommendedArchitecture: string;
}

export interface SecurityVulnerability {
  id: string;
  title: string;
  severity: SeverityLevel;
  category: 'LLM Security' | 'Access Control' | 'Secret Hygiene' | 'Data Integrity' | 'Injection';
  owaspTag: string;
  affectedCodeLocation?: string;
  description: string;
  vulnerableSnippet: string;
  remediatedSnippet: string;
  countermeasureExplanation: string;
}

export interface SecurityReviewResult {
  id: string;
  timestamp: string;
  analyzedTarget: string;
  vulnerabilities: SecurityVulnerability[];
  hygieneScore: number; // 0 - 100
  zeroHardcodingCompliance: boolean;
  userIsolationCompliance: boolean;
  indirectInjectionGuards: boolean;
  recommendations: string[];
}

export interface ModelLadderAttempt {
  ladderStep: number;
  model: string;
  status: 'PENDING' | 'SUCCESS' | 'FALLBACK_TRIGGERED' | 'FAILED';
  statusCode?: number;
  latencyMs: number;
  errorReason?: string;
  timestamp: string;
}

export interface ResilientExecutionResult {
  id: string;
  success: boolean;
  prompt: string;
  sanitizedPrompt: string;
  finalModel: string;
  attempts: ModelLadderAttempt[];
  totalLatencyMs: number;
  output: string;
  persisted: boolean;
  timestamp: string;
}

export interface SavedInteraction {
  id: string;
  timestamp: string;
  userId: string;
  title: string;
  type: 'THREAT_MODEL' | 'SECURITY_REVIEW' | 'RESILIENT_RUN' | 'VAULT_ITEM';
  sanitizedPayload: Record<string, unknown>;
  verificationStatus: 'CONFIRMED_SAVED' | 'WRITE_RETRY' | 'UNCONFIRMED';
  persistedLocation: string;
}

export interface TestCaseItem {
  id: string;
  title: string;
  category: 'Threat Modeling' | 'Prompt Defense' | 'Gemini Fallback' | 'Firestore Rules' | 'Secret Manager' | 'Payload Hygiene';
  scope: string;
  steps: string[];
  expectedOutcome: string;
  testStatus: 'PASSED' | 'PENDING' | 'RUNNING';
  automatedVerifiable: boolean;
  testEndpoint?: string;
}
