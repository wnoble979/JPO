import type { IntelligenceReport, ReportStatus } from '@/types'
import { mockReports } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let reports = [...mockReports]

export async function getReports(filters?: { status?: ReportStatus; region?: string }): Promise<IntelligenceReport[]> {
  await delay(500)
  let result = [...reports]
  if (filters?.status) result = result.filter(r => r.status === filters.status)
  if (filters?.region) result = result.filter(r => r.region === filters.region)
  return result.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
}

export async function getReportById(id: string): Promise<IntelligenceReport | null> {
  await delay(300)
  return reports.find(r => r.id === id) ?? null
}

export async function updateReport(id: string, updates: Partial<IntelligenceReport>): Promise<IntelligenceReport> {
  await delay(600)
  const idx = reports.findIndex(r => r.id === id)
  if (idx === -1) throw new Error('Report not found')
  reports[idx] = { ...reports[idx], ...updates }
  return reports[idx]
}
