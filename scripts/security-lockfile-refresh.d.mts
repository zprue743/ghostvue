interface AuditFinding {
  version: string
}

interface AuditAdvisory {
  id: number
  module_name: string
  github_advisory_id?: string
  severity: string
  title: string
  url?: string
  patched_versions: string
  findings?: AuditFinding[]
}

export interface Advisory {
  key: string
  id: string
  name: string
  severity: string
  title: string
  url?: string
  patched: string
  versions: Set<string>
}

export interface AuditComparison {
  fixed: Advisory[]
  reduced: (Advisory & { cleared: string[] })[]
  remaining: Advisory[]
  introduced: Advisory[]
}

export function collectAdvisories(report: {
  advisories?: Record<string, AuditAdvisory>
}): Map<string, Advisory>

export function parseAuditReport(text: string): {
  advisories: Record<string, AuditAdvisory>
}

export function compareAudits(
  before: Map<string, Advisory>,
  after: Map<string, Advisory>,
): AuditComparison

export function buildBody(comparison: AuditComparison): string
