import type { PlatformUser } from '@/types'
import { mockUsers } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let users = [...mockUsers]

export async function getUsers(filters?: { search?: string; role?: string; status?: string }): Promise<PlatformUser[]> {
  await delay(500)
  let result = [...users]
  if (filters?.search) {
    const q = filters.search.toLowerCase()
    result = result.filter(u => u.fullName.toLowerCase().includes(q) || u.phoneNumber.includes(q))
  }
  if (filters?.role) result = result.filter(u => u.role === filters.role)
  if (filters?.status) result = result.filter(u => u.accountStatus === filters.status)
  return result
}

export async function updateUser(id: string, updates: Partial<PlatformUser>): Promise<PlatformUser> {
  await delay(600)
  const idx = users.findIndex(u => u.id === id)
  if (idx === -1) throw new Error('User not found')
  users[idx] = { ...users[idx], ...updates }
  return users[idx]
}
