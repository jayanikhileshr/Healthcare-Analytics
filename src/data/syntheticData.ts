import {
  DischargeProtocol,
  GovernancePolicy,
  HealthcareRecord,
  IngestionAudit,
  RiskTier,
  SafetyEventSeverity,
  SafetyEventType,
} from '../types/healthcare';

export const DEFAULT_GOVERNANCE_POLICY: GovernancePolicy = {
  packName: 'Clinical Analytics Governance Pack',
  version: '2.1',
  effectiveDate: '2026-10-01',
  suppressionThreshold: 5,
  dataClassification: 'Synthetic De-Identified Dataset (Zero PII / Zero PHI)',
  approvedUseCases: [
    'Executive quality-improvement briefings and departmental discharge workflow benchmarking',
    'Resource allocation planning for transitional pharmacy medication reconciliation programs',
    'Aggregate clinical safety trend monitoring and post-discharge readmission review',
  ],
  prohibitedUseCases: [
    'Individual patient clinical triage, bedside treatment selection, or automated care denial',
    'Re-identification attempts, linkage against external EHR tables, or payer risk underwriting',
    'Publishing unredacted cohort cells with fewer than k = 5 de-identified episodes',
  ],
  piiBlockedColumns: [
    'patient_name',
    'full_name',
    'first_name',
    'last_name',
    'ssn',
    'mrn',
    'dob',
    'date_of_birth',
    'phone',
    'email',
    'street_address',
    'zip_code_full',
  ],
  reviewCadence: 'Quarterly review by Clinical Governance & Privacy Committee',
};

/** Deterministic PRNG (Mulberry32) so synthetic cohorts remain reproducible across sessions */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(rng: () => number, items: Array<{ value: T; weight: number }>): T {
  const total = items.reduce((acc, item) => acc + item.weight, 0);
  let cursor = rng() * total;
  for (const item of items) {
    cursor -= item.weight;
    if (cursor <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

const MONTHS = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
];

const DEPARTMENT_PROFILES: Record<
  string,
  {
    weight: number;
    baseAdherence: number;
    baseReadmitProb: number;
    baseSafetyProb: number;
    avgLos: number;
    medClasses: string[];
    diagnoses: Array<{ value: string; weight: number }>;
  }
> = {
  Cardiology: {
    weight: 23,
    baseAdherence: 74,
    baseReadmitProb: 0.21,
    baseSafetyProb: 0.115,
    avgLos: 5.4,
    medClasses: ['Anticoagulants', 'Beta-Blockers', 'Loop Diuretics'],
    diagnoses: [
      { value: 'Heart Failure', weight: 65 },
      { value: 'Atrial Fibrillation', weight: 25 },
      { value: 'Acute Coronary Syndrome', weight: 10 },
    ],
  },
  'Internal Medicine': {
    weight: 22,
    baseAdherence: 77,
    baseReadmitProb: 0.175,
    baseSafetyProb: 0.088,
    avgLos: 4.8,
    medClasses: ['Insulin / Antidiabetics', 'Antihypertensives', 'Antimicrobials'],
    diagnoses: [
      { value: 'Type 2 Diabetes', weight: 46 },
      { value: 'Sepsis / Infection', weight: 34 },
      { value: 'Renal Insufficiency', weight: 20 },
    ],
  },
  Pulmonology: {
    weight: 16,
    baseAdherence: 72,
    baseReadmitProb: 0.225,
    baseSafetyProb: 0.105,
    avgLos: 5.1,
    medClasses: ['Inhaled Corticosteroids', 'Bronchodilators', 'Oral Steroids'],
    diagnoses: [
      { value: 'COPD Exacerbation', weight: 72 },
      { value: 'Community Pneumonia', weight: 28 },
    ],
  },
  Oncology: {
    weight: 14,
    baseAdherence: 84,
    baseReadmitProb: 0.165,
    baseSafetyProb: 0.13,
    avgLos: 6.2,
    medClasses: ['Oral Oncolytics', 'Antiemetics', 'Supportive Anticoagulants'],
    diagnoses: [
      { value: 'Solid Tumor Protocol', weight: 58 },
      { value: 'Febrile Neutropenia', weight: 42 },
    ],
  },
  Orthopedics: {
    weight: 14,
    baseAdherence: 87,
    baseReadmitProb: 0.085,
    baseSafetyProb: 0.055,
    avgLos: 3.1,
    medClasses: ['VTE Prophylaxis', 'Non-Opioid Analgesics', 'Opioid Taper'],
    diagnoses: [
      { value: 'Post-Surgical Ortho', weight: 82 },
      { value: 'Hip Fracture Recovery', weight: 18 },
    ],
  },
  Neurology: {
    weight: 11,
    baseAdherence: 80,
    baseReadmitProb: 0.145,
    baseSafetyProb: 0.085,
    avgLos: 4.9,
    medClasses: ['Antiplatelets', 'Antiepileptics', 'Statins'],
    diagnoses: [
      { value: 'Stroke / TIA', weight: 68 },
      { value: 'Seizure Disorder', weight: 32 },
    ],
  },
};

export function generateSyntheticDataset(count = 420): HealthcareRecord[] {
  const rng = createRng(20261126);
  const departments = Object.keys(DEPARTMENT_PROFILES).map((dept) => ({
    value: dept,
    weight: DEPARTMENT_PROFILES[dept].weight,
  }));

  const ageGroups = [
    { value: '18–34', weight: 6 },
    { value: '35–49', weight: 14 },
    { value: '50–64', weight: 28 },
    { value: '65–79', weight: 35 },
    { value: '80+', weight: 17 },
  ];

  // Slight reporting lag in the final month (2026-11) for authentic quality audit
  const monthWeights = MONTHS.map((m, idx) => ({
    value: m,
    weight: idx === MONTHS.length - 1 ? 0.62 : 1.0,
  }));

  const records: HealthcareRecord[] = [];

  for (let i = 0; i < count; i++) {
    const encounterMonth = pickWeighted(rng, monthWeights);
    const monthIndex = MONTHS.indexOf(encounterMonth);
    const department = pickWeighted(rng, departments);
    const profile = DEPARTMENT_PROFILES[department];
    const ageGroup = pickWeighted(rng, ageGroups);
    const diagnosisCategory = pickWeighted(rng, profile.diagnoses);

    // Risk tier correlated with age & department complexity
    const ageRiskBoost =
      ageGroup === '80+' ? 0.24 : ageGroup === '65–79' ? 0.12 : ageGroup === '18–34' ? -0.14 : 0;
    const deptRiskBoost =
      department === 'Cardiology' || department === 'Oncology' || department === 'Pulmonology'
        ? 0.08
        : department === 'Orthopedics'
          ? -0.09
          : 0;
    const rRisk = rng() + ageRiskBoost + deptRiskBoost;
    const riskTier: RiskTier = rRisk > 0.72 ? 'High' : rRisk > 0.34 ? 'Moderate' : 'Low';

    // Discharge workflow shifts gradually toward Pharmacist Med-Rec & Transitional Care in H2
    const h2Shift = monthIndex >= 6 ? 1.35 : 0.85;
    const dischargeProtocol = pickWeighted<DischargeProtocol>(rng, [
      { value: 'Standard Discharge', weight: riskTier === 'High' ? 30 : 44 },
      { value: 'Pharmacist Med-Rec', weight: 26 * h2Shift },
      { value: 'Telehealth 72h Follow-up', weight: 19 },
      { value: 'Transitional Care Bundle', weight: (riskTier === 'High' ? 24 : 14) * h2Shift },
    ]);

    const medRecBase =
      dischargeProtocol === 'Pharmacist Med-Rec' || dischargeProtocol === 'Transitional Care Bundle'
        ? 0.94
        : dischargeProtocol === 'Telehealth 72h Follow-up'
          ? 0.68
          : 0.42;
    const medRecMissing = rng() < 0.024;
    const medReconciliationCompleted = medRecMissing ? null : rng() < medRecBase;

    const polypharmacyCount = Math.max(
      1,
      Math.round(
        (riskTier === 'High' ? 7.8 : riskTier === 'Moderate' ? 5.1 : 2.9) + (rng() - 0.5) * 3.4
      )
    );

    // Adherence (PDC %) strongly influenced by discharge workflow, med-rec, and polypharmacy
    const protocolAdherenceDelta =
      dischargeProtocol === 'Transitional Care Bundle'
        ? 10.5
        : dischargeProtocol === 'Pharmacist Med-Rec'
          ? 7.8
          : dischargeProtocol === 'Telehealth 72h Follow-up'
            ? 3.6
            : -6.4;
    const riskAdherenceDelta = riskTier === 'High' ? -4.8 : riskTier === 'Low' ? 4.2 : 0;
    const trendImprovement = monthIndex * 0.35;
    const rawAdherence =
      profile.baseAdherence +
      protocolAdherenceDelta +
      riskAdherenceDelta +
      trendImprovement +
      (rng() - 0.5) * 18;
    const adherenceMissing = rng() < 0.014;
    const adherencePct = adherenceMissing
      ? null
      : Math.max(32, Math.min(99, Math.round(rawAdherence * 10) / 10));

    // Fill delay days (higher when standard discharge or low adherence)
    const fillDelayMissing = rng() < 0.036;
    const rawFillDelay =
      dischargeProtocol === 'Standard Discharge'
        ? 2.8 + rng() * 4.5
        : dischargeProtocol === 'Transitional Care Bundle'
          ? 0.4 + rng() * 1.8
          : 1.1 + rng() * 2.8;
    const fillDelayDays = fillDelayMissing ? null : Math.round(rawFillDelay * 10) / 10;

    // 30-day readmission probability tightly linked to adherence, risk tier, and discharge workflow
    const effectiveAdherence = adherencePct ?? 75;
    const lowAdherencePenalty = effectiveAdherence < 70 ? 0.14 : effectiveAdherence < 80 ? 0.05 : -0.065;
    const riskReadmitDelta = riskTier === 'High' ? 0.105 : riskTier === 'Low' ? -0.075 : 0;
    const protocolReadmitDelta =
      dischargeProtocol === 'Transitional Care Bundle'
        ? -0.065
        : dischargeProtocol === 'Pharmacist Med-Rec'
          ? -0.045
          : dischargeProtocol === 'Standard Discharge'
            ? 0.045
            : -0.015;
    const readmitProb = Math.max(
      0.02,
      Math.min(0.62, profile.baseReadmitProb + lowAdherencePenalty + riskReadmitDelta + protocolReadmitDelta)
    );
    const readmitted30d = rng() < readmitProb;

    // Safety / Adverse Event probability linked to polypharmacy, missing med-rec, and low adherence
    const medRecSafetyDelta = medReconciliationCompleted === false ? 0.055 : -0.025;
    const polySafetyDelta = polypharmacyCount >= 7 ? 0.04 : 0;
    const adherenceSafetyDelta = effectiveAdherence < 72 ? 0.035 : 0;
    const safetyTrendDelta = monthIndex >= 7 ? -0.018 : 0.008;
    const safetyProb = Math.max(
      0.015,
      Math.min(0.38, profile.baseSafetyProb + medRecSafetyDelta + polySafetyDelta + adherenceSafetyDelta + safetyTrendDelta)
    );
    const adverseEventOccurred = rng() < safetyProb;

    let eventType: SafetyEventType = 'None';
    let eventSeverity: SafetyEventSeverity = 'None';
    if (adverseEventOccurred) {
      eventType = pickWeighted<SafetyEventType>(rng, [
        { value: 'Adverse Drug Event', weight: 38 },
        { value: 'Dosage Discrepancy', weight: 25 },
        { value: 'Anticoagulation Bleed', weight: department === 'Cardiology' || department === 'Oncology' ? 22 : 8 },
        { value: 'Post-Discharge Fall', weight: ageGroup === '80+' || department === 'Orthopedics' ? 24 : 11 },
        { value: 'Care Transition Delay', weight: 14 },
      ]);
      eventSeverity = pickWeighted<SafetyEventSeverity>(rng, [
        { value: 'Minor', weight: riskTier === 'High' ? 32 : 52 },
        { value: 'Moderate', weight: 42 },
        { value: 'Severe', weight: riskTier === 'High' ? 26 : 10 },
      ]);
    }

    const losMissing = rng() < 0.01;
    const lengthOfStayDays = losMissing
      ? null
      : Math.max(1, Math.round((profile.avgLos + (riskTier === 'High' ? 1.9 : 0) + (rng() - 0.5) * 3.2) * 10) / 10);

    const medicationClass = profile.medClasses[Math.floor(rng() * profile.medClasses.length)];

    records.push({
      episodeId: `SYN-${String(10001 + i)}`,
      encounterMonth,
      department,
      ageGroup,
      diagnosisCategory,
      riskTier,
      dischargeProtocol,
      lengthOfStayDays,
      readmitted30d,
      medicationClass,
      polypharmacyCount,
      adherencePct,
      fillDelayDays,
      medReconciliationCompleted,
      adverseEventOccurred,
      eventType,
      eventSeverity,
    });
  }

  return records;
}

export const BUILTIN_SYNTHETIC_RECORDS: HealthcareRecord[] = generateSyntheticDataset(420);

export const DEFAULT_INGESTION_AUDIT: IngestionAudit = {
  sourceName: 'synthetic_healthcare_records_2026.csv',
  sourceType: 'synthetic-builtin',
  ingestedAt: '2026-11-26 09:00 UTC',
  totalRowsParsed: BUILTIN_SYNTHETIC_RECORDS.length,
  validRowsRetained: BUILTIN_SYNTHETIC_RECORDS.length,
  droppedRows: 0,
  quarantinedPiiColumns: [],
  detectedColumns: [
    'episode_id',
    'encounter_month',
    'department',
    'age_group',
    'diagnosis_category',
    'risk_tier',
    'discharge_protocol',
    'length_of_stay_days',
    'readmitted_30d',
    'medication_class',
    'polypharmacy_count',
    'adherence_pct',
    'fill_delay_days',
    'med_reconciliation_completed',
    'adverse_event_occurred',
    'event_type',
    'event_severity',
  ],
  schemaWarnings: [],
};

export function recordsToCsvString(records: HealthcareRecord[]): string {
  const headers = [
    'episode_id',
    'encounter_month',
    'department',
    'age_group',
    'diagnosis_category',
    'risk_tier',
    'discharge_protocol',
    'length_of_stay_days',
    'readmitted_30d',
    'medication_class',
    'polypharmacy_count',
    'adherence_pct',
    'fill_delay_days',
    'med_reconciliation_completed',
    'adverse_event_occurred',
    'event_type',
    'event_severity',
  ];

  const escapeCsv = (val: string | number | boolean | null): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) =>
    [
      r.episodeId,
      r.encounterMonth,
      r.department,
      r.ageGroup,
      r.diagnosisCategory,
      r.riskTier,
      r.dischargeProtocol,
      r.lengthOfStayDays,
      r.readmitted30d ? 1 : 0,
      r.medicationClass,
      r.polypharmacyCount,
      r.adherencePct,
      r.fillDelayDays,
      r.medReconciliationCompleted === null ? '' : r.medReconciliationCompleted ? 1 : 0,
      r.adverseEventOccurred ? 1 : 0,
      r.eventType,
      r.eventSeverity,
    ]
      .map(escapeCsv)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
