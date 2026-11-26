import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { GovernancePolicy, HealthcareRecord, IngestionAudit } from '../types/healthcare';
import { parseGovernancePackFile, parseHealthcareCsvFile } from '../utils/csvParser';

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAudit: IngestionAudit;
  currentPolicy: GovernancePolicy;
  onLoadedDataset: (records: HealthcareRecord[], audit: IngestionAudit) => void;
  onLoadedPolicy: (policy: GovernancePolicy) => void;
  onRestoreDefault: () => void;
  onDownloadSampleCsv: () => void;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({
  isOpen,
  onClose,
  currentAudit,
  currentPolicy,
  onLoadedDataset,
  onLoadedPolicy,
  onRestoreDefault,
  onDownloadSampleCsv,
}) => {
  const csvInputRef = useRef<HTMLInputElement>(null);
  const policyInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (!isOpen) return null;

  const processCsvFile = async (file: File) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const result = await parseHealthcareCsvFile(file);
    if (result.error || result.records.length === 0) {
      setErrorMessage(result.error || 'No valid rows could be parsed from the CSV.');
      return;
    }
    onLoadedDataset(result.records, result.audit);
    const piiNote =
      result.audit.quarantinedPiiColumns.length > 0
        ? ` Quarantined ${result.audit.quarantinedPiiColumns.length} PII column(s): ${result.audit.quarantinedPiiColumns.join(', ')}.`
        : ' Zero PII/PHI columns detected.';
    setStatusMessage(
      `Loaded ${result.records.length} de-identified episodes from "${file.name}".${piiNote}`
    );
  };

  const processPolicyFile = async (file: File) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const { policy, summaryNote } = await parseGovernancePackFile(file, currentPolicy);
    onLoadedPolicy(policy);
    setStatusMessage(summaryNote);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.csv')) {
      processCsvFile(file);
    } else if (
      file.name.toLowerCase().endsWith('.json') ||
      file.name.toLowerCase().endsWith('.txt') ||
      file.name.toLowerCase().endsWith('.md')
    ) {
      processPolicyFile(file);
    } else {
      setErrorMessage('Please upload a .csv healthcare dataset or a .json/.md/.txt governance pack.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-[2px] p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="upload-modal-title"
              className="font-display text-lg font-bold text-[#0F172A]"
            >
              Upload Synthetic Healthcare CSV or Governance Pack
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              100% client-side parsing via PapaParse — files never leave your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 text-slate-500 hover:text-[#0F172A] rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Privacy Assurance Notice */}
          <div className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong className="text-[#0F172A]">Automatic PII Guardrail:</strong> Direct
              identifiers (such as <code className="font-mono">patient_name</code>,{' '}
              <code className="font-mono">mrn</code>, <code className="font-mono">ssn</code>,{' '}
              <code className="font-mono">dob</code>, <code className="font-mono">email</code>) are
              automatically detected and stripped prior to aggregation. Only synthetic or
              de-identified datasets should be uploaded.
            </p>
          </div>

          {/* Drag and Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
              isDragging
                ? 'border-[#0D9488] bg-[#0D9488]/5'
                : 'border-slate-300 bg-slate-50/50 hover:border-slate-400'
            }`}
          >
            <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0F172A]">
              Drop a Synthetic Healthcare CSV or Governance Pack here
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports combined patient, pharmacy, and safety columns with flexible header matching.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processCsvFile(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Select Healthcare CSV</span>
              </button>

              <input
                ref={policyInputRef}
                type="file"
                accept=".json,.txt,.md"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processPolicyFile(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => policyInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
                <span>Load Governance Pack (.json / .md)</span>
              </button>
            </div>
          </div>

          {statusMessage && (
            <div className="flex items-start gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
              <p>{statusMessage}</p>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-900">
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
              <p>{errorMessage}</p>
            </div>
          )}

          {/* Expected Schema Guide */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#0F172A]">
                Recognized Cross-Domain CSV Schema
              </h3>
              <button
                type="button"
                onClick={onDownloadSampleCsv}
                className="text-xs font-semibold text-[#0D9488] hover:underline cursor-pointer"
              >
                Download Sample CSV Template
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <p className="font-semibold text-[#0F172A]">Patient Domain</p>
                <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                  encounter_month, department, age_group, diagnosis_category, risk_tier,
                  discharge_protocol, length_of_stay_days, readmitted_30d
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <p className="font-semibold text-[#0F172A]">Pharmacy Domain</p>
                <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                  medication_class, polypharmacy_count, adherence_pct, fill_delay_days,
                  med_reconciliation_completed
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <p className="font-semibold text-[#0F172A]">Safety Domain</p>
                <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                  adverse_event_occurred, event_type, event_severity
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Active dataset: <strong className="text-[#0F172A]">{currentAudit.sourceName}</strong> (
            {currentAudit.validRowsRetained} rows)
          </div>
          <div className="flex items-center gap-2.5">
            {currentAudit.sourceType === 'csv-upload' && (
              <button
                type="button"
                onClick={() => {
                  onRestoreDefault();
                  setStatusMessage('Restored built-in synthetic healthcare cohort (420 episodes).');
                  setErrorMessage(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore Built-In Cohort</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0D9488] rounded-md hover:bg-[#0F766E] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
