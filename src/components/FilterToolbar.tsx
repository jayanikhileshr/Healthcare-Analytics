import React from 'react';
import {
  Download,
  Printer,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  FilterState,
  GovernancePolicy,
  IngestionAudit,
  RiskTier,
} from '../types/healthcare';

interface FilterToolbarProps {
  departments: string[];
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onOpenUploadModal: () => void;
  onDownloadSampleCsv: () => void;
  onExportPdf: () => void;
  onJumpToGovernance: () => void;
  policy: GovernancePolicy;
  audit: IngestionAudit;
  filteredCount: number;
  totalCount: number;
  suppressedCellCount: number;
}

const RISK_OPTIONS: Array<'All' | RiskTier> = ['All', 'High', 'Moderate', 'Low'];

const DATE_RANGE_OPTIONS: Array<{ value: FilterState['dateRange']; label: string }> = [
  { value: 'all', label: 'Full 12-Month Period' },
  { value: 'last_6m', label: 'Last 6 Months' },
  { value: 'last_3m', label: 'Last 3 Months' },
  { value: 'h1', label: 'First Half (H1)' },
  { value: 'h2', label: 'Second Half (H2)' },
];

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  departments,
  filters,
  onChangeFilters,
  onResetFilters,
  onOpenUploadModal,
  onDownloadSampleCsv,
  onExportPdf,
  onJumpToGovernance,
  policy,
  audit,
  filteredCount,
  totalCount,
  suppressedCellCount,
}) => {
  const hasActiveFilter =
    filters.department !== 'All' ||
    filters.riskTier !== 'All' ||
    filters.dateRange !== 'all';

  return (
    <section
      aria-label="Privacy disclosure and analytical filters"
      className="no-print bg-[#F8FAFC] border-b border-slate-200"
    >
      <div className="max-w-[1280px] mx-auto px-6 py-4 space-y-4">
        {/* Prominent Privacy & Safe-Use Governance Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 py-3 bg-white border border-slate-200 rounded-lg">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <ShieldCheck
              className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-slate-700 leading-snug">
              <span className="font-semibold text-[#0F172A]">
                Privacy & Governance Active
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span>{policy.dataClassification}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-slate-600">
                Suppression k &ge; {policy.suppressionThreshold}
                {suppressedCellCount > 0 ? ` (${suppressedCellCount} cells masked)` : ''}
              </span>
              {audit.quarantinedPiiColumns.length > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-amber-700">
                    {audit.quarantinedPiiColumns.length} PII column(s) quarantined on upload
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onJumpToGovernance}
            className="self-start lg:self-auto text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View Safe-Use Boundaries
          </button>
        </div>

        {/* Interactive Cross-Filter Bar + CSV / PDF Actions */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Department Select */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-department"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Department
              </label>
              <select
                id="filter-department"
                value={filters.department}
                onChange={(e) =>
                  onChangeFilters({ ...filters, department: e.target.value })
                }
                className="h-9 px-3 text-xs sm:text-[13px] font-medium text-[#0F172A] bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488] cursor-pointer"
              >
                <option value="All">All Departments ({departments.length})</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range Select */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="filter-daterange"
                className="text-xs font-medium text-slate-600 whitespace-nowrap"
              >
                Period
              </label>
              <select
                id="filter-daterange"
                value={filters.dateRange}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    dateRange: e.target.value as FilterState['dateRange'],
                  })
                }
                className="h-9 px-3 text-xs sm:text-[13px] font-medium text-[#0F172A] bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0D9488]/30 focus:border-[#0D9488] cursor-pointer"
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Risk Tier Segmented Control */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                Risk Tier
              </span>
              <div
                role="group"
                aria-label="Filter by risk tier"
                className="inline-flex items-center p-0.5 bg-slate-200/75 rounded-md"
              >
                {RISK_OPTIONS.map((tier) => {
                  const active = filters.riskTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onChangeFilters({ ...filters, riskTier: tier })}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      {tier === 'All' ? 'All Risks' : tier}
                    </button>
                  );
                })}
              </div>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset ({filteredCount}/{totalCount})</span>
              </button>
            )}
          </div>

          {/* Right Action Controls: CSV Upload, Sample Download, Export PDF */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
              <span>Upload CSV / Pack</span>
            </button>

            <button
              type="button"
              onClick={onDownloadSampleCsv}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Sample CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Executive PDF</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
