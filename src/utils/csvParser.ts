import Papa from 'papaparse';
import {
  GovernancePolicy,
  HealthcareRecord,
  IngestionAudit,
  RiskTier,
  SafetyEventSeverity,
} from '../types/healthcare';

const PII_COLUMN_PATTERNS = [
  /^patient[_\s-]?name$/i,
  /^full[_\s-]?name$/i,
  /^first[_\s-]?name$/i,
  /^last[_\s-]?name$/i,
  /^name$/i,
  /^ssn$/i,
  /social[_\s-]?security/i,
  /^mrn$/i,
  /medical[_\s-]?record/i,
  /^dob$/i,
  /date[_\s-]?of[_\s-]?birth/i,
  /birth[_\s-]?date/i,
  /^phone/i,
  /^mobile/i,
  /^email/i,
  /^address/i,
  /street[_\s-]?address/i,
  /^zip[_\s-]?code/i,
];

function isPiiColumn(columnName: string): boolean {
  const clean = columnName.trim();
  return PII_COLUMN_PATTERNS.some((pattern) => pattern.test(clean));
}

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function pickField(row: Record<string, string>, aliases: string[]): string | undefined {
  for (const alias of aliases) {
    if (row[alias] !== undefined && row[alias] !== '') {
      return row[alias].trim();
    }
  }
  return undefined;
}

function parseBool(val: string | undefined): boolean | null {
  if (val === undefined || val === '') return null;
  const lower = val.trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'completed', 'occurred'].includes(lower)) return true;
  if (['0', 'false', 'no', 'n', 'none', 'incomplete'].includes(lower)) return false;
  return null;
}

function parseNumber(val: string | undefined): number | null {
  if (val === undefined || val === '') return null;
  const cleaned = val.replace(/[%,$]/g, '').trim();
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseRiskTier(val: string | undefined): RiskTier {
  const lower = (val || '').toLowerCase();
  if (lower.includes('high') || lower === '3') return 'High';
  if (lower.includes('mod') || lower.includes('med') || lower === '2') return 'Moderate';
  return 'Low';
}

function parseSeverity(val: string | undefined, occurred: boolean): SafetyEventSeverity {
  if (!occurred) return 'None';
  const lower = (val || '').toLowerCase();
  if (lower.includes('sev') || lower.includes('high') || lower.includes('crit')) return 'Severe';
  if (lower.includes('mod') || lower.includes('med')) return 'Moderate';
  if (lower.includes('min') || lower.includes('low')) return 'Minor';
  return 'Moderate';
}

function normalizeMonth(val: string | undefined): string {
  if (!val) return '2026-06';
  const trimmed = val.trim();
  const ymMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})/);
  if (ymMatch) {
    return `${ymMatch[1]}-${ymMatch[2].padStart(2, '0')}`;
  }
  const dateObj = new Date(trimmed);
  if (!Number.isNaN(dateObj.getTime())) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }
  return '2026-06';
}

export interface CsvParseResult {
  records: HealthcareRecord[];
  audit: IngestionAudit;
  error?: string;
}

export function parseHealthcareCsvFile(file: File): Promise<CsvParseResult> {
  return new Promise((resolve) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rawFields = results.meta.fields || [];
        if (rawFields.length === 0 || results.data.length === 0) {
          resolve({
            records: [],
            audit: {
              sourceName: file.name,
              sourceType: 'csv-upload',
              ingestedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
              totalRowsParsed: 0,
              validRowsRetained: 0,
              droppedRows: 0,
              quarantinedPiiColumns: [],
              detectedColumns: [],
              schemaWarnings: ['The uploaded CSV appears empty or lacks header columns.'],
            },
            error: 'The uploaded CSV file contains no valid header rows or records.',
          });
          return;
        }

        const quarantinedPiiColumns: string[] = [];
        const safeColumns: string[] = [];

        for (const field of rawFields) {
          if (isPiiColumn(field)) {
            quarantinedPiiColumns.push(field);
          } else {
            safeColumns.push(field);
          }
        }

        const schemaWarnings: string[] = [];
        const normalizedRows = results.data.map((raw) => {
          const obj: Record<string, string> = {};
          for (const key of safeColumns) {
            obj[normalizeHeader(key)] = raw[key] ?? '';
          }
          return obj;
        });

        const normalizedHeaderSet = new Set(safeColumns.map(normalizeHeader));
        const hasDepartment = ['department', 'dept', 'unit', 'care_unit', 'service_line'].some(
          (k) => normalizedHeaderSet.has(k)
        );
        const hasAdherence = [
          'adherence_pct',
          'adherence',
          'pdc',
          'medication_adherence',
          'pharmacy_adherence',
        ].some((k) => normalizedHeaderSet.has(k));

        if (!hasDepartment) {
          schemaWarnings.push(
            'No explicit department column found; records defaulted to General Medicine.'
          );
        }
        if (!hasAdherence) {
          schemaWarnings.push(
            'No pharmacy adherence (PDC) column matched; adherence metrics may show missingness.'
          );
        }

        const records: HealthcareRecord[] = [];
        let droppedRows = 0;

        normalizedRows.forEach((row, index) => {
          const department =
            pickField(row, ['department', 'dept', 'unit', 'care_unit', 'service_line']) ||
            'General Medicine';
          const encounterMonth = normalizeMonth(
            pickField(row, ['encounter_month', 'month', 'discharge_date', 'admit_date', 'date'])
          );
          const ageGroup =
            pickField(row, ['age_group', 'age_bracket', 'age_band', 'age_cohort']) || '50–64';
          const diagnosisCategory =
            pickField(row, [
              'diagnosis_category',
              'diagnosis',
              'primary_diagnosis',
              'condition',
              'drg_group',
            ]) || 'General Medical';
          const riskTier = parseRiskTier(
            pickField(row, ['risk_tier', 'risk_level', 'risk', 'acuity_tier'])
          );
          const dischargeProtocol =
            pickField(row, [
              'discharge_protocol',
              'discharge_workflow',
              'protocol',
              'treatment_protocol',
              'care_pathway',
            ]) || 'Standard Discharge';

          const lengthOfStayDays = parseNumber(
            pickField(row, ['length_of_stay_days', 'los_days', 'los', 'length_of_stay'])
          );
          const readmitted30d =
            parseBool(
              pickField(row, [
                'readmitted_30d',
                'readmission_30d',
                'readmitted',
                'is_readmitted',
                'readmission',
              ])
            ) ?? false;

          const medicationClass =
            pickField(row, ['medication_class', 'med_class', 'drug_class', 'therapy_class']) ||
            'Cardiometabolic';
          const polypharmacyCount = parseNumber(
            pickField(row, ['polypharmacy_count', 'med_count', 'active_meds', 'rx_count'])
          );
          let adherencePct = parseNumber(
            pickField(row, [
              'adherence_pct',
              'adherence',
              'pdc',
              'medication_adherence',
              'pharmacy_adherence',
            ])
          );
          if (adherencePct !== null && adherencePct > 0 && adherencePct <= 1) {
            adherencePct = Math.round(adherencePct * 1000) / 10;
          }

          const fillDelayDays = parseNumber(
            pickField(row, ['fill_delay_days', 'rx_delay_days', 'fill_gap_days', 'first_fill_delay'])
          );
          const medReconciliationCompleted = parseBool(
            pickField(row, [
              'med_reconciliation_completed',
              'med_rec_completed',
              'med_rec',
              'reconciliation_done',
            ])
          );

          const rawEventType = pickField(row, [
            'event_type',
            'safety_event_type',
            'incident_type',
            'ade_type',
          ]);
          const parsedOccurred = parseBool(
            pickField(row, [
              'adverse_event_occurred',
              'adverse_event',
              'safety_incident',
              'ade_flag',
              'incident_occurred',
            ])
          );
          const adverseEventOccurred =
            parsedOccurred !== null
              ? parsedOccurred
              : Boolean(rawEventType && rawEventType.toLowerCase() !== 'none');

          const eventType = adverseEventOccurred
            ? rawEventType && rawEventType.toLowerCase() !== 'none'
              ? rawEventType
              : 'Adverse Drug Event'
            : 'None';
          const eventSeverity = parseSeverity(
            pickField(row, ['event_severity', 'severity', 'incident_severity']),
            adverseEventOccurred
          );

          if (!department && !diagnosisCategory) {
            droppedRows++;
            return;
          }

          records.push({
            // Always assign a fresh synthetic non-PII internal key
            episodeId: `UPL-${String(index + 1).padStart(5, '0')}`,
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
        });

        resolve({
          records,
          audit: {
            sourceName: file.name,
            sourceType: 'csv-upload',
            ingestedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            totalRowsParsed: results.data.length,
            validRowsRetained: records.length,
            droppedRows,
            quarantinedPiiColumns,
            detectedColumns: safeColumns,
            schemaWarnings,
          },
        });
      },
      error: (err) => {
        resolve({
          records: [],
          audit: {
            sourceName: file.name,
            sourceType: 'csv-upload',
            ingestedAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            totalRowsParsed: 0,
            validRowsRetained: 0,
            droppedRows: 0,
            quarantinedPiiColumns: [],
            detectedColumns: [],
            schemaWarnings: [err.message],
          },
          error: `Unable to parse CSV file: ${err.message}`,
        });
      },
    });
  });
}

export async function parseGovernancePackFile(
  file: File,
  fallbackPolicy: GovernancePolicy
): Promise<{ policy: GovernancePolicy; summaryNote: string }> {
  const text = await file.text();
  try {
    const parsed = JSON.parse(text);
    const threshold = Number(parsed.suppressionThreshold ?? parsed.k_threshold ?? parsed.minCellCount);
    const nextPolicy: GovernancePolicy = {
      packName: String(parsed.packName || parsed.name || file.name.replace(/\.[^.]+$/, '')),
      version: String(parsed.version || fallbackPolicy.version),
      effectiveDate: String(parsed.effectiveDate || fallbackPolicy.effectiveDate),
      suppressionThreshold: Number.isFinite(threshold) && threshold >= 3 && threshold <= 20
        ? Math.round(threshold)
        : fallbackPolicy.suppressionThreshold,
      dataClassification: String(parsed.dataClassification || fallbackPolicy.dataClassification),
      approvedUseCases: Array.isArray(parsed.approvedUseCases)
        ? parsed.approvedUseCases.map(String)
        : fallbackPolicy.approvedUseCases,
      prohibitedUseCases: Array.isArray(parsed.prohibitedUseCases)
        ? parsed.prohibitedUseCases.map(String)
        : fallbackPolicy.prohibitedUseCases,
      piiBlockedColumns: Array.isArray(parsed.piiBlockedColumns)
        ? parsed.piiBlockedColumns.map(String)
        : fallbackPolicy.piiBlockedColumns,
      reviewCadence: String(parsed.reviewCadence || fallbackPolicy.reviewCadence),
    };
    return {
      policy: nextPolicy,
      summaryNote: `Loaded Governance Pack "${nextPolicy.packName}" (k ≥ ${nextPolicy.suppressionThreshold}).`,
    };
  } catch {
    // Allow plain text / markdown governance rules file by extracting threshold if mentioned
    const match = text.match(/(?:k\s*[≥>=]+\s*|suppression\s*(?:threshold)?\s*[:=]?\s*|<\s*)(\d{1,2})/i);
    const extractedK = match ? Number(match[1]) : fallbackPolicy.suppressionThreshold;
    const safeK = extractedK >= 3 && extractedK <= 20 ? extractedK : fallbackPolicy.suppressionThreshold;
    return {
      policy: {
        ...fallbackPolicy,
        packName: file.name.replace(/\.[^.]+$/, ''),
        suppressionThreshold: safeK,
      },
      summaryNote: `Applied text Governance Pack "${file.name}" with small-cell suppression threshold k ≥ ${safeK}.`,
    };
  }
}
