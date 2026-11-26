import { useEffect, useMemo, useState } from 'react';
import { AnalyticalDashboard } from './components/AnalyticalDashboard';
import { CsvUploadModal } from './components/CsvUploadModal';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { FilterToolbar } from './components/FilterToolbar';
import { GovernancePanel } from './components/GovernancePanel';
import { PresenterMode } from './components/PresenterMode';
import { TopNav } from './components/TopNav';
import {
  BUILTIN_SYNTHETIC_RECORDS,
  DEFAULT_GOVERNANCE_POLICY,
  DEFAULT_INGESTION_AUDIT,
  recordsToCsvString,
} from './data/syntheticData';
import {
  FilterState,
  GovernancePolicy,
  HealthcareRecord,
  IngestionAudit,
} from './types/healthcare';
import {
  computeAggregatedExplorer,
  computeCohortBreakdown,
  computeDataQualityReport,
  computeKpiSummary,
  computePatientPharmacyComparison,
  computeSafetyByUnit,
  computeSafetyTrend,
  filterRecords,
  formatMonthShort,
  generateExecutiveRecommendations,
  getSortedMonths,
  getUniqueDepartments,
} from './utils/analytics';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  riskTier: 'All',
  dateRange: 'all',
};

export default function App() {
  const [records, setRecords] = useState<HealthcareRecord[]>(BUILTIN_SYNTHETIC_RECORDS);
  const [audit, setAudit] = useState<IngestionAudit>(DEFAULT_INGESTION_AUDIT);
  const [policy, setPolicy] = useState<GovernancePolicy>(DEFAULT_GOVERNANCE_POLICY);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeSection, setActiveSection] = useState<string>('executive-brief');
  const [isUploadOpen, setIsUploadOpen] = useState<boolean>(false);
  const [isPresenterOpen, setIsPresenterOpen] = useState<boolean>(false);

  const departments = useMemo(() => getUniqueDepartments(records), [records]);

  const filteredRecords = useMemo(
    () => filterRecords(records, filters),
    [records, filters]
  );

  const dateWindowLabel = useMemo(() => {
    const months = getSortedMonths(filteredRecords);
    if (months.length === 0) return 'No Period Selected';
    if (months.length === 1) return formatMonthShort(months[0]);
    return `${formatMonthShort(months[0])} – ${formatMonthShort(months[months.length - 1])}`;
  }, [filteredRecords]);

  const kpis = useMemo(() => computeKpiSummary(filteredRecords), [filteredRecords]);

  const patientPharmacyByDept = useMemo(
    () =>
      computePatientPharmacyComparison(
        filteredRecords,
        'department',
        policy.suppressionThreshold
      ),
    [filteredRecords, policy.suppressionThreshold]
  );

  const patientPharmacyByProtocol = useMemo(
    () =>
      computePatientPharmacyComparison(
        filteredRecords,
        'dischargeProtocol',
        policy.suppressionThreshold
      ),
    [filteredRecords, policy.suppressionThreshold]
  );

  const patientPharmacyByRisk = useMemo(
    () =>
      computePatientPharmacyComparison(
        filteredRecords,
        'riskTier',
        policy.suppressionThreshold
      ),
    [filteredRecords, policy.suppressionThreshold]
  );

  const safetyTrend = useMemo(() => computeSafetyTrend(filteredRecords), [filteredRecords]);
  const safetyByUnit = useMemo(() => computeSafetyByUnit(filteredRecords), [filteredRecords]);

  const cohortByAge = useMemo(
    () => computeCohortBreakdown(filteredRecords, 'ageGroup', policy.suppressionThreshold),
    [filteredRecords, policy.suppressionThreshold]
  );

  const cohortByDiagnosis = useMemo(
    () =>
      computeCohortBreakdown(filteredRecords, 'diagnosisCategory', policy.suppressionThreshold),
    [filteredRecords, policy.suppressionThreshold]
  );

  const cohortByProtocol = useMemo(
    () =>
      computeCohortBreakdown(filteredRecords, 'dischargeProtocol', policy.suppressionThreshold),
    [filteredRecords, policy.suppressionThreshold]
  );

  const explorerDeptRisk = useMemo(
    () => computeAggregatedExplorer(filteredRecords, 'dept_risk', policy.suppressionThreshold),
    [filteredRecords, policy.suppressionThreshold]
  );

  const explorerDiagProtocol = useMemo(
    () =>
      computeAggregatedExplorer(filteredRecords, 'diag_protocol', policy.suppressionThreshold),
    [filteredRecords, policy.suppressionThreshold]
  );

  const dataQuality = useMemo(
    () => computeDataQualityReport(filteredRecords, explorerDeptRisk),
    [filteredRecords, explorerDeptRisk]
  );

  const recommendations = useMemo(
    () =>
      generateExecutiveRecommendations(
        filteredRecords,
        kpis,
        patientPharmacyByDept,
        patientPharmacyByProtocol
      ),
    [filteredRecords, kpis, patientPharmacyByDept, patientPharmacyByProtocol]
  );

  // Scroll spy for sticky top navigation highlight
  useEffect(() => {
    const sectionIds = [
      'executive-brief',
      'cross-domain-evidence',
      'data-explorer',
      'governance-privacy',
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleNavigate = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadSampleCsv = () => {
    const csvContent = recordsToCsvString(BUILTIN_SYNTHETIC_RECORDS);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'synthetic_healthcare_records_2026.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleLoadedDataset = (
    nextRecords: HealthcareRecord[],
    nextAudit: IngestionAudit
  ) => {
    setRecords(nextRecords);
    setAudit(nextAudit);
    setFilters(INITIAL_FILTERS);
  };

  const handleRestoreDefault = () => {
    setRecords(BUILTIN_SYNTHETIC_RECORDS);
    setAudit(DEFAULT_INGESTION_AUDIT);
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenPresenter={() => setIsPresenterOpen(true)}
      />

      <FilterToolbar
        departments={departments}
        filters={filters}
        onChangeFilters={setFilters}
        onResetFilters={() => setFilters(INITIAL_FILTERS)}
        onOpenUploadModal={() => setIsUploadOpen(true)}
        onDownloadSampleCsv={handleDownloadSampleCsv}
        onExportPdf={handleExportPdf}
        onJumpToGovernance={() => handleNavigate('governance-privacy')}
        policy={policy}
        audit={audit}
        filteredCount={filteredRecords.length}
        totalCount={records.length}
        suppressedCellCount={dataQuality.suppressedCellCount}
      />

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6 py-8 sm:py-10 space-y-12">
        <ExecutiveSummary
          kpis={kpis}
          recommendations={recommendations}
          audit={audit}
          policy={policy}
          filters={filters}
          dateWindowLabel={dateWindowLabel}
        />

        <AnalyticalDashboard
          totalFiltered={filteredRecords.length}
          suppressionThreshold={policy.suppressionThreshold}
          patientPharmacyByDept={patientPharmacyByDept}
          patientPharmacyByProtocol={patientPharmacyByProtocol}
          patientPharmacyByRisk={patientPharmacyByRisk}
          safetyTrend={safetyTrend}
          safetyByUnit={safetyByUnit}
          cohortByAge={cohortByAge}
          cohortByDiagnosis={cohortByDiagnosis}
          cohortByProtocol={cohortByProtocol}
          explorerDeptRisk={explorerDeptRisk}
          explorerDiagProtocol={explorerDiagProtocol}
          activeDepartmentFilter={filters.department}
          onSelectDepartmentCrossFilter={(dept) =>
            setFilters((prev) => ({ ...prev, department: dept }))
          }
          onResetFilters={() => setFilters(INITIAL_FILTERS)}
        />

        <GovernancePanel
          policy={policy}
          onUpdateSuppressionThreshold={(nextK) =>
            setPolicy((prev) => ({ ...prev, suppressionThreshold: nextK }))
          }
          audit={audit}
          quality={dataQuality}
        />
      </main>

      {/* Quiet Executive Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <p>
            Healthcare Analytics Decision Brief · De-Identified Synthetic Clinical Briefing ·
            Zero PII / Zero PHI
          </p>
          <p className="font-mono tabular-nums">
            {policy.packName} v{policy.version} · Small-Cell Suppression k &ge;{' '}
            {policy.suppressionThreshold}
          </p>
        </div>
      </footer>

      <CsvUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        currentAudit={audit}
        currentPolicy={policy}
        onLoadedDataset={handleLoadedDataset}
        onLoadedPolicy={setPolicy}
        onRestoreDefault={handleRestoreDefault}
        onDownloadSampleCsv={handleDownloadSampleCsv}
      />

      <PresenterMode
        isOpen={isPresenterOpen}
        onClose={() => setIsPresenterOpen(false)}
        kpis={kpis}
        recommendations={recommendations}
        deptComparison={patientPharmacyByDept}
        protocolComparison={patientPharmacyByProtocol}
        safetyTrend={safetyTrend}
        safetyByUnit={safetyByUnit}
        quality={dataQuality}
        policy={policy}
        audit={audit}
        filters={filters}
        dateWindowLabel={dateWindowLabel}
      />
    </div>
  );
}
