import type { MiningCompany } from '@/types'
import { mockCompanies } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let companies = [...mockCompanies]

export async function getCompanies(): Promise<MiningCompany[]> {
  await delay(500)
  return [...companies]
}

export async function getCompanyById(id: string): Promise<MiningCompany | null> {
  await delay(300)
  return companies.find(c => c.id === id) ?? null
}

export async function updateCompany(id: string, updates: Partial<MiningCompany>): Promise<MiningCompany> {
  await delay(600)
  const idx = companies.findIndex(c => c.id === id)
  if (idx === -1) throw new Error('Company not found')
  companies[idx] = { ...companies[idx], ...updates }
  return companies[idx]
}
