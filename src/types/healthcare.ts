export type RiskTier = 'Low' | 'Moderate' | 'High';

export type DischargeProtocol =
  | 'Standard Discharge'
  | 'Pharmacist Med-Rec'
  | 'Telehealth 72h Follow-up'
  | 'Transitional Care Bundle';

export type SafetyEventSeverity = 'None' | 'Minor' | 'Moderate' | 'Severe';

export type SafetyEventType =
  | 'None'
  | 'Adverse Drug Event'
  | 'Dosage Discrepancy'
  | 'Post-Discharge Fall'
  | 'Anticoagulation Bleed'
  | 'Care Transition Delay';

export interface HealthcareRecord {
  /** Synthetic de-identified episode key (never rendered individually in UI) */
  episodeId: string;
  /** YYYY-MM encounter month */
  encounterMonth: string;
  department: string;
  ageGroup: string;
  diagnosisCategory: string;
  riskTier: RiskTier;
  dischargeProtocol: DischargeProtocol | string;
  lengthOfStayDays: number | null;
  readmitted30d: boolean;
  /** Pharmacy domain */
  medicationClass: string;
  polypharmacyCount: number | null;
  adherencePct: number | null; // Proportion of Days Covered (0-100)
  fillDelayDays: number | null;
  medReconciliationCompleted: boolean | null;
  /** Safety domain */
  adverseEventOccurred: boolean;
  eventType: SafetyEventType | string;
  eventSeverity: SafetyEventSeverity;
}

export interface FilterState {
  department: string; // 'All' or specific department
  riskTier: 'All' | RiskTier;
  dateRange: 'all' | 'last_6m' | 'last_3m' | 'h1' | 'h2';
}

export interface GovernancePolicy {
  packName: string;
  version: string;
  effectiveDate: string;
  suppressionThreshold: number; // Default k = 5
  dataClassification: string;
  approvedUseCases: string[];
  prohibitedUseCases: string[];
  piiBlockedColumns: string[];
  reviewCadence: string;
}

export interface IngestionAudit {
  sourceName: string;
  sourceType: 'synthetic-builtin' | 'csv-upload';
  ingestedAt: string;
  totalRowsParsed: number;
  validRowsRetained: number;
  droppedRows: number;
  quarantinedPiiColumns: string[];
  detectedColumns: string[];
  schemaWarnings: string[];
}

export interface FieldCompleteness {
  field: string;
  label: string;
  missingCount: number;
  missingPct: number;
  status: 'Good' | 'Watch' | 'Action Needed';
}

export interface DemographicRepresentation {
  group: string;
  actualPct: number;
  expectedCensusPct: number;
  deltaPct: number;
  flagged: boolean;
}

export interface DataQualityReport {
  overallCompletenessPct: number;
  fieldMetrics: FieldCompleteness[];
  reportingLagNote: string;
  recentMonthVolumeDropPct: number;
  demographicRepresentation: DemographicRepresentation[];
  suppressedCellCount: number;
  totalExplorerCells: number;
}

export interface KpiSummary {
  totalEpisodes: number;
  readmissionRate: number;
  readmissionBenchmark: number;
  readmissionDelta: number; // recent half vs prior half
  adherenceAvg: number;
  adherenceBenchmark: number;
  adherenceDelta: number;
  adverseEventRate: number;
  adverseEventBenchmark: number;
  adverseEventDelta: number;
  highRiskCount: number;
  highRiskSharePct: number;
  highRiskReadmissionSharePct: number;
}

export interface ExecutiveRecommendation {
  id: string;
  priority: 'Immediate' | 'Near-Term' | 'Systemic';
  finding: string;
  action: string;
  owner: string;
  targetMetric: string;
}

export interface DepartmentComparisonPoint {
  segment: string;
  episodes: number;
  adherencePct: number;
  readmissionRate: number;
  adverseEventRate: number;
  suppressed: boolean;
}

export interface SafetyTrendPoint {
  month: string;
  label: string;
  episodes: number;
  totalEvents: number;
  eventRate: number;
  minor: number;
  moderate: number;
  severe: number;
}

export interface SafetyUnitPoint {
  department: string;
  episodes: number;
  adverseDrugEvent: number;
  dosageDiscrepancy: number;
  otherSafetyEvents: number;
  totalEvents: number;
  eventRate: number;
}

export interface CohortBreakdownPoint {
  label: string;
  totalCount: number;
  highRiskCount: number;
  moderateRiskCount: number;
  lowRiskCount: number;
  readmissionRate: number;
  adherencePct: number;
  suppressed: boolean;
}

export interface AggregatedExplorerRow {
  id: string;
  primaryGroup: string;
  secondaryGroup: string;
  episodes: number;
  suppressed: boolean;
  readmissionRate: number | null;
  adherencePct: number | null;
  adverseEventRate: number | null;
  avgLosDays: number | null;
  medRecRate: number | null;
}
