import type { LicenseApplication, ApplicationStatus } from '@/types'
import { mockApplications } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let applications = [...mockApplications]

export async function getApplications(filters?: {
  status?: ApplicationStatus
  region?: string
  search?: string
}): Promise<LicenseApplication[]> {
  await delay(500)
  let result = [...applications]
  if (filters?.status) result = result.filter(a => a.status === filters.status)
  if (filters?.region) result = result.filter(a => a.region === filters.region)
  if (filters?.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(a => a.applicantName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q))
  }
  return result
}

export async function getApplicationById(id: string): Promise<LicenseApplication | null> {
  await delay(300)
  return applications.find(a => a.id === id) ?? null
}

export async function updateApplicationStatus(id: string, status: ApplicationStatus, note: string, actor: string): Promise<LicenseApplication> {
  await delay(600)
  const idx = applications.findIndex(a => a.id === id)
  if (idx === -1) throw new Error('Application not found')
  applications[idx] = {
    ...applications[idx],
    status,
    statusHistory: [...applications[idx].statusHistory, { status, timestamp: new Date().toISOString(), actor, note }],
  }
  return applications[idx]
}

export async function addInternalNote(id: string, note: string, author: string): Promise<LicenseApplication> {
  await delay(400)
  const idx = applications.findIndex(a => a.id === id)
  if (idx === -1) throw new Error('Application not found')
  applications[idx] = {
    ...applications[idx],
    internalNotes: [...applications[idx].internalNotes, { note, author, createdAt: new Date().toISOString() }],
  }
  return applications[idx]
}
