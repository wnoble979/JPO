import type { NotificationRecord } from '@/types'
import { mockNotifications } from '@/mock/db'

const delay = (ms: number) => new Promise(r => setTimeout(r, ms))
let notifications = [...mockNotifications]

export async function getNotifications(): Promise<NotificationRecord[]> {
  await delay(400)
  return [...notifications].sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
}

export async function sendNotification(payload: Omit<NotificationRecord, 'id' | 'sentAt' | 'recipientsCount' | 'deliveredCount'>): Promise<NotificationRecord> {
  await delay(800)
  const newNotif: NotificationRecord = {
    ...payload,
    id: `notif-${Date.now()}`,
    sentAt: new Date().toISOString(),
    recipientsCount: Math.floor(Math.random() * 1000) + 50,
    deliveredCount: 0,
  }
  newNotif.deliveredCount = Math.floor(newNotif.recipientsCount * (0.85 + Math.random() * 0.15))
  notifications = [newNotif, ...notifications]
  return newNotif
}
