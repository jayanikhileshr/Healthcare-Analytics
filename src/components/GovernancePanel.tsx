import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  DataQualityReport,
  GovernancePolicy,
  IngestionAudit,
} from '../types/healthcare';

interface GovernancePanelProps {
  policy: GovernancePolicy;
  onUpdateSuppressionThreshold: (nextK: number) => void;
  audit: IngestionAudit;
  quality: DataQualityReport;
}

export const GovernancePanel: React.FC<GovernancePanelProps> = ({
  policy,
  onUpdateSuppressionThreshold,
  audit,
  quality,
}) => {
  const [showManifest, setShowManifest] = useState(false);

  const handleDownloadGovernancePack = () => {
    const blob = new Blob([JSON.stringify(policy, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `governance_pack_v${policy.version}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="governance-privacy"
      className="scroll-mt-20 space-y-6 print-page-break"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#0D9488]">
            03. Governance, Privacy, Bias & Limitations
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
            Safe-Use Boundaries & Methodological Disclosures
          </h2>
        </div>

        <div className="no-print flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadGovernancePack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Governance Pack</span>
          </button>
        </div>
      </div>

      {/* 2x2 Governance Pillars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pillar 1: Privacy & Safe-Use Boundaries */}
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 print-avoid-break print-flat">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#0D9488]">Pillar 1 · Privacy Controls</p>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Privacy & Safe-Use Boundaries
              </h3>
            </div>
            <ShieldCheck className="w-5 h-5 text-[#0D9488] shrink-0" aria-hidden="true" />
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
            All metrics are generated exclusively in-browser from{' '}
            <strong className="text-[#0F172A]">{policy.dataClassification}</strong>. No individual
            patient records, names, MRNs, or dates of birth are displayed or transmitted.
          </p>

          {/* Interactive Small-Cell Suppression Control */}
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[#0F172A]">
                HIPAA Small-Cell Suppression Threshold
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Active: mask cohorts &lt; {policy.suppressionThreshold} ({quality.suppressedCellCount}{' '}
                of {quality.totalExplorerCells} explorer cells masked)
              </p>
            </div>
            <div
              role="group"
              aria-label="Suppression threshold selector"
              className="no-print inline-flex items-center p-0.5 bg-slate-200/80 rounded-md self-start sm:self-auto shrink-0"
            >
              {[5, 10, 15].map((kVal) => (
                <button
                  key={kVal}
                  type="button"
                  onClick={() => onUpdateSuppressionThreshold(kVal)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors cursor-pointer ${
                    policy.suppressionThreshold === kVal
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  k&ge;{kVal}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="space-y-1.5">
              <p className="font-semibold text-[#0F172A]">Approved Executive Uses</p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-4 leading-relaxed">
                {policy.approvedUseCases.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <p className="font-semibold text-[#DC2626]">Prohibited Uses</p>
              <ul className="space-y-1.5 text-slate-600 list-disc pl-4 leading-relaxed">
                {policy.prohibitedUseCases.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </article>

        {/* Pillar 2: Data Quality & Completeness */}
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 print-avoid-break print-flat">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#4F46E5]">Pillar 2 · Schema Audit</p>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Data Quality & Completeness
              </h3>
            </div>
            <span className="font-mono tabular-nums text-lg font-semibold text-[#0F172A]">
              {quality.overallCompletenessPct.toFixed(1)}%
            </span>
          </div>

          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>File: {audit.sourceName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {audit.validRowsRetained} valid / {audit.totalRowsParsed} parsed
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              PII columns quarantined: {audit.quarantinedPiiColumns.length}
            </span>
          </div>

          {/* Field Completeness Table */}
          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3 font-semibold">Clinical / Pharmacy Field</th>
                  <th className="py-2 px-3 font-semibold text-right">Missing</th>
                  <th className="py-2 px-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quality.fieldMetrics.map((fm) => (
                  <tr key={fm.field}>
                    <td className="py-2 px-3 text-slate-800 font-medium">{fm.label}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {fm.missingCount} ({fm.missingPct.toFixed(1)}%)
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">
                      <span
                        className={
                          fm.status === 'Good'
                            ? 'text-[#16A34A]'
                            : fm.status === 'Watch'
                              ? 'text-[#D97706]'
                              : 'text-[#DC2626]'
                        }
                      >
                        {fm.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-md text-xs text-slate-700 leading-relaxed">
            <strong className="text-[#0F172A]">Reporting Lag Notice:</strong>{' '}
            {quality.reportingLagNote}
          </div>

          {audit.schemaWarnings.length > 0 && (
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-md text-xs text-amber-900 space-y-1">
              <p className="font-semibold">Schema Mapping Notes:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {audit.schemaWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </article>

        {/* Pillar 3: Algorithmic & Sampling Bias */}
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 print-avoid-break print-flat">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#D97706]">Pillar 3 · Equity & Bias</p>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Algorithmic & Sampling Bias Assessment
              </h3>
            </div>
            <ShieldAlert className="w-5 h-5 text-[#D97706] shrink-0" aria-hidden="true" />
          </div>

          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
            Comparing observed cohort demographics against a baseline regional inpatient census
            surfaces representation gaps that can distort risk stratification or readmission rates.
          </p>

          <div className="border border-slate-200 rounded-md overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-3 font-semibold">Age Cohort</th>
                  <th className="py-2 px-3 font-semibold text-right">Observed %</th>
                  <th className="py-2 px-3 font-semibold text-right">Census Ref %</th>
                  <th className="py-2 px-3 font-semibold text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {quality.demographicRepresentation.map((demo) => (
                  <tr key={demo.group}>
                    <td className="py-2 px-3 font-sans font-medium text-slate-800">
                      {demo.group}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-700">
                      {demo.actualPct.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-right text-slate-500">
                      {demo.expectedCensusPct.toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">
                      <span className={demo.flagged ? 'text-[#D97706]' : 'text-slate-600'}>
                        {demo.deltaPct > 0 ? '+' : ''}
                        {demo.deltaPct.toFixed(1)} pp{demo.flagged ? ' (Skew)' : ''}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-[#0F172A]">Pharmacy Capture Bias:</strong> PDC metrics reflect
              adjudicated pharmacy fills and may undercount cash-pay generic prescriptions or
              hospital-supplied sample packs.
            </li>
            <li>
              <strong className="text-[#0F172A]">Clinical Coding Intensity:</strong> Higher adverse
              event counts in Oncology and Cardiology partially reflect rigorous active surveillance
              rather than solely inferior safety performance.
            </li>
          </ul>
        </article>

        {/* Pillar 4: Interpretation Limitations */}
        <article className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 print-avoid-break print-flat">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              Pillar 4 · Decision Scope
            </p>
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Interpretation Limitations & Guardrails
            </h3>
          </div>

          <div className="space-y-3.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed">
            <div>
              <p className="font-semibold text-[#0F172A]">
                1. Observational Correlation vs. Causation
              </p>
              <p className="mt-0.5">
                Lower readmissions observed in Pharmacist Med-Rec and Transitional Care Bundles
                represent retrospective association, not randomized causal proof. Selection bias
                (clinicians enrolling cooperative patients) may inflate observed effect sizes.
              </p>
            </div>

            <div>
              <p className="font-semibold text-[#0F172A]">
                2. Unmeasured Social Determinants of Health (SDOH)
              </p>
              <p className="mt-0.5">
                Transportation access, out-of-pocket copay burden, caregiver availability, and
                housing stability are absent from this dataset yet heavily mediate both first-fill
                delays and 30-day hospital returns.
              </p>
            </div>

            <div>
              <p className="font-semibold text-[#0F172A]">
                3. Recommended Governance Gate Before System Rollout
              </p>
              <p className="mt-0.5">
                Leadership should commission a 60-day prospective pilot in the highest-burden
                department using real, IRB/Privacy-approved operational data with matched control
                units prior to allocating permanent FTE budgets.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{policy.reviewCadence}</span>
            <span className="font-mono tabular-nums">Effective {policy.effectiveDate}</span>
          </div>
        </article>
      </div>

      {/* Expandable Governance Pack Rules Reference */}
      <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowManifest((prev) => !prev)}
          aria-expanded={showManifest}
          className="w-full px-6 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className="font-semibold text-[#0F172A]">
              Active Governance Pack Policy Reference
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600">
              {policy.packName} v{policy.version}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-500">
              {policy.piiBlockedColumns.length} blocked PII field patterns
            </span>
          </div>
          {showManifest ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showManifest && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50/60 space-y-3">
            <p className="text-xs text-slate-600">
              Quarantined PII/PHI column patterns automatically stripped during client-side CSV
              ingestion:
            </p>
            <p className="font-mono text-xs text-slate-700 leading-relaxed">
              {policy.piiBlockedColumns.join(' · ')}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
