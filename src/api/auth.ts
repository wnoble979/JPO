import type { AuthUser } from '@/types'

const MOCK_CREDENTIALS = [
  { email: 'admin@mineright.gh', password: 'admin123', role: 'MINERIGHT_ADMIN' as const, name: 'Admin User', id: 'auth-001', avatarInitials: 'AU' },
  { email: 'officer@minerals.gov.gh', password: 'officer123', role: 'MINERALS_COMMISSION' as const, name: 'Commission Officer', id: 'auth-002', avatarInitials: 'CO' },
  { email: 'epa@epa.gov.gh', password: 'epa123', role: 'EPA_OFFICER' as const, name: 'EPA Officer', id: 'auth-003', avatarInitials: 'EO' },
]

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))

export async function loginApi(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
  await delay(600)
  const cred = MOCK_CREDENTIALS.find(c => c.email === email && c.password === password)
  if (!cred) throw new Error('Invalid email or password')
  return {
    user: { id: cred.id, email: cred.email, name: cred.name, role: cred.role, avatarInitials: cred.avatarInitials },
    token: `mock-jwt-${cred.role}-${Date.now()}`,
  }
}

export async function verifyTotpApi(code: string): Promise<boolean> {
  await delay(400)
  return code === '123456'
}
