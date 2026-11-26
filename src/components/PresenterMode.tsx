import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Bar,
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
  DataQualityReport,
  DepartmentComparisonPoint,
  ExecutiveRecommendation,
  FilterState,
  GovernancePolicy,
  IngestionAudit,
  KpiSummary,
  SafetyTrendPoint,
  SafetyUnitPoint,
} from '../types/healthcare';

interface PresenterModeProps {
  isOpen: boolean;
  onClose: () => void;
  kpis: KpiSummary;
  recommendations: ExecutiveRecommendation[];
  deptComparison: DepartmentComparisonPoint[];
  protocolComparison: DepartmentComparisonPoint[];
  safetyTrend: SafetyTrendPoint[];
  safetyByUnit: SafetyUnitPoint[];
  quality: DataQualityReport;
  policy: GovernancePolicy;
  audit: IngestionAudit;
  filters: FilterState;
  dateWindowLabel: string;
}

const SLIDE_TITLES = [
  '1. Operational Question & KPIs',
  '2. Patient & Pharmacy Evidence',
  '3. Safety Findings',
  '4. Limitations & Governance',
  '5. Leadership Recommendations',
];

const SPEAKER_NOTES = [
  'Open by anchoring leadership on our operational question and baseline scorecard. Note that all metrics reflect de-identified synthetic episodes with zero PII/PHI.',
  'Walk through the inverse relationship between post-discharge pharmacy adherence (PDC) and 30-day readmission rates. Highlight the gap between Standard Discharge and Transitional Care workflows.',
  'Connect medication workflows to patient safety: adverse drug events and dosage discrepancies drive the bulk of post-discharge incidents, especially in polypharmacy-heavy units.',
  'Build executive trust by explicitly calling out safe-use boundaries: small-cell suppression (k-anonymity), recent-month reporting lag, demographic representation variance, and correlation vs. causation caveats.',
  'Close with three accountable 90-day actions—prioritizing bedside first-fill outreach, EHR medication reconciliation stops, and a prospective high-risk transitional care pilot.',
];

export const PresenterMode: React.FC<PresenterModeProps> = ({
  isOpen,
  onClose,
  kpis,
  recommendations,
  deptComparison,
  protocolComparison,
  safetyTrend,
  safetyByUnit,
  quality,
  policy,
  audit,
  filters,
  dateWindowLabel,
}) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(180); // 3-minute briefing timer
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIndex((prev) => Math.min(SLIDE_TITLES.length - 1, prev + 1));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, timerRunning]);

  if (!isOpen) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const topSafetyUnit = safetyByUnit[0];
  const flaggedDemo = quality.demographicRepresentation.find((d) => d.flagged);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3-Minute Executive Briefing Presenter Mode"
      className="no-print fixed inset-0 z-50 bg-[#0F172A] text-white flex flex-col"
    >
      {/* Top Briefing Bar */}
      <div className="h-14 px-6 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
            Executive Briefing Mode
          </span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-400 truncate hidden sm:inline">
            {SLIDE_TITLES[slideIndex]}
          </span>
        </div>

        {/* 3-Minute Pacing Timer + Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-700 rounded-md">
            <Clock className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
            <span
              className={`font-mono tabular-nums text-xs font-semibold ${
                secondsLeft <= 30 ? 'text-amber-400' : 'text-slate-100'
              }`}
            >
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? 'Pause briefing timer' : 'Start briefing timer'}
              className="p-0.5 text-slate-300 hover:text-white cursor-pointer"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(180);
              }}
              aria-label="Reset briefing timer"
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowNotes((n) => !n)}
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              showNotes
                ? 'bg-slate-800 border-slate-600 text-white'
                : 'border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Speaker Notes</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white text-[#0F172A] rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Main Slide Stage */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center">
        <div className="w-full max-w-5xl bg-white text-[#0F172A] rounded-xl border border-slate-200 p-8 sm:p-10 shadow-2xl min-h-[520px] flex flex-col justify-between gap-8">
          {/* Slide Header Meta */}
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#0D9488]">
                Slide {slideIndex + 1} of {SLIDE_TITLES.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>Healthcare Analytics Decision Brief</span>
            </div>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
              <span>
                Synthetic De-Identified · N={kpis.totalEpisodes} · k&ge;{policy.suppressionThreshold}
              </span>
            </div>
          </div>

          {/* SLIDE 1: Operational Question & KPIs */}
          {slideIndex === 0 && (
            <div className="space-y-8 flex-1 flex flex-col justify-center">
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#4F46E5]">
                  Operational Question · {dateWindowLabel}
                  {filters.department !== 'All' ? ` · ${filters.department}` : ''}
                  {filters.riskTier !== 'All' ? ` · ${filters.riskTier} Risk` : ''}
                </p>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
                  How do medication adherence patterns and discharge workflows impact 30-day
                  readmissions and adverse safety events across departments?
                </h2>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">30-Day Readmission</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0F172A]">
                    {kpis.readmissionRate.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    Target &le; {kpis.readmissionBenchmark.toFixed(1)}%
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">Pharmacy Adherence</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0D9488]">
                    {kpis.adherenceAvg.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    Threshold &ge; {kpis.adherenceBenchmark.toFixed(1)}%
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">Adverse Safety Rate</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#0F172A]">
                    {kpis.adverseEventRate.toFixed(1)}%
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    Ceiling &le; {kpis.adverseEventBenchmark.toFixed(1)}%
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">High-Risk Cohort</p>
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#4F46E5]">
                    {kpis.highRiskCount}
                  </p>
                  <p className="text-xs text-slate-500 font-mono">
                    {kpis.highRiskReadmissionSharePct.toFixed(0)}% of readmissions
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 2: Patient & Pharmacy Evidence */}
          {slideIndex === 1 && (
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0D9488]">
                  Patient + Pharmacy Cross-Domain Evidence
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  Higher Pharmacy Fill Adherence Tracks Significantly Lower 30-Day Readmissions
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 h-[290px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={deptComparison}
                      margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="segment"
                        tick={{ fontSize: 11, fill: '#334155' }}
                        tickLine={false}
                        interval={0}
                        angle={-14}
                        textAnchor="end"
                        height={46}
                      />
                      <YAxis
                        yAxisId="left"
                        domain={[0, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 40]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#4F46E5' }}
                      />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <ReferenceLine
                        yAxisId="left"
                        y={80}
                        stroke="#0D9488"
                        strokeDasharray="4 4"
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="adherencePct"
                        name="Pharmacy Adherence (%)"
                        fill="#0D9488"
                        radius={[3, 3, 0, 0]}
                        maxBarSize={36}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="readmissionRate"
                        name="30-Day Readmission (%)"
                        stroke="#4F46E5"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#4F46E5' }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                <div className="lg:col-span-4 space-y-3 bg-slate-50 border border-slate-200 rounded-lg p-5">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Discharge Workflow Comparison
                  </p>
                  <div className="divide-y divide-slate-200 text-xs">
                    {protocolComparison.map((p) => (
                      <div key={p.segment} className="py-2 flex items-center justify-between gap-2">
                        <span className="text-slate-700 font-medium">{p.segment}</span>
                        <span className="font-mono tabular-nums text-[#0F172A]">
                          {p.suppressed
                            ? `<${policy.suppressionThreshold}`
                            : `${p.readmissionRate.toFixed(1)}% readmit`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 3: Safety Findings */}
          {slideIndex === 2 && (
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#DC2626]">
                  Clinical Safety & Incident Surveillance
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  Medication-Related Safety Events Concentrate in Polypharmacy Care Units
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 h-[290px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={safetyTrend}
                      margin={{ top: 10, right: 12, left: -12, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#334155' }}
                        tickLine={false}
                        interval={0}
                        angle={-16}
                        textAnchor="end"
                        height={46}
                      />
                      <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 30]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar yAxisId="left" dataKey="minor" stackId="s" name="Minor" fill="#94A3B8" />
                      <Bar
                        yAxisId="left"
                        dataKey="moderate"
                        stackId="s"
                        name="Moderate"
                        fill="#D97706"
                      />
                      <Bar
                        yAxisId="left"
                        dataKey="severe"
                        stackId="s"
                        name="Severe"
                        fill="#DC2626"
                        radius={[3, 3, 0, 0]}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="eventRate"
                        name="Incident Rate (%)"
                        stroke="#0F172A"
                        strokeWidth={2.2}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                <div className="lg:col-span-4 space-y-4 bg-slate-50 border border-slate-200 rounded-lg p-5">
                  <div>
                    <p className="text-xs text-slate-500">Highest-Burden Care Unit</p>
                    <p className="font-display text-lg font-bold text-[#0F172A] mt-0.5">
                      {topSafetyUnit ? topSafetyUnit.department : 'N/A'}
                    </p>
                    {topSafetyUnit && (
                      <p className="text-xs font-mono tabular-nums text-[#DC2626] font-semibold mt-0.5">
                        {topSafetyUnit.eventRate.toFixed(1)}% event rate ({topSafetyUnit.totalEvents}{' '}
                        incidents)
                      </p>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-3">
                    Adverse drug events and post-discharge dosage discrepancies account for the
                    majority of preventable harm. Expanding mandatory pharmacist medication
                    reconciliation directly targets this failure mode.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 4: Limitations & Governance */}
          {slideIndex === 3 && (
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#D97706]">
                  Governance, Privacy & Methodological Boundaries
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  Safe-Use Guardrails & Analytical Caveats for Decision-Makers
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <p className="text-xs font-semibold text-[#0D9488]">Privacy & De-Identification</p>
                  <p className="text-slate-700 leading-relaxed">
                    Dataset ({audit.sourceName}) is synthetic with zero PII/PHI. Small-cell
                    suppression (<span className="font-mono">k &ge; {policy.suppressionThreshold}</span>
                    ) masks {quality.suppressedCellCount} cohort cells. Prohibited for individual
                    clinical triage or payer underwriting.
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <p className="text-xs font-semibold text-[#4F46E5]">
                    Data Quality & Reporting Lag
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    Overall field completeness is{' '}
                    <strong className="font-mono">{quality.overallCompletenessPct.toFixed(1)}%</strong>.{' '}
                    {quality.reportingLagNote}
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <p className="text-xs font-semibold text-[#D97706]">Sampling & Coding Bias</p>
                  <p className="text-slate-700 leading-relaxed">
                    {flaggedDemo
                      ? `Age cohort ${flaggedDemo.group} deviates by ${flaggedDemo.deltaPct > 0 ? '+' : ''}${flaggedDemo.deltaPct.toFixed(1)} pp vs. regional inpatient census. `
                      : ''}
                    Pharmacy adherence reflects adjudicated fills and excludes cash-pay generics or
                    sample packs.
                  </p>
                </div>

                <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    Correlation vs. Causation
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    Observed reductions under Transitional Care Bundles reflect retrospective
                    association without SDOH adjustment. Validate via a 60-day controlled pilot
                    before permanent FTE commitment.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: Leadership Recommendations */}
          {slideIndex === 4 && (
            <div className="space-y-6 flex-1 flex flex-col justify-center">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#4F46E5]">
                  90-Day Executive Decision Roadmap
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0F172A]">
                  Recommended Clinical & Operational Actions
                </h2>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                {recommendations.map((rec, idx) => (
                  <div
                    key={rec.id}
                    className="p-5 bg-white grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                  >
                    <div className="md:col-span-2">
                      <span className="font-mono text-xs font-bold text-[#0F172A]">
                        Action 0{idx + 1}
                      </span>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          rec.priority === 'Immediate'
                            ? 'text-[#DC2626]'
                            : rec.priority === 'Near-Term'
                              ? 'text-[#D97706]'
                              : 'text-[#4F46E5]'
                        }`}
                      >
                        {rec.priority}
                      </p>
                    </div>
                    <div className="md:col-span-6 space-y-1">
                      <p className="text-sm font-semibold text-[#0F172A] leading-snug">
                        {rec.action}
                      </p>
                      <p className="text-xs text-slate-600">{rec.finding}</p>
                    </div>
                    <div className="md:col-span-4 md:text-right space-y-1">
                      <p className="text-xs font-semibold text-[#0F172A]">{rec.owner}</p>
                      <p className="text-xs font-mono tabular-nums text-[#0D9488] font-medium">
                        {rec.targetMetric}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Slide Progress Bar inside card footer */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <div className="flex items-center gap-1.5">
              {SLIDE_TITLES.map((title, idx) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Jump to ${title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === slideIndex ? 'w-8 bg-[#0D9488]' : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={slideIndex === 0}
                onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-slate-100 rounded-md hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              <button
                type="button"
                disabled={slideIndex === SLIDE_TITLES.length - 1}
                onClick={() =>
                  setSlideIndex((i) => Math.min(SLIDE_TITLES.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Speaker Notes Strip */}
      {showNotes && (
        <div className="px-6 py-3.5 bg-slate-900 border-t border-slate-800 shrink-0">
          <div className="max-w-5xl mx-auto flex items-start gap-3 text-xs text-slate-300">
            <span className="font-semibold text-[#0D9488] whitespace-nowrap shrink-0">
              Speaker Note:
            </span>
            <p className="leading-relaxed">{SPEAKER_NOTES[slideIndex]}</p>
          </div>
        </div>
      )}
    </div>
  );
};
