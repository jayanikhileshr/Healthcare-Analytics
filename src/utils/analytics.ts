import {
  AggregatedExplorerRow,
  CohortBreakdownPoint,
  DataQualityReport,
  DepartmentComparisonPoint,
  ExecutiveRecommendation,
  FieldCompleteness,
  FilterState,
  HealthcareRecord,
  KpiSummary,
  SafetyTrendPoint,
  SafetyUnitPoint,
} from '../types/healthcare';

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan',
  '02': 'Feb',
  '03': 'Mar',
  '04': 'Apr',
  '05': 'May',
  '06': 'Jun',
  '07': 'Jul',
  '08': 'Aug',
  '09': 'Sep',
  '10': 'Oct',
  '11': 'Nov',
  '12': 'Dec',
};

export function formatMonthShort(ym: string): string {
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  const mon = MONTH_LABELS[parts[1]] || parts[1];
  return `${mon} '${parts[0].slice(-2)}`;
}

export function getSortedMonths(records: HealthcareRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.encounterMonth) set.add(r.encounterMonth);
  }
  return Array.from(set).sort();
}

export function getUniqueDepartments(records: HealthcareRecord[]): string[] {
  const set = new Set<string>();
  for (const r of records) {
    if (r.department) set.add(r.department);
  }
  return Array.from(set).sort();
}

export function filterRecords(records: HealthcareRecord[], filters: FilterState): HealthcareRecord[] {
  const sortedMonths = getSortedMonths(records);
  let allowedMonths: Set<string> | null = null;

  if (sortedMonths.length > 0 && filters.dateRange !== 'all') {
    if (filters.dateRange === 'last_3m') {
      allowedMonths = new Set(sortedMonths.slice(-3));
    } else if (filters.dateRange === 'last_6m') {
      allowedMonths = new Set(sortedMonths.slice(-6));
    } else if (filters.dateRange === 'h1') {
      const half = Math.max(1, Math.floor(sortedMonths.length / 2));
      allowedMonths = new Set(sortedMonths.slice(0, half));
    } else if (filters.dateRange === 'h2') {
      const half = Math.max(1, Math.floor(sortedMonths.length / 2));
      allowedMonths = new Set(sortedMonths.slice(half));
    }
  }

  return records.filter((r) => {
    if (filters.department !== 'All' && r.department !== filters.department) return false;
    if (filters.riskTier !== 'All' && r.riskTier !== filters.riskTier) return false;
    if (allowedMonths && !allowedMonths.has(r.encounterMonth)) return false;
    return true;
  });
}

function safeRate(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function safeAvg(values: Array<number | null>): number {
  const valid = values.filter((v): v is number => v !== null && !Number.isNaN(v));
  if (valid.length === 0) return 0;
  const sum = valid.reduce((a, b) => a + b, 0);
  return Math.round((sum / valid.length) * 10) / 10;
}

export function computeKpiSummary(records: HealthcareRecord[]): KpiSummary {
  const total = records.length;
  const readmitCount = records.filter((r) => r.readmitted30d).length;
  const safetyCount = records.filter((r) => r.adverseEventOccurred).length;
  const highRiskRecords = records.filter((r) => r.riskTier === 'High');
  const highRiskReadmits = highRiskRecords.filter((r) => r.readmitted30d).length;

  const readmissionRate = safeRate(readmitCount, total);
  const adherenceAvg = safeAvg(records.map((r) => r.adherencePct));
  const adverseEventRate = safeRate(safetyCount, total);
  const highRiskSharePct = safeRate(highRiskRecords.length, total);
  const highRiskReadmissionSharePct = safeRate(highRiskReadmits, Math.max(1, readmitCount));

  // Period-over-period delta: second half of filtered window vs first half
  const months = getSortedMonths(records);
  let readmissionDelta = 0;
  let adherenceDelta = 0;
  let adverseEventDelta = 0;

  if (months.length >= 2) {
    const mid = Math.floor(months.length / 2);
    const earlySet = new Set(months.slice(0, mid));
    const lateSet = new Set(months.slice(mid));
    const early = records.filter((r) => earlySet.has(r.encounterMonth));
    const late = records.filter((r) => lateSet.has(r.encounterMonth));

    if (early.length > 0 && late.length > 0) {
      readmissionDelta =
        Math.round(
          (safeRate(late.filter((r) => r.readmitted30d).length, late.length) -
            safeRate(early.filter((r) => r.readmitted30d).length, early.length)) *
            10
        ) / 10;
      adherenceDelta =
        Math.round(
          (safeAvg(late.map((r) => r.adherencePct)) - safeAvg(early.map((r) => r.adherencePct))) * 10
        ) / 10;
      adverseEventDelta =
        Math.round(
          (safeRate(late.filter((r) => r.adverseEventOccurred).length, late.length) -
            safeRate(early.filter((r) => r.adverseEventOccurred).length, early.length)) *
            10
        ) / 10;
    }
  }

  return {
    totalEpisodes: total,
    readmissionRate,
    readmissionBenchmark: 14.5,
    readmissionDelta,
    adherenceAvg,
    adherenceBenchmark: 80.0,
    adherenceDelta,
    adverseEventRate,
    adverseEventBenchmark: 7.5,
    adverseEventDelta,
    highRiskCount: highRiskRecords.length,
    highRiskSharePct,
    highRiskReadmissionSharePct,
  };
}

export function computePatientPharmacyComparison(
  records: HealthcareRecord[],
  dimension: 'department' | 'dischargeProtocol' | 'riskTier',
  suppressionThreshold: number
): DepartmentComparisonPoint[] {
  const groups = new Map<string, HealthcareRecord[]>();
  for (const r of records) {
    const key =
      dimension === 'department'
        ? r.department
        : dimension === 'dischargeProtocol'
          ? r.dischargeProtocol
          : r.riskTier;
    const list = groups.get(key) || [];
    list.push(r);
    groups.set(key, list);
  }

  const orderMap: Record<string, number> = {
    Low: 1,
    Moderate: 2,
    High: 3,
    'Standard Discharge': 1,
    'Telehealth 72h Follow-up': 2,
    'Pharmacist Med-Rec': 3,
    'Transitional Care Bundle': 4,
  };

  return Array.from(groups.entries())
    .map(([segment, items]) => {
      const suppressed = items.length > 0 && items.length < suppressionThreshold;
      return {
        segment,
        episodes: items.length,
        adherencePct: suppressed ? 0 : safeAvg(items.map((i) => i.adherencePct)),
        readmissionRate: suppressed
          ? 0
          : safeRate(items.filter((i) => i.readmitted30d).length, items.length),
        adverseEventRate: suppressed
          ? 0
          : safeRate(items.filter((i) => i.adverseEventOccurred).length, items.length),
        suppressed,
      };
    })
    .sort((a, b) => {
      if (orderMap[a.segment] && orderMap[b.segment]) {
        return orderMap[a.segment] - orderMap[b.segment];
      }
      return b.readmissionRate - a.readmissionRate;
    });
}

export function computeSafetyTrend(records: HealthcareRecord[]): SafetyTrendPoint[] {
  const months = getSortedMonths(records);
  return months.map((month) => {
    const items = records.filter((r) => r.encounterMonth === month);
    const events = items.filter((r) => r.adverseEventOccurred);
    return {
      month,
      label: formatMonthShort(month),
      episodes: items.length,
      totalEvents: events.length,
      eventRate: safeRate(events.length, items.length),
      minor: events.filter((e) => e.eventSeverity === 'Minor').length,
      moderate: events.filter((e) => e.eventSeverity === 'Moderate').length,
      severe: events.filter((e) => e.eventSeverity === 'Severe').length,
    };
  });
}

export function computeSafetyByUnit(records: HealthcareRecord[]): SafetyUnitPoint[] {
  const groups = new Map<string, HealthcareRecord[]>();
  for (const r of records) {
    const list = groups.get(r.department) || [];
    list.push(r);
    groups.set(r.department, list);
  }

  return Array.from(groups.entries())
    .map(([department, items]) => {
      const events = items.filter((i) => i.adverseEventOccurred);
      const ade = events.filter((e) => e.eventType === 'Adverse Drug Event').length;
      const dosage = events.filter((e) => e.eventType === 'Dosage Discrepancy').length;
      const other = events.length - ade - dosage;
      return {
        department,
        episodes: items.length,
        adverseDrugEvent: ade,
        dosageDiscrepancy: dosage,
        otherSafetyEvents: other,
        totalEvents: events.length,
        eventRate: safeRate(events.length, items.length),
      };
    })
    .sort((a, b) => b.eventRate - a.eventRate);
}

export function computeCohortBreakdown(
  records: HealthcareRecord[],
  dimension: 'ageGroup' | 'diagnosisCategory' | 'dischargeProtocol',
  suppressionThreshold: number
): CohortBreakdownPoint[] {
  const groups = new Map<string, HealthcareRecord[]>();
  for (const r of records) {
    const key =
      dimension === 'ageGroup'
        ? r.ageGroup
        : dimension === 'diagnosisCategory'
          ? r.diagnosisCategory
          : r.dischargeProtocol;
    const list = groups.get(key) || [];
    list.push(r);
    groups.set(key, list);
  }

  const ageOrder = ['18–34', '35–49', '50–64', '65–79', '80+'];

  return Array.from(groups.entries())
    .map(([label, items]) => {
      const suppressed = items.length > 0 && items.length < suppressionThreshold;
      return {
        label,
        totalCount: items.length,
        highRiskCount: suppressed ? 0 : items.filter((i) => i.riskTier === 'High').length,
        moderateRiskCount: suppressed ? 0 : items.filter((i) => i.riskTier === 'Moderate').length,
        lowRiskCount: suppressed ? 0 : items.filter((i) => i.riskTier === 'Low').length,
        readmissionRate: suppressed
          ? 0
          : safeRate(items.filter((i) => i.readmitted30d).length, items.length),
        adherencePct: suppressed ? 0 : safeAvg(items.map((i) => i.adherencePct)),
        suppressed,
      };
    })
    .sort((a, b) => {
      if (dimension === 'ageGroup') {
        const ia = ageOrder.indexOf(a.label);
        const ib = ageOrder.indexOf(b.label);
        if (ia !== -1 && ib !== -1) return ia - ib;
      }
      return b.highRiskCount - a.highRiskCount;
    });
}

export function computeAggregatedExplorer(
  records: HealthcareRecord[],
  grouping: 'dept_risk' | 'diag_protocol',
  suppressionThreshold: number
): AggregatedExplorerRow[] {
  const groups = new Map<string, { primary: string; secondary: string; items: HealthcareRecord[] }>();

  for (const r of records) {
    const primary = grouping === 'dept_risk' ? r.department : r.diagnosisCategory;
    const secondary = grouping === 'dept_risk' ? r.riskTier : r.dischargeProtocol;
    const key = `${primary}__${secondary}`;
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(r);
    } else {
      groups.set(key, { primary, secondary, items: [r] });
    }
  }

  return Array.from(groups.entries())
    .map(([id, { primary, secondary, items }]) => {
      const episodes = items.length;
      const suppressed = episodes < suppressionThreshold;
      if (suppressed) {
        return {
          id,
          primaryGroup: primary,
          secondaryGroup: secondary,
          episodes,
          suppressed: true,
          readmissionRate: null,
          adherencePct: null,
          adverseEventRate: null,
          avgLosDays: null,
          medRecRate: null,
        };
      }

      const validMedRec = items.filter((i) => i.medReconciliationCompleted !== null);
      const medRecDone = validMedRec.filter((i) => i.medReconciliationCompleted === true).length;

      return {
        id,
        primaryGroup: primary,
        secondaryGroup: secondary,
        episodes,
        suppressed: false,
        readmissionRate: safeRate(items.filter((i) => i.readmitted30d).length, episodes),
        adherencePct: safeAvg(items.map((i) => i.adherencePct)),
        adverseEventRate: safeRate(items.filter((i) => i.adverseEventOccurred).length, episodes),
        avgLosDays: safeAvg(items.map((i) => i.lengthOfStayDays)),
        medRecRate: validMedRec.length > 0 ? safeRate(medRecDone, validMedRec.length) : null,
      };
    })
    .sort((a, b) => b.episodes - a.episodes);
}

export function computeDataQualityReport(
  records: HealthcareRecord[],
  explorerRows: AggregatedExplorerRow[]
): DataQualityReport {
  const total = Math.max(1, records.length);

  const checkField = (
    field: string,
    label: string,
    isMissing: (r: HealthcareRecord) => boolean
  ): FieldCompleteness => {
    const missingCount = records.filter(isMissing).length;
    const missingPct = Math.round((missingCount / total) * 1000) / 10;
    const status: FieldCompleteness['status'] =
      missingPct === 0 ? 'Good' : missingPct <= 3.5 ? 'Watch' : 'Action Needed';
    return { field, label, missingCount, missingPct, status };
  };

  const fieldMetrics: FieldCompleteness[] = [
    checkField('adherencePct', 'Pharmacy Adherence (PDC %)', (r) => r.adherencePct === null),
    checkField('fillDelayDays', 'First-Fill Delay (Days)', (r) => r.fillDelayDays === null),
    checkField(
      'medReconciliationCompleted',
      'Med Reconciliation Flag',
      (r) => r.medReconciliationCompleted === null
    ),
    checkField('lengthOfStayDays', 'Inpatient Length of Stay', (r) => r.lengthOfStayDays === null),
  ];

  const totalCheckedCells = records.length * fieldMetrics.length;
  const totalMissingCells = fieldMetrics.reduce((acc, f) => acc + f.missingCount, 0);
  const overallCompletenessPct =
    totalCheckedCells > 0
      ? Math.round(((totalCheckedCells - totalMissingCells) / totalCheckedCells) * 1000) / 10
      : 100;

  // Reporting lag detection: compare final month volume against prior months average
  const months = getSortedMonths(records);
  let recentMonthVolumeDropPct = 0;
  let reportingLagNote = 'No material end-of-period reporting lag detected across monthly volumes.';

  if (months.length >= 3) {
    const lastMonth = months[months.length - 1];
    const priorMonths = months.slice(0, -1);
    const lastVol = records.filter((r) => r.encounterMonth === lastMonth).length;
    const avgPriorVol =
      priorMonths.reduce(
        (acc, m) => acc + records.filter((r) => r.encounterMonth === m).length,
        0
      ) / priorMonths.length;
    if (avgPriorVol > 0) {
      recentMonthVolumeDropPct = Math.round(((avgPriorVol - lastVol) / avgPriorVol) * 1000) / 10;
      if (recentMonthVolumeDropPct >= 15) {
        reportingLagNote = `${formatMonthShort(lastMonth)} volume is ${recentMonthVolumeDropPct}% below the prior-period monthly mean, indicating an expected 14–21 day pharmacy claims & 30-day readmission adjudication lag.`;
      }
    }
  }

  // Demographic representation audit vs typical regional inpatient census reference
  const expectedCensus: Record<string, number> = {
    '18–34': 14.0,
    '35–49': 18.0,
    '50–64': 26.0,
    '65–79': 28.0,
    '80+': 14.0,
  };

  const demographicRepresentation = Object.entries(expectedCensus).map(([group, expected]) => {
    const count = records.filter((r) => r.ageGroup === group).length;
    const actualPct = safeRate(count, records.length);
    const deltaPct = Math.round((actualPct - expected) * 10) / 10;
    return {
      group,
      actualPct,
      expectedCensusPct: expected,
      deltaPct,
      flagged: Math.abs(deltaPct) >= 6.0,
    };
  });

  const suppressedCellCount = explorerRows.filter((row) => row.suppressed).length;

  return {
    overallCompletenessPct,
    fieldMetrics,
    reportingLagNote,
    recentMonthVolumeDropPct,
    demographicRepresentation,
    suppressedCellCount,
    totalExplorerCells: explorerRows.length,
  };
}

export function generateExecutiveRecommendations(
  records: HealthcareRecord[],
  kpis: KpiSummary,
  deptComparison: DepartmentComparisonPoint[],
  protocolComparison: DepartmentComparisonPoint[]
): ExecutiveRecommendation[] {
  if (records.length === 0) {
    return [];
  }

  // Find highest readmission department (unsuppressed)
  const validDepts = deptComparison.filter((d) => !d.suppressed);
  const topReadmitDept = validDepts[0];

  // Compare Transitional Care Bundle / Pharmacist Med-Rec vs Standard Discharge
  const stdDischarge = protocolComparison.find((p) => p.segment === 'Standard Discharge');
  const bundledCare = protocolComparison.find(
    (p) => p.segment === 'Transitional Care Bundle' || p.segment === 'Pharmacist Med-Rec'
  );

  // Compare Safety rate with vs without Med-Rec
  const withMedRec = records.filter((r) => r.medReconciliationCompleted === true);
  const withoutMedRec = records.filter((r) => r.medReconciliationCompleted === false);
  const safetyWithMedRec = safeRate(
    withMedRec.filter((r) => r.adverseEventOccurred).length,
    withMedRec.length
  );
  const safetyWithoutMedRec = safeRate(
    withoutMedRec.filter((r) => r.adverseEventOccurred).length,
    withoutMedRec.length
  );

  // Low adherence cohort readmission rate vs >=80% adherence
  const lowAdh = records.filter((r) => r.adherencePct !== null && r.adherencePct < 75);
  const highAdh = records.filter((r) => r.adherencePct !== null && r.adherencePct >= 80);
  const lowAdhReadmit = safeRate(lowAdh.filter((r) => r.readmitted30d).length, lowAdh.length);
  const highAdhReadmit = safeRate(highAdh.filter((r) => r.readmitted30d).length, highAdh.length);

  const recs: ExecutiveRecommendation[] = [
    {
      id: 'rec-adherence',
      priority: 'Immediate',
      finding:
        lowAdh.length >= 5 && highAdh.length >= 5
          ? `Episodes below 75% pharmacy adherence show a ${lowAdhReadmit}% 30-day readmission rate versus ${highAdhReadmit}% among adherent cohorts (≥80% PDC).`
          : `Average pharmacy adherence is ${kpis.adherenceAvg}% against the ${kpis.adherenceBenchmark}% clinical threshold across ${kpis.totalEpisodes} episodes.`,
      action:
        topReadmitDept
          ? `Mandate bedside-to-pharmacy first-fill delivery and 72-hour adherence outreach in ${topReadmitDept.segment} (${topReadmitDept.readmissionRate}% readmissions, ${topReadmitDept.adherencePct}% PDC).`
          : 'Expand bedside first-fill dispensing and 72-hour pharmacist outreach for high-risk discharges.',
      owner: 'Chief Pharmacy Officer & Transitional Care Lead',
      targetMetric: 'Lift cohort PDC ≥ 82% within 90 days',
    },
    {
      id: 'rec-safety',
      priority: 'Near-Term',
      finding:
        withMedRec.length >= 5 && withoutMedRec.length >= 5
          ? `Adverse safety events occur at ${safetyWithoutMedRec}% when medication reconciliation is incomplete, compared to ${safetyWithMedRec}% when completed prior to discharge.`
          : `Overall adverse safety event incidence stands at ${kpis.adverseEventRate}%, with adverse drug events and dosage discrepancies as primary drivers.`,
      action:
        'Embed a hard EHR discharge verification stop for patients prescribed ≥6 concurrent medications (polypharmacy) requiring documented pharmacist reconciliation.',
      owner: 'VP Patient Safety & Clinical Informatics',
      targetMetric: 'Reduce preventable ADE rate below 6.0%',
    },
    {
      id: 'rec-workflow',
      priority: 'Systemic',
      finding:
        stdDischarge && bundledCare && !stdDischarge.suppressed && !bundledCare.suppressed
          ? `${bundledCare.segment} achieves ${bundledCare.readmissionRate}% 30-day readmissions compared to ${stdDischarge.readmissionRate}% under Standard Discharge.`
          : `High-risk cohorts represent ${kpis.highRiskSharePct}% of discharge volume yet account for ${kpis.highRiskReadmissionSharePct}% of all 30-day readmissions.`,
      action:
        'Reallocate transitional care bundle slots from low-risk discharges to High-Risk cohorts through a prospective 60-day quality pilot before system-wide policy rollout.',
      owner: 'Chief Medical Officer & Department Chairs',
      targetMetric: 'Close 30-day readmission gap to ≤ 14.5%',
    },
  ];

  return recs;
}
