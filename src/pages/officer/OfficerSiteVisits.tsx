import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  format,
  parseISO,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  addMonths,
  subMonths,
} from 'date-fns'
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  List,
  MapPin,
  User,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import { getSiteVisits } from '@/api/compliance'
import type { SiteVisit, VisitOutcome } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import DataTable from '@/components/DataTable'
import StatCard from '@/components/ui/StatCard'

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// ── Visit detail modal ────────────────────────────────────────────────────────
function VisitDetailModal({
  visit,
  open,
  onClose,
  onUpdateOutcome,
}: {
  visit: SiteVisit | null
  open: boolean
  onClose: () => void
  onUpdateOutcome: (visit: SiteVisit) => void
}) {
  if (!visit) return null

  return (
    <Modal open={open} onClose={onClose} title="Site Visit Details" maxWidth="540px">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-earth-500">Applicant Name</p>
            <p className="font-semibold text-earth-800">{visit.applicantName}</p>
          </div>
          <div>
            <p className="text-earth-500">Application ID</p>
            <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
              {visit.applicationId}
            </span>
          </div>
          <div>
            <p className="text-earth-500">Region</p>
            <p className="text-earth-800">{visit.region}</p>
          </div>
          <div>
            <p className="text-earth-500">District</p>
            <p className="text-earth-800">{visit.district}</p>
          </div>
          <div>
            <p className="text-earth-500">Assigned Officer</p>
            <p className="text-earth-800">{visit.officerName}</p>
          </div>
          <div>
            <p className="text-earth-500">Scheduled Date</p>
            <p className="text-earth-800">{format(parseISO(visit.scheduledDate), 'dd MMM yyyy')}</p>
          </div>
          <div>
            <p className="text-earth-500">Outcome</p>
            <StatusBadge status={visit.outcome} />
          </div>
        </div>
        {visit.notes && (
          <div className="bg-earth-50 rounded-lg p-3">
            <p className="text-earth-500 text-xs mb-1">Notes</p>
            <p className="text-earth-700 text-sm">{visit.notes}</p>
          </div>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-ghost">
            Close
          </button>
          <button
            onClick={() => { onClose(); onUpdateOutcome(visit) }}
            className="btn-primary"
          >
            Update Outcome
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Update Outcome Modal ──────────────────────────────────────────────────────
function UpdateOutcomeModal({
  visit,
  open,
  onClose,
}: {
  visit: SiteVisit | null
  open: boolean
  onClose: () => void
}) {
  const [outcome, setOutcome] = useState<VisitOutcome>('VISITED')
  const [notes, setNotes] = useState('')

  if (!visit) return null

  return (
    <Modal open={open} onClose={onClose} title="Update Outcome" maxWidth="500px">
      <div className="space-y-4">
        <p className="text-sm text-earth-600">
          Update outcome for visit to <strong>{visit.applicantName}</strong> on{' '}
          {format(parseISO(visit.scheduledDate), 'dd MMM yyyy')}.
        </p>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Outcome</label>
          <select
            value={outcome}
            onChange={(e) => setOutcome(e.target.value as VisitOutcome)}
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            <option value="VISITED">Visited</option>
            <option value="UNABLE_TO_ATTEND">Unable to Attend</option>
            <option value="RESCHEDULED">Rescheduled</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Add outcome notes..."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
          />
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button
            onClick={() => {
              onClose()
              toast.success(`Outcome updated to: ${outcome.replace(/_/g, ' ')}`)
            }}
            className="btn-primary"
          >
            Save Outcome
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Calendar View ─────────────────────────────────────────────────────────────
function MonthCalendar({
  visits,
  onVisitClick,
}: {
  visits: SiteVisit[]
  onVisitClick: (visit: SiteVisit) => void
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  return (
    <div>
      {/* Month Nav */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-forest-900 text-lg">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            className="p-1.5 rounded-lg border border-earth-200 hover:bg-earth-50 transition-colors"
          >
            <ChevronLeft size={16} className="text-earth-600" />
          </button>
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 py-1 text-xs font-medium text-earth-600 border border-earth-200 rounded-lg hover:bg-earth-50 transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            className="p-1.5 rounded-lg border border-earth-200 hover:bg-earth-50 transition-colors"
          >
            <ChevronRight size={16} className="text-earth-600" />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-1">
        {DAY_LABELS.map((d) => (
          <div key={d} className="text-center text-xs font-semibold text-earth-500 py-2">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 border-t border-l border-earth-200 rounded-lg overflow-hidden">
        {days.map((day) => {
          const isCurrentMonth = day.getMonth() === currentMonth.getMonth()
          const dayVisits = visits.filter((v) =>
            isSameDay(parseISO(v.scheduledDate), day)
          )
          const isToday = isSameDay(day, new Date())

          return (
            <div
              key={day.toISOString()}
              className={`border-b border-r border-earth-200 min-h-[90px] p-1.5 ${
                !isCurrentMonth ? 'bg-earth-50' : 'bg-white'
              }`}
            >
              <div
                className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                  isToday
                    ? 'bg-gold-500 text-forest-900 font-bold'
                    : isCurrentMonth
                    ? 'text-earth-700'
                    : 'text-earth-300'
                }`}
              >
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5">
                {dayVisits.map((visit) => (
                  <button
                    key={visit.id}
                    onClick={() => onVisitClick(visit)}
                    className="w-full text-left px-1.5 py-1 rounded text-xs font-medium bg-forest-700 text-gold-100 hover:bg-forest-800 transition-colors truncate leading-tight"
                    title={`${visit.applicantName} — ${visit.region}`}
                  >
                    {visit.applicantName}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function OfficerSiteVisits() {
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [detailVisit, setDetailVisit] = useState<SiteVisit | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [outcomeVisit, setOutcomeVisit] = useState<SiteVisit | null>(null)
  const [outcomeOpen, setOutcomeOpen] = useState(false)

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['siteVisits'],
    queryFn: getSiteVisits,
  })

  const columns: ColumnDef<SiteVisit, unknown>[] = [
    {
      header: 'Applicant Name',
      accessorKey: 'applicantName',
      cell: ({ getValue }) => (
        <span className="font-medium text-earth-800">{getValue() as string}</span>
      ),
    },
    {
      header: 'Region',
      accessorKey: 'region',
    },
    {
      header: 'District',
      accessorKey: 'district',
    },
    {
      header: 'Officer',
      accessorKey: 'officerName',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">{getValue() as string}</span>
      ),
    },
    {
      header: 'Scheduled Date',
      accessorKey: 'scheduledDate',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">
          {format(parseISO(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      header: 'Outcome',
      accessorKey: 'outcome',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setDetailVisit(row.original); setDetailOpen(true) }}
            className="px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
          >
            View
          </button>
          <button
            onClick={() => { setOutcomeVisit(row.original); setOutcomeOpen(true) }}
            className="px-2 py-1 text-xs font-medium text-gold-700 bg-gold-50 border border-gold-200 rounded-lg hover:bg-gold-100 transition-colors"
          >
            Update Outcome
          </button>
        </div>
      ),
    },
  ]

  const scheduled = visits.filter((v) => v.outcome === 'SCHEDULED').length
  const visited = visits.filter((v) => v.outcome === 'VISITED').length
  const unable = visits.filter((v) => v.outcome === 'UNABLE_TO_ATTEND').length
  const rescheduled = visits.filter((v) => v.outcome === 'RESCHEDULED').length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Site Visits"
        subtitle="Minerals Commission Officer — scheduled site inspection calendar"
        actions={
          <div className="flex items-center gap-1 bg-earth-100 rounded-lg p-1">
            <button
              onClick={() => setView('calendar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === 'calendar'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-earth-600 hover:text-earth-800'
              }`}
            >
              <Calendar size={15} />
              Calendar
            </button>
            <button
              onClick={() => setView('list')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                view === 'list'
                  ? 'bg-white text-forest-900 shadow-sm'
                  : 'text-earth-600 hover:text-earth-800'
              }`}
            >
              <List size={15} />
              List
            </button>
          </div>
        }
      />

      {/* Stats */}
      {!isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Scheduled"
            value={scheduled}
            icon={<Clock size={18} className="text-gold-600" />}
            badge={scheduled > 0 ? { text: 'Upcoming', variant: 'info' } : undefined}
          />
          <StatCard
            title="Visited"
            value={visited}
            icon={<MapPin size={18} className="text-gold-600" />}
          />
          <StatCard
            title="Unable to Attend"
            value={unable}
            icon={<User size={18} className="text-gold-600" />}
            badge={unable > 0 ? { text: 'Action needed', variant: 'warning' } : undefined}
          />
          <StatCard
            title="Rescheduled"
            value={rescheduled}
            icon={<Calendar size={18} className="text-gold-600" />}
          />
        </div>
      )}

      {/* Calendar or List */}
      <ContentCard>
        {view === 'calendar' ? (
          <MonthCalendar
            visits={visits}
            onVisitClick={(v) => { setDetailVisit(v); setDetailOpen(true) }}
          />
        ) : (
          <DataTable
            columns={columns}
            data={visits}
            isLoading={isLoading}
            pageSize={15}
          />
        )}
      </ContentCard>

      {/* Visit Detail Modal */}
      <VisitDetailModal
        visit={detailVisit}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        onUpdateOutcome={(v) => { setOutcomeVisit(v); setOutcomeOpen(true) }}
      />

      {/* Update Outcome Modal */}
      <UpdateOutcomeModal
        visit={outcomeVisit}
        open={outcomeOpen}
        onClose={() => setOutcomeOpen(false)}
      />
    </div>
  )
}
