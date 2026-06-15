import React, { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Bell, Send, Eye } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import FormField from '@/components/forms/FormField'
import StatusBadge from '@/components/ui/StatusBadge'
import DataTable from '@/components/DataTable'
import Modal from '@/components/ui/Modal'
import { getNotifications, sendNotification } from '@/api/notifications'
import type { NotificationRecord, NotificationChannel, AudienceSegment } from '@/types'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Zod Schema ───────────────────────────────────────────────────────────────

const schema = z.object({
  title: z.string().min(1, 'Title required').max(100, 'Max 100 characters'),
  messageEn: z.string().min(1, 'English message required').max(200, 'Max 200 characters'),
  messageTw: z.string().max(200, 'Max 200 characters').optional(),
  messageDag: z.string().max(200, 'Max 200 characters').optional(),
  audience: z.enum(['ALL_USERS', 'BY_REGION', 'BY_ROLE', 'BY_LICENSE_STATUS', 'SPECIFIC_USER']),
  regionFilter: z.string().optional(),
  roleFilter: z.string().optional(),
  specificUserPhone: z.string().optional(),
  channels: z.array(z.enum(['PUSH', 'SMS'])).min(1, 'Select at least one channel'),
  scheduleType: z.enum(['NOW', 'SCHEDULED']),
  scheduledFor: z.string().optional(),
})

type FormData = z.infer<typeof schema>

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(ts: string): string {
  return new Date(ts).toLocaleDateString('en-GH', {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

function showToast(msg: string, variant: 'success' | 'error' = 'success') {
  const el = document.createElement('div')
  el.textContent = msg
  el.style.cssText = `
    position:fixed;bottom:24px;right:24px;z-index:9999;
    padding:12px 20px;border-radius:8px;font-size:14px;font-weight:600;
    background:${variant === 'success' ? '#2d5a2d' : '#dc2626'};color:#fff;
    box-shadow:0 4px 12px rgba(0,0,0,0.25);
  `
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 3000)
}

const GHANA_REGIONS = [
  'Greater Accra', 'Ashanti', 'Western', 'Eastern', 'Central',
  'Volta', 'Northern', 'Upper East', 'Upper West', 'Bono',
  'Bono East', 'Ahafo', 'Savannah', 'North East', 'Oti', 'Western North',
]

const AUDIENCE_LABELS: Record<AudienceSegment, string> = {
  ALL_USERS: 'All Users',
  BY_REGION: 'By Region',
  BY_ROLE: 'By Role',
  BY_LICENSE_STATUS: 'By License Status',
  SPECIFIC_USER: 'Specific User',
}

// ─── Live Preview Card ─────────────────────────────────────────────────────────

interface PreviewCardProps {
  title: string
  message: string
}

function PreviewCard({ title, message }: PreviewCardProps) {
  return (
    <div className="bg-earth-800 rounded-xl p-4 space-y-2 shadow-lg">
      <p className="text-earth-400 text-[10px] font-medium uppercase tracking-widest">MineRight GH</p>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-gold-500 flex items-center justify-center flex-shrink-0">
          <Bell size={14} className="text-forest-900" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-white font-semibold text-sm leading-snug truncate">
            {title || 'Notification Title'}
          </p>
          <p className="text-earth-400 text-xs mt-0.5 leading-relaxed line-clamp-3">
            {message || 'Your notification message will appear here…'}
          </p>
        </div>
      </div>
    </div>
  )
}

// ─── Notification Detail Modal ─────────────────────────────────────────────────

interface DetailModalProps {
  record: NotificationRecord | null
  onClose: () => void
}

type LangTab = 'en' | 'tw' | 'dag'

function DetailModal({ record, onClose }: DetailModalProps) {
  const [tab, setTab] = useState<LangTab>('en')
  if (!record) return null

  const deliveredPct = record.recipientsCount > 0
    ? Math.round((record.deliveredCount / record.recipientsCount) * 100)
    : 0

  const messageForTab: Record<LangTab, string | undefined> = {
    en: record.messageEn,
    tw: record.messageTw,
    dag: record.messageDag,
  }

  const availableTabs: LangTab[] = ['en', 'tw', 'dag'].filter(
    t => messageForTab[t as LangTab]
  ) as LangTab[]

  const TAB_LABELS: Record<LangTab, string> = { en: 'English', tw: 'Twi', dag: 'Dagbani' }

  return (
    <Modal open={!!record} onClose={onClose} title={record.title} maxWidth="620px">
      <div className="space-y-5">
        {/* Language tabs */}
        <div>
          <div className="flex border-b border-earth-200 mb-3">
            {availableTabs.map(t => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                  tab === t
                    ? 'border-gold-500 text-gold-700'
                    : 'border-transparent text-earth-500 hover:text-earth-700'
                }`}
              >
                {TAB_LABELS[t]}
              </button>
            ))}
          </div>
          <div className="bg-earth-50 rounded-lg p-4 text-sm text-earth-700 leading-relaxed min-h-[80px]">
            {messageForTab[tab] ?? (
              <span className="text-earth-400 italic">No translation available</span>
            )}
          </div>
        </div>

        {/* Delivery stats */}
        <div>
          <h4 className="text-xs font-semibold text-earth-500 uppercase tracking-wide mb-3">Delivery Statistics</h4>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div className="bg-earth-50 rounded-xl p-3 text-center">
              <p className="text-xs text-earth-400">Recipients</p>
              <p className="font-bold text-forest-800 text-xl mt-0.5">{record.recipientsCount.toLocaleString()}</p>
            </div>
            <div className="bg-earth-50 rounded-xl p-3 text-center">
              <p className="text-xs text-earth-400">Delivered</p>
              <p className="font-bold text-forest-700 text-xl mt-0.5">{record.deliveredCount.toLocaleString()}</p>
            </div>
            <div className="bg-earth-50 rounded-xl p-3 text-center">
              <p className="text-xs text-earth-400">Delivery Rate</p>
              <p className="font-bold text-gold-700 text-xl mt-0.5">{deliveredPct}%</p>
            </div>
          </div>
          {/* Progress bar */}
          <div className="w-full bg-earth-200 rounded-full h-2">
            <div
              className="bg-forest-500 h-2 rounded-full transition-all"
              style={{ width: `${deliveredPct}%` }}
            />
          </div>
          <p className="text-xs text-earth-400 mt-1 text-right">{deliveredPct}% delivery rate</p>
        </div>

        {/* Channel breakdown */}
        <div>
          <h4 className="text-xs font-semibold text-earth-500 uppercase tracking-wide mb-2">Channels</h4>
          <div className="flex gap-2">
            {record.channels.map(ch => (
              <span
                key={ch}
                className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                  ch === 'PUSH'
                    ? 'bg-blue-50 text-blue-600'
                    : 'bg-forest-100 text-forest-700'
                }`}
              >
                {ch === 'PUSH' ? 'Push Notification' : 'SMS (Hubtel)'}
              </span>
            ))}
          </div>
        </div>

        {/* Audience + Sent at */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-earth-400 mb-1">Audience</p>
            <p className="text-earth-700 font-medium">{AUDIENCE_LABELS[record.audience]}</p>
            {record.audienceDetail && (
              <p className="text-xs text-earth-500 font-mono mt-0.5">{record.audienceDetail}</p>
            )}
          </div>
          <div>
            <p className="text-xs text-earth-400 mb-1">Sent At</p>
            <p className="text-earth-700">{formatDate(record.sentAt)}</p>
          </div>
        </div>
      </div>
    </Modal>
  )
}

// ─── Compose Panel ────────────────────────────────────────────────────────────

type MessageTab = 'en' | 'tw' | 'dag'

interface ComposePanelProps {
  onSent: () => void
}

function ComposePanel({ onSent }: ComposePanelProps) {
  const [msgTab, setMsgTab] = useState<MessageTab>('en')

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      messageEn: '',
      messageTw: '',
      messageDag: '',
      audience: 'ALL_USERS',
      channels: [],
      scheduleType: 'NOW',
      scheduledFor: '',
      regionFilter: '',
      roleFilter: '',
      specificUserPhone: '',
    },
  })

  const watchedTitle = watch('title')
  const watchedMessageEn = watch('messageEn')
  const watchedMessageTw = watch('messageTw')
  const watchedMessageDag = watch('messageDag')
  const watchedAudience = watch('audience')
  const watchedScheduleType = watch('scheduleType')
  const watchedChannels = watch('channels')


  const previewMessage = msgTab === 'tw'
    ? (watchedMessageTw || watchedMessageEn)
    : msgTab === 'dag'
    ? (watchedMessageDag || watchedMessageEn)
    : watchedMessageEn

  const charCount = (val: string | undefined) => (val ?? '').length

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        title: data.title,
        messageEn: data.messageEn,
        messageTw: data.messageTw || undefined,
        messageDag: data.messageDag || undefined,
        audience: data.audience,
        audienceDetail:
          data.audience === 'BY_REGION' ? data.regionFilter
          : data.audience === 'BY_ROLE' ? data.roleFilter
          : data.audience === 'SPECIFIC_USER' ? data.specificUserPhone
          : undefined,
        channels: data.channels as NotificationChannel[],
        scheduledFor: data.scheduleType === 'SCHEDULED' ? data.scheduledFor : undefined,
      }
      await sendNotification(payload)
      showToast('Notification sent successfully!')
      reset()
      onSent()
    } catch {
      showToast('Failed to send notification', 'error')
    }
  }

  const MSG_TABS: { key: MessageTab; label: string }[] = [
    { key: 'en', label: 'English' },
    { key: 'tw', label: 'Twi' },
    { key: 'dag', label: 'Dagbani' },
  ]

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Title */}
      <FormField label="Title" required error={errors.title?.message}>
        <input
          {...register('title')}
          type="text"
          placeholder="e.g. License Application Approved"
          className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
        />
      </FormField>

      {/* Message Body Tabs */}
      <div>
        <label className="text-sm font-medium text-earth-700 block mb-2">
          Message Body <span className="text-red-500">*</span>
        </label>
        <div className="flex border-b border-earth-200 mb-3">
          {MSG_TABS.map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMsgTab(t.key)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                msgTab === t.key
                  ? 'border-gold-500 text-gold-700'
                  : 'border-transparent text-earth-500 hover:text-earth-700'
              }`}
            >
              {t.label}
              {t.key === 'en' && <span className="text-red-400 ml-0.5">*</span>}
            </button>
          ))}
        </div>

        {msgTab === 'en' && (
          <div>
            <textarea
              {...register('messageEn')}
              rows={4}
              placeholder="Write message in English…"
              maxLength={200}
              className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
            <div className="flex justify-between text-xs mt-1">
              {errors.messageEn ? (
                <p className="text-red-600">{errors.messageEn.message}</p>
              ) : <span />}
              <p className="text-earth-400">{charCount(watchedMessageEn)}/200</p>
            </div>
          </div>
        )}
        {msgTab === 'tw' && (
          <div>
            <textarea
              {...register('messageTw')}
              rows={4}
              placeholder="Write message in Twi (optional)…"
              maxLength={200}
              className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
            <div className="flex justify-between text-xs mt-1">
              {errors.messageTw ? (
                <p className="text-red-600">{errors.messageTw.message}</p>
              ) : <span />}
              <p className="text-earth-400">{charCount(watchedMessageTw)}/200</p>
            </div>
          </div>
        )}
        {msgTab === 'dag' && (
          <div>
            <textarea
              {...register('messageDag')}
              rows={4}
              placeholder="Write message in Dagbani (optional)…"
              maxLength={200}
              className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
            <div className="flex justify-between text-xs mt-1">
              {errors.messageDag ? (
                <p className="text-red-600">{errors.messageDag.message}</p>
              ) : <span />}
              <p className="text-earth-400">{charCount(watchedMessageDag)}/200</p>
            </div>
          </div>
        )}
      </div>

      {/* Audience Segment */}
      <FormField label="Audience Segment" required error={errors.audience?.message}>
        <select
          {...register('audience')}
          className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          <option value="ALL_USERS">All Users</option>
          <option value="BY_REGION">By Region</option>
          <option value="BY_ROLE">By Role</option>
          <option value="BY_LICENSE_STATUS">By License Status</option>
          <option value="SPECIFIC_USER">Specific User</option>
        </select>
      </FormField>

      {/* Conditional audience sub-fields */}
      {watchedAudience === 'BY_REGION' && (
        <div>
          <label className="text-sm font-medium text-earth-700 block mb-2">Select Regions</label>
          <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto border border-earth-200 rounded-lg p-3">
            {GHANA_REGIONS.map(region => (
              <label key={region} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  value={region}
                  {...register('regionFilter')}
                  className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
                />
                <span className="text-earth-700">{region}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {watchedAudience === 'BY_ROLE' && (
        <div>
          <label className="text-sm font-medium text-earth-700 block mb-2">Select Roles</label>
          <div className="flex gap-4">
            {['LANDOWNER', 'COMPANY_REP', 'CITIZEN'].map(role => (
              <label key={role} className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  value={role}
                  {...register('roleFilter')}
                  className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
                />
                <span className="text-earth-700">{role.replace('_', ' ')}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {watchedAudience === 'SPECIFIC_USER' && (
        <FormField label="User Phone Number">
          <input
            {...register('specificUserPhone')}
            type="tel"
            placeholder="+233XXXXXXXXX"
            className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </FormField>
      )}

      {/* Channels */}
      <div>
        <label className="text-sm font-medium text-earth-700 block mb-2">
          Channels <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-4">
          <Controller
            name="channels"
            control={control}
            render={({ field }) => (
              <>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    value="PUSH"
                    checked={field.value?.includes('PUSH')}
                    onChange={e => {
                      const next = e.target.checked
                        ? [...(field.value ?? []), 'PUSH' as NotificationChannel]
                        : (field.value ?? []).filter((v: string) => v !== 'PUSH')
                      field.onChange(next)
                    }}
                    className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
                  />
                  <span className="text-earth-700">Push Notification</span>
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    value="SMS"
                    checked={field.value?.includes('SMS')}
                    onChange={e => {
                      const next = e.target.checked
                        ? [...(field.value ?? []), 'SMS' as NotificationChannel]
                        : (field.value ?? []).filter((v: string) => v !== 'SMS')
                      field.onChange(next)
                    }}
                    className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
                  />
                  <span className="text-earth-700">SMS (Hubtel)</span>
                </label>
              </>
            )}
          />
        </div>
        {errors.channels && (
          <p className="text-xs text-red-600 mt-1">{errors.channels.message}</p>
        )}
      </div>

      {/* Schedule */}
      <div>
        <label className="text-sm font-medium text-earth-700 block mb-2">Schedule</label>
        <div className="flex gap-4 mb-3">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              {...register('scheduleType')}
              type="radio"
              value="NOW"
              className="border-earth-300 text-gold-500 focus:ring-gold-400"
            />
            <span className="text-earth-700">Send Now</span>
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              {...register('scheduleType')}
              type="radio"
              value="SCHEDULED"
              className="border-earth-300 text-gold-500 focus:ring-gold-400"
            />
            <span className="text-earth-700">Schedule for Later</span>
          </label>
        </div>
        {watchedScheduleType === 'SCHEDULED' && (
          <input
            {...register('scheduledFor')}
            type="datetime-local"
            className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        )}
      </div>

      {/* Live Preview */}
      <div>
        <p className="text-sm font-medium text-earth-700 mb-2">Preview</p>
        <PreviewCard title={watchedTitle} message={previewMessage ?? ''} />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
      >
        {isSubmitting ? (
          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <Send size={15} />
        )}
        {isSubmitting ? 'Sending…' : 'Send Notification'}
      </button>
    </form>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function NotificationCentre() {
  const queryClient = useQueryClient()
  const [detailRecord, setDetailRecord] = useState<NotificationRecord | null>(null)

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: getNotifications,
  })

  const handleSent = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  // ─── Table columns ─────────────────────────────────────────────────────────
  const columns: ColumnDef<NotificationRecord, unknown>[] = [
    {
      id: 'sentAt',
      header: 'Sent At',
      accessorKey: 'sentAt',
      cell: ({ getValue }) => (
        <span className="text-xs text-earth-500 whitespace-nowrap">{formatDate(getValue() as string)}</span>
      ),
    },
    {
      id: 'title',
      header: 'Title',
      accessorKey: 'title',
      cell: ({ getValue }) => (
        <span className="font-medium text-forest-900 text-sm">{getValue() as string}</span>
      ),
    },
    {
      id: 'channels',
      header: 'Channels',
      accessorKey: 'channels',
      enableSorting: false,
      cell: ({ getValue }) => (
        <div className="flex gap-1.5 flex-wrap">
          {(getValue() as string[]).map(ch => (
            <span
              key={ch}
              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                ch === 'PUSH' ? 'bg-blue-50 text-blue-600' : 'bg-forest-100 text-forest-700'
              }`}
            >
              {ch}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: 'audience',
      header: 'Audience',
      accessorKey: 'audience',
      cell: ({ getValue, row }) => (
        <div>
          <p className="text-xs text-earth-700">{AUDIENCE_LABELS[getValue() as AudienceSegment]}</p>
          {row.original.audienceDetail && (
            <p className="text-xs text-earth-400 font-mono mt-0.5">{row.original.audienceDetail}</p>
          )}
        </div>
      ),
    },
    {
      id: 'recipientsCount',
      header: 'Recipients',
      accessorKey: 'recipientsCount',
      cell: ({ getValue }) => (
        <span className="font-semibold text-earth-700 text-sm">{(getValue() as number).toLocaleString()}</span>
      ),
    },
    {
      id: 'deliveredPct',
      header: 'Delivered %',
      enableSorting: false,
      cell: ({ row }) => {
        const pct = row.original.recipientsCount > 0
          ? Math.round((row.original.deliveredCount / row.original.recipientsCount) * 100)
          : 0
        return (
          <div className="flex items-center gap-2 min-w-[80px]">
            <div className="flex-1 bg-earth-200 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${pct >= 95 ? 'bg-forest-500' : pct >= 80 ? 'bg-gold-500' : 'bg-red-400'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs font-medium text-earth-600 w-9 text-right">{pct}%</span>
          </div>
        )
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={() => setDetailRecord(row.original)}
          className="flex items-center gap-1.5 text-xs font-medium text-forest-700 hover:text-forest-900 border border-forest-200 px-2.5 py-1.5 rounded-lg hover:bg-forest-50 transition-colors"
        >
          <Eye size={13} />
          View Detail
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Centre"
        subtitle="Send push and SMS notifications to platform users across Ghana"
        actions={
          <div className="flex items-center gap-2 text-sm text-earth-500">
            <Bell size={16} />
            <span>{notifications.length} sent</span>
          </div>
        }
      />

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
        {/* Compose Panel — 40% */}
        <div className="xl:col-span-2">
          <ContentCard
            header={
              <div className="flex items-center gap-2">
                <Send size={16} className="text-gold-600" />
                <h2 className="font-display font-bold text-forest-900 text-lg">Compose Notification</h2>
              </div>
            }
          >
            <ComposePanel onSent={handleSent} />
          </ContentCard>
        </div>

        {/* History Table — 60% */}
        <div className="xl:col-span-3">
          <ContentCard
            header={
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell size={16} className="text-gold-600" />
                  <h2 className="font-display font-bold text-forest-900 text-lg">Notification History</h2>
                </div>
                <span className="text-sm text-earth-500">{notifications.length} records</span>
              </div>
            }
          >
            <DataTable
              columns={columns}
              data={notifications}
              isLoading={isLoading}
              pageSize={10}
            />
          </ContentCard>
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <DetailModal record={detailRecord} onClose={() => setDetailRecord(null)} />
    </div>
  )
}
