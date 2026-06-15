import type { RevenueTransaction } from '@/types'
import { mockRevenue } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let transactions = [...mockRevenue]

export async function getTransactions(filters?: { status?: string; dateFrom?: string; dateTo?: string }): Promise<RevenueTransaction[]> {
  await delay(500)
  let result = [...transactions]
  if (filters?.status) result = result.filter(t => t.transferStatus === filters.status)
  if (filters?.dateFrom) result = result.filter(t => t.timestamp >= filters.dateFrom!)
  if (filters?.dateTo) result = result.filter(t => t.timestamp <= filters.dateTo!)
  return result.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
}

export async function retryTransfer(id: string): Promise<RevenueTransaction> {
  await delay(800)
  const idx = transactions.findIndex(t => t.id === id)
  if (idx === -1) throw new Error('Transaction not found')
  transactions[idx] = { ...transactions[idx], transferStatus: 'PENDING' }
  return transactions[idx]
}
