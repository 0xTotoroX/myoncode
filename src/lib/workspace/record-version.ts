/**
 * [INPUT]: PatientRecord snapshots from RPC responses and record reads.
 * [OUTPUT]: sameRecordVersion compares content without treating key order or empty labs as edits.
 * [POS]: In-session draft conflict detection; record identity and clinical values remain significant.
 * [PROTOCOL]: Keep the workspace map current when changing this boundary.
 */
import type { PatientRecord } from '@/types/patient'

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)]))
  }
  return value
}

function recordVersion(record: PatientRecord | null) {
  if (!record) return null
  return JSON.stringify(canonical({
    ...record,
    treatmentLines: [...record.treatmentLines].sort((a, b) => a.lineNumber - b.lineNumber),
    labResults: (record.labResults ?? []).map((lab) => canonical(lab)).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  }))
}

export function sameRecordVersion(first: PatientRecord | null, second: PatientRecord | null) {
  return recordVersion(first) === recordVersion(second)
}
