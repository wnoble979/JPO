import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, differenceInDays } from 'date-fns'
import {
  Newspaper,
  AlertTriangle,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import { getApplications, updateApplicationStatus } from '@/api/applications'
import type { LicenseApplication } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import DataTable from '@/components/DataTable'

// ── Mock objections per application ID ────────────────────────────────────────
const MOCK_OBJECTION_COUNTS: Record<string, number> = {
  'MR-2024-003': 2,
  'MR-2024-008': 1,
  'MR-2024-021': 3,
}

interface MockObjection {
  id: string
  objectorName: string
  date: string
  summary: string
  status: 'Pending' | 'Reviewed'
}

function getMockObjections(appId: string): MockObjection[] {
  const count = MOCK_OBJECTION_COUNTS[appId] ?? 0
  const allObjections: MockObjection[] = [
    {
      id: 'obj-1',
      objectorName: 'Kweku Asare Baffour',
      date: '2024-04-05',
      summary:
        'The proposed mining site is adjacent to community farmland that has been cultivated for decades. Excavation would destroy crops and displace at least 12 farming families.',
      status: 'Pending',
    },
    {
      id: 'obj-2',
      objectorName: 'Comfort Agyemang Frimpong',
      date: '2024-04-08',
      summary:
        'The site lies within 150m of a seasonal stream used as the primary water source for three nearby villages. Mining operations pose an unacceptable contamination risk.',
      status: 'Pending',
    },
    {
      id: 'obj-3',
      objectorName: 'Emmanuel Kojo Akosah',
      date: '2024-04-12',
      summary:
        'The applicant does not hold title to the entire parcel indicated. A portion of the land is under dispute in the High Court (Suit No. AC/44/2023) and should not be licensed.',
      status: 'Pending',
    },
  ]
  return allObjections.slice(0, count)
}

// ── Objections Modal ──────────────────────────────────────────────────────────
function ObjectionsModal({
  app,
  open,
  onClose,
}: {
  app: LicenseApplication | null
  open: boolean
  onClose: () => void
}) {
  const [objections, setObjections] = useState<MockObjection[]>([])

  // Reset on open
  React.useEffect(() => {
    if (open && app) {
      setObjections(getMockObjections(app.id))
    }
  }, [open, app])

  const markReviewed = (id: string) => {
    setObjections((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status: 'Reviewed' } : o))
    )
    toast.success('Objection marked as reviewed.')
  }

  if (!app) return null

  return (
    <Modal open={open} onClose={onClose} title={`Objections — ${app.id}`} maxWidth="640px">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-earth-600">
            Applicant: <strong>{app.applicantName}</strong> · Region: {app.region}
          </p>
          <span className="text-sm text-earth-500">{objections.length} objection(s)</span>
        </div>

        {objections.length === 0 ? (
          <div className="text-center py-8 text-earth-400">
            <CheckCircle size={32} className="mx-auto mb-2 text-forest-400" />
            <p className="text-sm">No objections received for this application.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {objections.map((obj) => (
              <div
                key={obj.id}
                className="border border-earth-200 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-earth-800 text-sm">{obj.objectorName}</p>
                    <p className="text-xs text-earth-400">
                      {format(parseISO(obj.date), 'dd MMM yyyy')}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      obj.status === 'Reviewed'
                        ? 'bg-forest-100 text-forest-600'
                        : 'bg-gold-100 text-gold-700'
                    }`}
                  >
                    {obj.status}
                  </span>
                </div>
                <p className="text-sm text-earth-700 leading-relaxed">{obj.summary}</p>
                {obj.status === 'Pending' && (
                  <button
                    onClick={() => markReviewed(obj.id)}
                    className="text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 px-3 py-1 rounded-lg hover:bg-forest-100 transition-colors"
                  >
                    Mark Reviewed
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button onClick={onClose} className="btn-ghost">
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Deadline display helper ───────────────────────────────────────────────────
function DeadlineCell({ deadline }: { deadline?: string }) {
  if (!deadline) return <span className="text-earth-400">—</span>

  const date = parseISO(deadline)
  const daysLeft = differenceInDays(date, new Date())

  if (daysLeft < 0) {
    return (
      <div>
        <p className="text-sm text-earth-700">{format(date, 'dd MMM yyyy')}</p>
        <p className="text-xs font-semibold text-red-600">EXPIRED</p>
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm text-earth-700">{format(date, 'dd MMM yyyy')}</p>
      <p className={`text-xs font-medium ${daysLeft < 5 ? 'text-red-600' : 'text-earth-500'}`}>
        ({daysLeft} days remaining)
      </p>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function OfficerGazette() {
  const queryClient = useQueryClient()

  const [objectionsApp, setObjectionsApp] = useState<LicenseApplication | null>(null)
  const [objectionsOpen, setObjectionsOpen] = useState(false)
  const [closeApp, setCloseApp] = useState<LicenseApplication | null>(null)

  const { data: allApplications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => getApplications(),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      updateApplicationStatus(id, 'COMMISSION_REVIEW', note, 'Minerals Commission Officer'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  const gazetteApps = useMemo(
    () =>
      allApplications.filter(
        (a) => a.status === 'GAZETTE' || a.status === 'OBJECTION_PERIOD'
      ),
    [allApplications]
  )

  const totalInGazette = gazetteApps.length
  const activeObjectionPeriods = gazetteApps.filter((a) => a.status === 'OBJECTION_PERIOD').length
  const closedDeadlines = gazetteApps.filter((a) => {
    if (!a.objectionDeadline) return false
    return differenceInDays(parseISO(a.objectionDeadline), new Date()) < 0
  }).length
  const totalObjections = Object.values(MOCK_OBJECTION_COUNTS).reduce((a, b) => a + b, 0)

  const columns: ColumnDef<LicenseApplication, unknown>[] = [
    {
      header: 'Application ID',
      accessorKey: 'id',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
          {getValue() as string}
        </span>
      ),
    },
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
      header: 'Gazette Published',
      accessorKey: 'gazettePublishedAt',
      cell: ({ getValue }) => {
        const v = getValue() as string | undefined
        return v ? (
          <span className="text-sm text-earth-700">{format(parseISO(v), 'dd MMM yyyy')}</span>
        ) : (
          <span className="text-earth-400">—</span>
        )
      },
    },
    {
      header: 'Objection Deadline',
      accessorKey: 'objectionDeadline',
      cell: ({ row }) => <DeadlineCell deadline={row.original.objectionDeadline} />,
    },
    {
      header: 'Objections Received',
      id: 'objections',
      cell: ({ row }) => {
        const count = MOCK_OBJECTION_COUNTS[row.original.id] ?? 0
        return (
          <span
            className={`font-semibold text-sm ${
              count > 0 ? 'text-red-600' : 'text-earth-500'
            }`}
          >
            {count}
          </span>
        )
      },
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => {
        const app = row.original
        const deadlinePassed =
          !!app.objectionDeadline &&
          differenceInDays(parseISO(app.objectionDeadline), new Date()) < 0

        return (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => { setObjectionsApp(app); setObjectionsOpen(true) }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
            >
              <Eye size={12} />
              Objections
            </button>
            <div className="relative group">
              <button
                onClick={() => {
                  if (deadlinePassed) setCloseApp(app)
                }}
                disabled={!deadlinePassed}
                title={!deadlinePassed ? 'Cannot close before deadline' : undefined}
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-earth-700 bg-white border border-earth-200 rounded-lg hover:bg-earth-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <XCircle size={12} />
                Close Period
              </button>
            </div>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gazette Management"
        subtitle="Manage gazette notices and objection periods"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total in Gazette"
          value={isLoading ? '—' : totalInGazette}
          icon={<Newspaper size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Active Objection Periods"
          value={isLoading ? '—' : activeObjectionPeriods}
          icon={<Clock size={18} className="text-gold-600" />}
          badge={
            activeObjectionPeriods > 0
              ? { text: 'Active', variant: 'warning' }
              : undefined
          }
        />
        <StatCard
          title="Closed (Past Deadline)"
          value={isLoading ? '—' : closedDeadlines}
          icon={<CheckCircle size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Objections Received"
          value={isLoading ? '—' : totalObjections}
          icon={<AlertTriangle size={18} className="text-gold-600" />}
          badge={
            totalObjections > 0 ? { text: 'Requires review', variant: 'danger' } : undefined
          }
        />
      </div>

      {/* Table */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={gazetteApps}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* Objections Modal */}
      <ObjectionsModal
        app={objectionsApp}
        open={objectionsOpen}
        onClose={() => setObjectionsOpen(false)}
      />

      {/* Close Objection Period Confirm */}
      <ConfirmDialog
        open={!!closeApp}
        onClose={() => setCloseApp(null)}
        onConfirm={() => {
          if (!closeApp) return
          statusMutation.mutate(
            { id: closeApp.id, note: 'Objection period closed. Advancing to Commission Review.' },
            {
              onSuccess: () => {
                setCloseApp(null)
                toast.success(
                  'Objection period closed. Application advanced to Commission Review.'
                )
              },
            }
          )
        }}
        title="Close Objection Period"
        description={`Close the objection period for application ${closeApp?.id} (${closeApp?.applicantName}) and advance it to Commission Review?`}
        confirmLabel="Close & Advance"
        loading={statusMutation.isPending}
      />
    </div>
  )
}
