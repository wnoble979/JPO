import type { ComplianceSubmission, GeoFenceAlert, EPACertificate, SiteVisit } from '@/types'
import { mockComplianceSubmissions, mockGeoFenceAlerts, mockEPACertificates, mockSiteVisits } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))

export async function getComplianceSubmissions(): Promise<ComplianceSubmission[]> {
  await delay(500)
  return [...mockComplianceSubmissions]
}

export async function updateComplianceStatus(id: string, status: ComplianceSubmission['status']): Promise<void> {
  await delay(500)
}

export async function getGeoFenceAlerts(): Promise<GeoFenceAlert[]> {
  await delay(500)
  return [...mockGeoFenceAlerts]
}

export async function getEPACertificates(): Promise<EPACertificate[]> {
  await delay(500)
  return [...mockEPACertificates]
}

export async function getSiteVisits(): Promise<SiteVisit[]> {
  await delay(400)
  return [...mockSiteVisits]
}
