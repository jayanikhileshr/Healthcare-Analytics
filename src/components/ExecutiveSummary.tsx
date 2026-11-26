import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import {
  ExecutiveRecommendation,
  FilterState,
  GovernancePolicy,
  IngestionAudit,
  KpiSummary,
} from '../types/healthcare';

interface ExecutiveSummaryProps {
  kpis: KpiSummary;
  recommendations: ExecutiveRecommendation[];
  audit: IngestionAudit;
  policy: GovernancePolicy;
  filters: FilterState;
  dateWindowLabel: string;
}

function formatSignedDelta(val: number, unit = 'pp'): string {
  if (val === 0) return `0.0 ${unit}`;
  return `${val > 0 ? '+' : ''}${val.toFixed(1)} ${unit}`;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  kpis,
  recommendations,
  audit,
  policy,
  filters,
  dateWindowLabel,
}) => {
  const readmitAboveTarget = kpis.readmissionRate > kpis.readmissionBenchmark;
  const adherenceBelowTarget = kpis.adherenceAvg < kpis.adherenceBenchmark;
  const safetyAboveTarget = kpis.adverseEventRate > kpis.adverseEventBenchmark;

  return (
    <section id="executive-brief" className="scroll-mt-20 space-y-8">
      {/* Formal Print-Only Executive Document Masthead */}
      <div className="print-only border-b-2 border-[#0F172A] pb-4 mb-6">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] tracking-wide">
              Executive Clinical Analytics Briefing
            </p>
            <h1 className="text-2xl font-bold text-[#0F172A] mt-1">
              Healthcare Analytics Decision Brief
            </h1>
          </div>
          <div className="text-right text-xs text-slate-600 font-mono tabular-nums">
            <p>De-Identified Synthetic Cohort · Zero PII/PHI</p>
            <p>
              Governance: {policy.packName} v{policy.version} (k &ge; {policy.suppressionThreshold})
            </p>
          </div>
        </div>
      </div>

      {/* Operational Question & Cohort Metadata Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-slate-500">
          <span className="font-semibold text-[#0D9488]">01. Executive Summary</span>
          <span aria-hidden="true">·</span>
          <span>Source: {audit.sourceName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            N = {kpis.totalEpisodes.toLocaleString()} episodes
          </span>
          <span aria-hidden="true">·</span>
          <span>{dateWindowLabel}</span>
          {filters.department !== 'All' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#0F172A]">Dept: {filters.department}</span>
            </>
          )}
          {filters.riskTier !== 'All' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#0F172A]">Risk: {filters.riskTier}</span>
            </>
          )}
        </div>

        <div className="max-w-4xl space-y-2.5">
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-tight text-[#0F172A] leading-[1.2]">
            How do medication adherence patterns and discharge workflows impact 30-day
            readmissions and adverse safety events across departments?
          </h1>
          <p className="text-[15px] text-slate-600 leading-relaxed max-w-3xl">
            This cross-domain briefing synthesizes de-identified patient outcomes, pharmacy
            dispensing records, and clinical safety reports to guide transitional care investments
            under strict privacy governance guardrails.
          </p>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 print-avoid-break">
        {/* KPI 1: 30-Day Readmission Rate */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 print-flat">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-600">30-Day Readmission Rate</p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-3xl font-semibold tracking-tight text-[#0F172A]">
                {kpis.readmissionRate.toFixed(1)}%
              </span>
              <span
                className={`text-xs font-semibold ${
                  readmitAboveTarget ? 'text-[#DC2626]' : 'text-[#16A34A]'
                }`}
              >
                {readmitAboveTarget ? 'Above target' : 'On target'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-mono tabular-nums">
              Benchmark &le; {kpis.readmissionBenchmark.toFixed(1)}%
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
                kpis.readmissionDelta < 0
                  ? 'text-[#16A34A]'
                  : kpis.readmissionDelta > 0
                    ? 'text-[#DC2626]'
                    : 'text-slate-500'
              }`}
              title="Change between second half and first half of selected period"
            >
              {kpis.readmissionDelta < 0 ? (
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : kpis.readmissionDelta > 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {formatSignedDelta(kpis.readmissionDelta)}
            </span>
          </div>
        </article>

        {/* KPI 2: Pharmacy Fill Adherence */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 print-flat">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-600">
              Pharmacy Fill Adherence (PDC)
            </p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-3xl font-semibold tracking-tight text-[#0F172A]">
                {kpis.adherenceAvg.toFixed(1)}%
              </span>
              <span
                className={`text-xs font-semibold ${
                  adherenceBelowTarget ? 'text-[#D97706]' : 'text-[#16A34A]'
                }`}
              >
                {adherenceBelowTarget ? 'Below threshold' : 'Meets goal'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-mono tabular-nums">
              Target &ge; {kpis.adherenceBenchmark.toFixed(1)}%
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
                kpis.adherenceDelta > 0
                  ? 'text-[#16A34A]'
                  : kpis.adherenceDelta < 0
                    ? 'text-[#DC2626]'
                    : 'text-slate-500'
              }`}
              title="Change between second half and first half of selected period"
            >
              {kpis.adherenceDelta > 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : kpis.adherenceDelta < 0 ? (
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {formatSignedDelta(kpis.adherenceDelta)}
            </span>
          </div>
        </article>

        {/* KPI 3: Adverse Safety Event Rate */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 print-flat">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-600">Adverse Safety Event Rate</p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-3xl font-semibold tracking-tight text-[#0F172A]">
                {kpis.adverseEventRate.toFixed(1)}%
              </span>
              <span
                className={`text-xs font-semibold ${
                  safetyAboveTarget ? 'text-[#DC2626]' : 'text-[#16A34A]'
                }`}
              >
                {safetyAboveTarget ? 'Elevated' : 'Within ceiling'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-mono tabular-nums">
              Safety ceiling &le; {kpis.adverseEventBenchmark.toFixed(1)}%
            </span>
            <span
              className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
                kpis.adverseEventDelta < 0
                  ? 'text-[#16A34A]'
                  : kpis.adverseEventDelta > 0
                    ? 'text-[#DC2626]'
                    : 'text-slate-500'
              }`}
              title="Change between second half and first half of selected period"
            >
              {kpis.adverseEventDelta < 0 ? (
                <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : kpis.adverseEventDelta > 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {formatSignedDelta(kpis.adverseEventDelta)}
            </span>
          </div>
        </article>

        {/* KPI 4: High-Risk Cohort Volume */}
        <article className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 print-flat">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-600">High-Risk Cohort Volume</p>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono tabular-nums text-3xl font-semibold tracking-tight text-[#0F172A]">
                {kpis.highRiskCount.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-slate-600 font-mono tabular-nums">
                ({kpis.highRiskSharePct.toFixed(1)}% share)
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Share of all readmissions</span>
            <span className="font-mono tabular-nums font-semibold text-[#4F46E5]">
              {kpis.highRiskReadmissionSharePct.toFixed(1)}%
            </span>
          </div>
        </article>
      </div>

      {/* Key Takeaways & Recommended Actions */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden print-avoid-break print-flat">
        <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Key Takeaways & Recommended Leadership Actions
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Dynamically synthesized from the active filtered cohort — linking observed cross-domain
              evidence directly to accountable operational interventions.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            3 Prioritized Decisions
          </span>
        </div>

        {recommendations.length === 0 ? (
          <div className="p-6 text-sm text-slate-600">
            No episodes match the current filter combination. Reset filters to generate executive
            recommendations.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recommendations.map((rec, index) => (
              <div
                key={rec.id}
                className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                <div className="lg:col-span-5 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0F172A]">
                      0{index + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        rec.priority === 'Immediate'
                          ? 'text-[#DC2626]'
                          : rec.priority === 'Near-Term'
                            ? 'text-[#D97706]'
                            : 'text-[#4F46E5]'
                      }`}
                    >
                      {rec.priority} Priority
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{rec.finding}</p>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A]">Recommended Action</p>
                  <p className="text-sm text-slate-800 leading-relaxed font-medium">
                    {rec.action}
                  </p>
                </div>

                <div className="lg:col-span-3 space-y-2 lg:text-right">
                  <div>
                    <p className="text-xs text-slate-500">Executive Owner</p>
                    <p className="text-xs font-semibold text-[#0F172A] mt-0.5">{rec.owner}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Success Target</p>
                    <p className="text-xs font-mono tabular-nums font-medium text-[#0D9488] mt-0.5">
                      {rec.targetMetric}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
