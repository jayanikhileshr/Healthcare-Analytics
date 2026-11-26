import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  Search,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AggregatedExplorerRow,
  CohortBreakdownPoint,
  DepartmentComparisonPoint,
  SafetyTrendPoint,
  SafetyUnitPoint,
} from '../types/healthcare';

interface AnalyticalDashboardProps {
  totalFiltered: number;
  suppressionThreshold: number;
  patientPharmacyByDept: DepartmentComparisonPoint[];
  patientPharmacyByProtocol: DepartmentComparisonPoint[];
  patientPharmacyByRisk: DepartmentComparisonPoint[];
  safetyTrend: SafetyTrendPoint[];
  safetyByUnit: SafetyUnitPoint[];
  cohortByAge: CohortBreakdownPoint[];
  cohortByDiagnosis: CohortBreakdownPoint[];
  cohortByProtocol: CohortBreakdownPoint[];
  explorerDeptRisk: AggregatedExplorerRow[];
  explorerDiagProtocol: AggregatedExplorerRow[];
  activeDepartmentFilter: string;
  onSelectDepartmentCrossFilter: (dept: string) => void;
  onResetFilters: () => void;
}

type SortKey =
  | 'primaryGroup'
  | 'episodes'
  | 'readmissionRate'
  | 'adherencePct'
  | 'adverseEventRate'
  | 'avgLosDays';

export const AnalyticalDashboard: React.FC<AnalyticalDashboardProps> = ({
  totalFiltered,
  suppressionThreshold,
  patientPharmacyByDept,
  patientPharmacyByProtocol,
  patientPharmacyByRisk,
  safetyTrend,
  safetyByUnit,
  cohortByAge,
  cohortByDiagnosis,
  cohortByProtocol,
  explorerDeptRisk,
  explorerDiagProtocol,
  activeDepartmentFilter,
  onSelectDepartmentCrossFilter,
  onResetFilters,
}) => {
  const [chart1Mode, setChart1Mode] = useState<'department' | 'protocol' | 'risk'>('department');
  const [chart2Mode, setChart2Mode] = useState<'trend' | 'unit'>('trend');
  const [chart3Mode, setChart3Mode] = useState<'diagnosis' | 'age' | 'protocol'>('diagnosis');

  // Data Explorer state
  const [explorerOpen, setExplorerOpen] = useState<boolean>(true);
  const [explorerGrouping, setExplorerGrouping] = useState<'dept_risk' | 'diag_protocol'>(
    'dept_risk'
  );
  const [explorerSearch, setExplorerSearch] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('episodes');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  const chart1Data =
    chart1Mode === 'department'
      ? patientPharmacyByDept
      : chart1Mode === 'protocol'
        ? patientPharmacyByProtocol
        : patientPharmacyByRisk;

  const chart3Data =
    chart3Mode === 'diagnosis'
      ? cohortByDiagnosis
      : chart3Mode === 'age'
        ? cohortByAge
        : cohortByProtocol;

  const rawExplorerRows =
    explorerGrouping === 'dept_risk' ? explorerDeptRisk : explorerDiagProtocol;

  const filteredExplorerRows = useMemo(() => {
    const q = explorerSearch.trim().toLowerCase();
    const list = q
      ? rawExplorerRows.filter(
          (row) =>
            row.primaryGroup.toLowerCase().includes(q) ||
            row.secondaryGroup.toLowerCase().includes(q)
        )
      : [...rawExplorerRows];

    list.sort((a, b) => {
      if (sortKey === 'primaryGroup') {
        return sortAsc
          ? a.primaryGroup.localeCompare(b.primaryGroup)
          : b.primaryGroup.localeCompare(a.primaryGroup);
      }
      const va = a[sortKey] ?? -1;
      const vb = b[sortKey] ?? -1;
      return sortAsc ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });
    return list;
  }, [rawExplorerRows, explorerSearch, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleExportAggregatedCsv = () => {
    const primaryHeader = explorerGrouping === 'dept_risk' ? 'Department' : 'Diagnosis_Category';
    const secondaryHeader =
      explorerGrouping === 'dept_risk' ? 'Risk_Tier' : 'Discharge_Protocol';

    const headers = [
      primaryHeader,
      secondaryHeader,
      'Episode_Count',
      'Readmission_30d_Pct',
      'Adherence_PDC_Pct',
      'Adverse_Event_Pct',
      'Avg_LOS_Days',
      'Med_Rec_Completed_Pct',
      'Governance_Status',
    ];

    const lines = filteredExplorerRows.map((row) =>
      row.suppressed
        ? [
            `"${row.primaryGroup}"`,
            `"${row.secondaryGroup}"`,
            `"<${suppressionThreshold} (Suppressed)"`,
            'Suppressed',
            'Suppressed',
            'Suppressed',
            'Suppressed',
            'Suppressed',
            `Masked (k<${suppressionThreshold})`,
          ].join(',')
        : [
            `"${row.primaryGroup}"`,
            `"${row.secondaryGroup}"`,
            row.episodes,
            row.readmissionRate?.toFixed(1) ?? '',
            row.adherencePct?.toFixed(1) ?? '',
            row.adverseEventRate?.toFixed(1) ?? '',
            row.avgLosDays?.toFixed(1) ?? '',
            row.medRecRate?.toFixed(1) ?? '',
            'Aggregated De-Identified',
          ].join(',')
    );

    const blob = new Blob([[headers.join(','), ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `deidentified_aggregated_summary_${explorerGrouping}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (totalFiltered === 0) {
    return (
      <section
        id="cross-domain-evidence"
        className="scroll-mt-20 bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3"
      >
        <h2 className="font-display text-lg font-bold text-[#0F172A]">
          No Episodes Match the Active Filter Scope
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Adjust the Department, Risk Tier, or Period filters to inspect cross-domain patient,
          pharmacy, and safety evidence.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Reset All Filters
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-10">
      {/* Section 2: Cross-Domain Analytical Dashboard */}
      <section id="cross-domain-evidence" className="scroll-mt-20 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#0D9488]">
              02. Cross-Domain Analytical Evidence
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
              Patient Outcomes, Pharmacy Adherence & Clinical Safety
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Click any department bar in Chart 1 to cross-filter the entire decision brief.
          </p>
        </div>

        {/* Row 1: Chart 1 (Patient + Pharmacy) and Chart 2 (Safety + Patient) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* CHART 1: Patient + Pharmacy */}
          <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5 print-avoid-break print-flat">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-slate-500">
                  Patient + Pharmacy Domain · Cross-Filter Enabled
                </p>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Medication Adherence (PDC) vs. 30-Day Readmission Rate
                </h3>
              </div>

              <div
                role="group"
                aria-label="Chart 1 segmentation"
                className="no-print inline-flex items-center p-0.5 bg-slate-100 rounded-md self-start shrink-0"
              >
                {(
                  [
                    { key: 'department', label: 'Dept' },
                    { key: 'protocol', label: 'Workflow' },
                    { key: 'risk', label: 'Risk' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setChart1Mode(tab.key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      chart1Mode === tab.key
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chart1Data}
                  margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="segment"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                    interval={0}
                    angle={chart1Mode === 'protocol' ? -12 : -15}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 40]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#4F46E5' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as DepartmentComparisonPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
                          <p className="font-semibold text-[#0F172A]">{label}</p>
                          {pt.suppressed ? (
                            <p className="text-amber-700 font-medium">
                              Suppressed (n &lt; {suppressionThreshold}) per Privacy Policy
                            </p>
                          ) : (
                            <div className="space-y-1 font-mono tabular-nums">
                              <p className="text-slate-600">Episodes: {pt.episodes}</p>
                              <p className="text-[#0D9488] font-medium">
                                Pharmacy Adherence: {pt.adherencePct.toFixed(1)}%
                              </p>
                              <p className="text-[#4F46E5] font-medium">
                                30-Day Readmission: {pt.readmissionRate.toFixed(1)}%
                              </p>
                              <p className="text-slate-600">
                                Safety Event Rate: {pt.adverseEventRate.toFixed(1)}%
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }}
                    iconType="square"
                  />
                  <ReferenceLine
                    yAxisId="left"
                    y={80}
                    stroke="#0D9488"
                    strokeDasharray="4 4"
                    label={{
                      value: '80% PDC Goal',
                      position: 'insideTopRight',
                      fill: '#0F766E',
                      fontSize: 10,
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="adherencePct"
                    name="Pharmacy Adherence (%)"
                    fill="#0D9488"
                    fillOpacity={0.85}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={36}
                    className={chart1Mode === 'department' ? 'cursor-pointer' : ''}
                    onClick={(data) => {
                      const payload = data?.payload as DepartmentComparisonPoint | undefined;
                      if (chart1Mode === 'department' && payload?.segment) {
                        const clicked = payload.segment;
                        onSelectDepartmentCrossFilter(
                          activeDepartmentFilter === clicked ? 'All' : clicked
                        );
                      }
                    }}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="readmissionRate"
                    name="30-Day Readmission (%)"
                    stroke="#4F46E5"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#4F46E5', strokeWidth: 2, stroke: '#FFFFFF' }}
                    activeDot={{ r: 6 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <p className="text-xs text-slate-500 border-t border-slate-100 pt-3 leading-relaxed">
              Inverse relationship observed: segments with higher post-discharge fill adherence
              consistently track lower 30-day readmission incidence.
            </p>
          </article>

          {/* CHART 2: Safety + Patient */}
          <article className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between gap-5 print-avoid-break print-flat">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-slate-500">Safety + Patient Domain</p>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  {chart2Mode === 'trend'
                    ? 'Adverse Safety Incidents & Severity Over Time'
                    : 'Safety Incident Breakdown by Care Unit'}
                </h3>
              </div>

              <div
                role="group"
                aria-label="Chart 2 view mode"
                className="no-print inline-flex items-center p-0.5 bg-slate-100 rounded-md self-start shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setChart2Mode('trend')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chart2Mode === 'trend'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  Monthly Trend
                </button>
                <button
                  type="button"
                  onClick={() => setChart2Mode('unit')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chart2Mode === 'unit'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  By Care Unit
                </button>
              </div>
            </div>

            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chart2Mode === 'trend' ? (
                  <ComposedChart
                    data={safetyTrend}
                    margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={46}
                    />
                    <YAxis
                      yAxisId="left"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 30]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0].payload as SafetyTrendPoint;
                        return (
                          <div className="bg-white border border-slate-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
                            <p className="font-semibold text-[#0F172A]">
                              {label} ({pt.episodes} episodes)
                            </p>
                            <div className="space-y-0.5 font-mono tabular-nums">
                              <p className="text-[#0F172A] font-semibold">
                                Event Rate: {pt.eventRate.toFixed(1)}% ({pt.totalEvents} events)
                              </p>
                              <p className="text-[#DC2626]">Severe: {pt.severe}</p>
                              <p className="text-[#D97706]">Moderate: {pt.moderate}</p>
                              <p className="text-slate-600">Minor: {pt.minor}</p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="minor"
                      stackId="sev"
                      name="Minor"
                      fill="#94A3B8"
                      maxBarSize={24}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="moderate"
                      stackId="sev"
                      name="Moderate"
                      fill="#D97706"
                      maxBarSize={24}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="severe"
                      stackId="sev"
                      name="Severe"
                      fill="#DC2626"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="eventRate"
                      name="Incident Rate (%)"
                      stroke="#0F172A"
                      strokeWidth={2.2}
                      dot={{ r: 3, fill: '#0F172A' }}
                    />
                  </ComposedChart>
                ) : (
                  <ComposedChart
                    data={safetyByUnit}
                    margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="department"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickLine={false}
                      axisLine={{ stroke: '#CBD5E1' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                      height={46}
                    />
                    <YAxis
                      yAxisId="left"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 30]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#0F172A' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const pt = payload[0].payload as SafetyUnitPoint;
                        return (
                          <div className="bg-white border border-slate-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
                            <p className="font-semibold text-[#0F172A]">
                              {label} ({pt.episodes} episodes)
                            </p>
                            <div className="space-y-0.5 font-mono tabular-nums">
                              <p className="text-[#0F172A] font-semibold">
                                Incident Rate: {pt.eventRate.toFixed(1)}% ({pt.totalEvents} total)
                              </p>
                              <p className="text-[#DC2626]">
                                Adverse Drug Events: {pt.adverseDrugEvent}
                              </p>
                              <p className="text-[#D97706]">
                                Dosage Discrepancies: {pt.dosageDiscrepancy}
                              </p>
                              <p className="text-slate-600">
                                Other Incidents: {pt.otherSafetyEvents}
                              </p>
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="adverseDrugEvent"
                      stackId="unit"
                      name="Adverse Drug Event"
                      fill="#DC2626"
                      maxBarSize={30}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="dosageDiscrepancy"
                      stackId="unit"
                      name="Dosage Discrepancy"
                      fill="#D97706"
                      maxBarSize={30}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="otherSafetyEvents"
                      stackId="unit"
                      name="Falls / Transition Delays"
                      fill="#64748B"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={30}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="eventRate"
                      name="Unit Event Rate (%)"
                      stroke="#0F172A"
                      strokeWidth={2.2}
                      dot={{ r: 3.5, fill: '#0F172A' }}
                    />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>

            <p className="text-xs text-slate-500 border-t border-slate-100 pt-3 leading-relaxed">
              Adverse drug events and dosage discrepancies represent the majority of post-discharge
              safety events, concentrated in polypharmacy-intensive care units.
            </p>
          </article>
        </div>

        {/* Row 2: Chart 3 (Cohort Breakdown) */}
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 print-avoid-break print-flat">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                Cohort Risk Stratification · Small-Cell Masking (k &ge; {suppressionThreshold})
              </p>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                High-Risk Patient Distribution & Outcomes by Cohort
              </h3>
            </div>

            <div
              role="group"
              aria-label="Chart 3 cohort dimension"
              className="no-print inline-flex items-center p-0.5 bg-slate-100 rounded-md self-start shrink-0"
            >
              {(
                [
                  { key: 'diagnosis', label: 'Diagnosis Category' },
                  { key: 'age', label: 'Age Group' },
                  { key: 'protocol', label: 'Discharge Protocol' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setChart3Mode(tab.key)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chart3Mode === tab.key
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chart3Data}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={{ stroke: '#CBD5E1' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={150}
                    tick={{ fontSize: 11, fill: '#0F172A' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as CohortBreakdownPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md px-3.5 py-2.5 shadow-sm text-xs space-y-1.5">
                          <p className="font-semibold text-[#0F172A]">{label}</p>
                          {pt.suppressed ? (
                            <p className="text-amber-700 font-medium">
                              Suppressed (n &lt; {suppressionThreshold})
                            </p>
                          ) : (
                            <div className="space-y-0.5 font-mono tabular-nums">
                              <p className="text-slate-600">Total Episodes: {pt.totalCount}</p>
                              <p className="text-[#4F46E5] font-medium">
                                High Risk: {pt.highRiskCount}
                              </p>
                              <p className="text-[#0D9488]">
                                Moderate Risk: {pt.moderateRiskCount}
                              </p>
                              <p className="text-slate-500">Low Risk: {pt.lowRiskCount}</p>
                              <p className="text-[#0F172A] font-semibold pt-1 border-t border-slate-100">
                                Readmission: {pt.readmissionRate.toFixed(1)}% · PDC:{' '}
                                {pt.adherencePct.toFixed(1)}%
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="highRiskCount"
                    stackId="risk"
                    name="High Risk"
                    fill="#4F46E5"
                    barSize={18}
                  />
                  <Bar
                    dataKey="moderateRiskCount"
                    stackId="risk"
                    name="Moderate Risk"
                    fill="#0D9488"
                    barSize={18}
                  />
                  <Bar
                    dataKey="lowRiskCount"
                    stackId="risk"
                    name="Low Risk"
                    fill="#CBD5E1"
                    radius={[0, 3, 3, 0]}
                    barSize={18}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Companion Cohort Outcome Summary Table */}
            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6">
              <p className="text-xs font-semibold text-[#0F172A] mb-3">
                Cohort Outcome Rates (Top Segments)
              </p>
              <div className="divide-y divide-slate-100 text-xs">
                {chart3Data.slice(0, 6).map((item) => (
                  <div
                    key={item.label}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-700 truncate font-medium">{item.label}</span>
                    {item.suppressed ? (
                      <span className="font-mono text-amber-700 whitespace-nowrap shrink-0">
                        &lt; {suppressionThreshold} masked
                      </span>
                    ) : (
                      <span className="font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                        <strong className="text-[#0F172A]">
                          {item.readmissionRate.toFixed(1)}%
                        </strong>{' '}
                        readmit · {item.adherencePct.toFixed(0)}% PDC
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Section 2B: Toggleable De-Identified Aggregated Data Explorer */}
      <section
        id="data-explorer"
        className="scroll-mt-20 bg-white border border-slate-200 rounded-lg overflow-hidden print-flat"
      >
        <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#0D9488]">Aggregated Data Explorer</span>
              <span aria-hidden="true">·</span>
              <span>Zero Individual Patient Rows</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Cell Suppression k &ge; {suppressionThreshold}
              </span>
            </div>
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              De-Identified Cohort Summary Table
            </h3>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Explorer grouping"
              className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-md"
            >
              <button
                type="button"
                onClick={() => setExplorerGrouping('dept_risk')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  explorerGrouping === 'dept_risk'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Dept × Risk
              </button>
              <button
                type="button"
                onClick={() => setExplorerGrouping('diag_protocol')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  explorerGrouping === 'diag_protocol'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Diagnosis × Workflow
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportAggregatedCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Summary</span>
            </button>

            <button
              type="button"
              onClick={() => setExplorerOpen((prev) => !prev)}
              aria-expanded={explorerOpen}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{explorerOpen ? 'Hide Table' : 'Show Table'}</span>
              {explorerOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {explorerOpen && (
          <div>
            {/* Search Filter */}
            <div className="no-print px-6 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="relative max-w-xs w-full">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={explorerSearch}
                  onChange={(e) => setExplorerSearch(e.target.value)}
                  placeholder="Filter cohort rows..."
                  aria-label="Filter aggregated cohort rows"
                  className="w-full h-8 pl-8 pr-3 text-xs text-[#0F172A] bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488]"
                />
              </div>
              <p className="text-xs text-slate-500 font-mono tabular-nums">
                Showing {filteredExplorerRows.length} aggregated cohorts (
                {filteredExplorerRows.filter((r) => r.suppressed).length} suppressed &lt;{' '}
                {suppressionThreshold})
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                    <th className="py-2.5 px-6 font-semibold">
                      <button
                        type="button"
                        onClick={() => handleSort('primaryGroup')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>
                          {explorerGrouping === 'dept_risk' ? 'Department' : 'Diagnosis Category'}
                        </span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold">
                      {explorerGrouping === 'dept_risk' ? 'Risk Tier' : 'Discharge Workflow'}
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('episodes')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>Episodes</span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('readmissionRate')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>30d Readmit</span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('adherencePct')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>Adherence (PDC)</span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('adverseEventRate')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>Safety Event</span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('avgLosDays')}
                        className="inline-flex items-center gap-1 hover:text-[#0F172A] cursor-pointer"
                      >
                        <span>Avg LOS</span>
                        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-2.5 px-6 font-semibold text-right">Med-Rec %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExplorerRows.map((row) => (
                    <tr
                      key={row.id}
                      className={`h-10 transition-colors ${
                        row.suppressed
                          ? 'bg-slate-50/70 text-slate-400'
                          : 'hover:bg-slate-50/90 text-slate-800'
                      }`}
                    >
                      <td className="py-2.5 px-6 font-medium text-[#0F172A]">
                        {row.primaryGroup}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{row.secondaryGroup}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {row.suppressed ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            &lt; {suppressionThreshold}
                          </span>
                        ) : (
                          row.episodes
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {row.suppressed ? (
                          'Suppressed'
                        ) : (
                          <span
                            className={
                              (row.readmissionRate ?? 0) > 18
                                ? 'text-[#DC2626] font-semibold'
                                : 'text-[#0F172A]'
                            }
                          >
                            {row.readmissionRate?.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {row.suppressed ? (
                          'Suppressed'
                        ) : (
                          <span
                            className={
                              (row.adherencePct ?? 0) < 75
                                ? 'text-[#D97706] font-semibold'
                                : 'text-[#0D9488] font-medium'
                            }
                          >
                            {row.adherencePct?.toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {row.suppressed ? 'Suppressed' : `${row.adverseEventRate?.toFixed(1)}%`}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {row.suppressed
                          ? 'Suppressed'
                          : row.avgLosDays !== null
                            ? `${row.avgLosDays.toFixed(1)} d`
                            : '—'}
                      </td>
                      <td className="py-2.5 px-6 text-right font-mono tabular-nums">
                        {row.suppressed
                          ? 'Suppressed'
                          : row.medRecRate !== null
                            ? `${row.medRecRate.toFixed(1)}%`
                            : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
