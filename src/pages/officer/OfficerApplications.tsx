import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, differenceInDays } from 'date-fns'
import {
  FileText,
  Eye,
  CheckCircle,
  XCircle,
  Calendar,
  Newspaper,
  Award,
  ChevronDown,
  User,
  MapPin,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import { getApplications, updateApplicationStatus } from '@/api/applications'
import type { LicenseApplication, ApplicationStatus } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import SideDrawer from '@/components/ui/SideDrawer'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import DataTable from '@/components/DataTable'
import FilterBar from '@/components/forms/FilterBar'

// ── Statuses relevant to the Minerals Commission Officer ─────────────────────
const OFFICER_STATUSES: ApplicationStatus[] = [
  'SUBMITTED',
  'DISTRICT_REVIEW',
  'GAZETTE',
  'OBJECTION_PERIOD',
  'COMMISSION_REVIEW',
  'MINISTER_DECISION',
]

const REGIONS = [
  'All Regions',
  'Ashanti',
  'Western',
  'Eastern',
  'Central',
  'Northern',
  'Brong-Ahafo',
  'Volta',
  'Greater Accra',
  'Upper East',
  'Upper West',
  'Western North',
  'Savannah',
  'Oti',
  'Bono East',
  'Ahafo',
  'North East',
]

// ── Application Detail Drawer ─────────────────────────────────────────────────
function ApplicationDetailDrawer({
  app,
  open,
  onClose,
}: {
  app: LicenseApplication | null
  open: boolean
  onClose: () => void
}) {
  if (!app) return null

  return (
    <SideDrawer open={open} onClose={onClose} title={`Application ${app.id}`} width="680px">
      <div className="space-y-6">
        {/* Applicant Profile */}
        <div>
          <h3 className="font-display font-bold text-forest-900 text-base mb-3 flex items-center gap-2">
            <User size={16} className="text-gold-600" />
            Applicant Profile
          </h3>
          <div className="bg-earth-50 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-earth-500">Full Name</p>
              <p className="font-medium text-earth-800">{app.applicantName}</p>
            </div>
            <div>
              <p className="text-earth-500">Phone</p>
              <p className="font-medium text-earth-800">{app.applicantPhone}</p>
            </div>
            <div>
              <p className="text-earth-500">Ghana Card</p>
              <p className="font-mono text-earth-800">{app.applicantGhanaCard}</p>
            </div>
            <div>
              <p className="text-earth-500">Environmental Pledge</p>
              <p className={`font-medium ${app.environmentalPledge ? 'text-forest-600' : 'text-red-600'}`}>
                {app.environmentalPledge ? 'Signed' : 'Not Signed'}
              </p>
            </div>
          </div>
        </div>

        {/* Land Details */}
        <div>
          <h3 className="font-display font-bold text-forest-900 text-base mb-3 flex items-center gap-2">
            <MapPin size={16} className="text-gold-600" />
            Land Details
          </h3>
          <div className="bg-earth-50 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-earth-500">Region</p>
              <p className="font-medium text-earth-800">{app.region}</p>
            </div>
            <div>
              <p className="text-earth-500">District</p>
              <p className="font-medium text-earth-800">{app.district}</p>
            </div>
            <div>
              <p className="text-earth-500">Area (Acres)</p>
              <p className="font-medium text-earth-800">{app.areaAcres}</p>
            </div>
            <div>
              <p className="text-earth-500">Mineral Type</p>
              <p className="font-medium text-earth-800">{app.mineralType}</p>
            </div>
            <div>
              <p className="text-earth-500">GPS Coordinates</p>
              <p className="font-mono text-xs text-earth-800">
                {app.gpsCoordinates.lat.toFixed(4)}, {app.gpsCoordinates.lng.toFixed(4)}
              </p>
            </div>
            <div>
              <p className="text-earth-500">Proposed Start</p>
              <p className="font-medium text-earth-800">
                {app.proposedStartDate
                  ? format(parseISO(app.proposedStartDate), 'dd MMM yyyy')
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Guarantors */}
        <div>
          <h3 className="font-display font-bold text-forest-900 text-base mb-3">Guarantors</h3>
          <div className="grid grid-cols-1 gap-3">
            {[app.guarantor1, app.guarantor2].map((g, i) => (
              <div key={i} className="border border-earth-200 rounded-lg p-3 text-sm">
                <p className="font-semibold text-earth-800">Guarantor {i + 1}: {g.name}</p>
                <p className="text-earth-500">{g.phone} · <span className="font-mono">{g.ghanaCard}</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* Documents */}
        {app.documents.length > 0 && (
          <div>
            <h3 className="font-display font-bold text-forest-900 text-base mb-3">Documents</h3>
            <div className="space-y-2">
              {app.documents.map((doc, i) => (
                <a
                  key={i}
                  href={doc.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 p-3 border border-earth-200 rounded-lg hover:bg-earth-50 transition-colors text-sm"
                >
                  <FileText size={16} className="text-gold-600 flex-shrink-0" />
                  <span className="text-earth-800 flex-1">{doc.name}</span>
                  <span className="text-xs text-earth-400 uppercase">{doc.type}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Status Timeline */}
        <div>
          <h3 className="font-display font-bold text-forest-900 text-base mb-3">Status Timeline</h3>
          <div className="space-y-3">
            {app.statusHistory.map((entry, i) => (
              <div key={i} className="flex gap-3 text-sm">
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 rounded-full bg-gold-500 mt-1.5 flex-shrink-0" />
                  {i < app.statusHistory.length - 1 && (
                    <div className="w-px flex-1 bg-earth-200 my-1" />
                  )}
                </div>
                <div className="pb-3">
                  <StatusBadge status={entry.status} />
                  <p className="text-earth-500 mt-1">{entry.actor}</p>
                  <p className="text-earth-400 text-xs">
                    {format(parseISO(entry.timestamp), 'dd MMM yyyy, HH:mm')}
                  </p>
                  {entry.note && (
                    <p className="text-earth-600 text-xs mt-1 italic">"{entry.note}"</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Internal Notes (read-only) */}
        {app.internalNotes.length > 0 && (
          <div>
            <h3 className="font-display font-bold text-forest-900 text-base mb-3">Internal Notes</h3>
            <div className="space-y-3">
              {app.internalNotes.map((note, i) => (
                <div key={i} className="bg-gold-50 border border-gold-200 rounded-lg p-3 text-sm">
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold text-earth-800">{note.author}</span>
                    <span className="text-earth-400 text-xs">
                      {format(parseISO(note.createdAt), 'dd MMM yyyy')}
                    </span>
                  </div>
                  <p className="text-earth-700">{note.note}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SideDrawer>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function OfficerApplications() {
  const queryClient = useQueryClient()

  // Filters
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'ALL'>('ALL')
  const [regionFilter, setRegionFilter] = useState('All Regions')
  const [search, setSearch] = useState('')

  // Drawer
  const [drawerApp, setDrawerApp] = useState<LicenseApplication | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Modals / Dialogs state
  const [rejectApp, setRejectApp] = useState<LicenseApplication | null>(null)
  const [rejectDecision, setRejectDecision] = useState('')

  const [siteVisitApp, setSiteVisitApp] = useState<LicenseApplication | null>(null)
  const [siteVisitOfficer, setSiteVisitOfficer] = useState('')
  const [siteVisitDate, setSiteVisitDate] = useState('')
  const [siteVisitNotes, setSiteVisitNotes] = useState('')

  const [approveToCommissionApp, setApproveToCommissionApp] = useState<LicenseApplication | null>(null)
  const [gazetteApp, setGazetteApp] = useState<LicenseApplication | null>(null)
  const [licenseApp, setLicenseApp] = useState<LicenseApplication | null>(null)

  // Data
  const { data: allApplications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => getApplications(),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ApplicationStatus; note: string }) =>
      updateApplicationStatus(id, status, note, 'Minerals Commission Officer'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  // Filter to officer-relevant statuses
  const applications = useMemo(() => {
    let list = allApplications.filter((a) => OFFICER_STATUSES.includes(a.status))
    if (statusFilter !== 'ALL') list = list.filter((a) => a.status === statusFilter)
    if (regionFilter !== 'All Regions') list = list.filter((a) => a.region === regionFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (a) =>
          a.applicantName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)
      )
    }
    return list
  }, [allApplications, statusFilter, regionFilter, search])

  const columns: ColumnDef<LicenseApplication, unknown>[] = [
    {
      header: 'Application ID',
      accessorKey: 'id',
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
          {row.original.id}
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
      header: 'Region / District',
      id: 'location',
      cell: ({ row }) => (
        <div>
          <p className="text-earth-800">{row.original.region}</p>
          <p className="text-xs text-earth-500">{row.original.district}</p>
        </div>
      ),
    },
    {
      header: 'Mineral Type',
      accessorKey: 'mineralType',
      cell: ({ getValue }) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gold-100 text-gold-700">
          {getValue() as string}
        </span>
      ),
    },
    {
      header: 'Submitted Date',
      accessorKey: 'submittedAt',
      cell: ({ getValue }) => {
        const v = getValue() as string
        return v ? (
          <span className="text-sm text-earth-700">
            {format(parseISO(v), 'dd MMM yyyy')}
          </span>
        ) : (
          <span className="text-earth-400">—</span>
        )
      },
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} />,
    },
    {
      header: 'Days Waiting',
      accessorKey: 'daysWaiting',
      cell: ({ getValue }) => {
        const days = getValue() as number
        return (
          <span className={`font-medium text-sm ${days > 14 ? 'text-red-600' : 'text-earth-700'}`}>
            {days}d
          </span>
        )
      },
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => {
        const app = row.original
        return (
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => { setDrawerApp(app); setDrawerOpen(true) }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
            >
              <Eye size={12} />
              View
            </button>
            {app.status === 'DISTRICT_REVIEW' && (
              <>
                <button
                  onClick={() => setApproveToCommissionApp(app)}
                  className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
                >
                  <CheckCircle size={12} />
                  Approve
                </button>
                <button
                  onClick={() => setGazetteApp(app)}
                  className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gold-700 bg-gold-50 border border-gold-200 rounded-lg hover:bg-gold-100 transition-colors"
                >
                  <Newspaper size={12} />
                  Gazette
                </button>
              </>
            )}
            {app.status === 'MINISTER_DECISION' && (
              <button
                onClick={() => setLicenseApp(app)}
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
              >
                <Award size={12} />
                Issue License
              </button>
            )}
            <button
              onClick={() => { setSiteVisitApp(app); setSiteVisitOfficer(''); setSiteVisitDate(''); setSiteVisitNotes('') }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Calendar size={12} />
              Site Visit
            </button>
            <button
              onClick={() => { setRejectApp(app); setRejectDecision('') }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
            >
              <XCircle size={12} />
              Reject
            </button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Review"
        subtitle="Minerals Commission Officer Portal"
      />

      {/* Stats */}
      {!isLoading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            title="Total in Queue"
            value={applications.length}
            icon={<FileText size={18} className="text-gold-600" />}
          />
          <StatCard
            title="Submitted"
            value={allApplications.filter((a) => a.status === 'SUBMITTED').length}
            icon={<Clock size={18} className="text-gold-600" />}
          />
          <StatCard
            title="District Review"
            value={allApplications.filter((a) => a.status === 'DISTRICT_REVIEW').length}
            icon={<MapPin size={18} className="text-gold-600" />}
          />
          <StatCard
            title="Awaiting Minister"
            value={allApplications.filter((a) => a.status === 'MINISTER_DECISION').length}
            icon={<Award size={18} className="text-gold-600" />}
            badge={
              allApplications.filter((a) => a.status === 'MINISTER_DECISION').length > 0
                ? { text: 'Action needed', variant: 'warning' }
                : undefined
            }
          />
        </div>
      )}

      {/* Filters */}
      <FilterBar
        onClear={() => {
          setStatusFilter('ALL')
          setRegionFilter('All Regions')
          setSearch('')
        }}
      >
        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'ALL')}
            className="appearance-none bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            <option value="ALL">All Statuses</option>
            {OFFICER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none" />
        </div>

        <div className="relative">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="appearance-none bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none" />
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or ID..."
          className="bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-gold-400 min-w-[200px]"
        />
      </FilterBar>

      {/* Table */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={applications}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* Application Detail Drawer */}
      <ApplicationDetailDrawer
        app={drawerApp}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Approve to Commission Review Confirm */}
      <ConfirmDialog
        open={!!approveToCommissionApp}
        onClose={() => setApproveToCommissionApp(null)}
        onConfirm={() => {
          if (!approveToCommissionApp) return
          statusMutation.mutate(
            { id: approveToCommissionApp.id, status: 'COMMISSION_REVIEW', note: 'Approved to Commission Review by officer' },
            {
              onSuccess: () => {
                setApproveToCommissionApp(null)
                toast.success('Application advanced to Commission Review.')
              },
            }
          )
        }}
        title="Approve to Commission Review"
        description={`Advance application ${approveToCommissionApp?.id} (${approveToCommissionApp?.applicantName}) to Commission Review stage?`}
        confirmLabel="Approve to Commission Review"
        loading={statusMutation.isPending}
      />

      {/* Gazette Confirm */}
      <ConfirmDialog
        open={!!gazetteApp}
        onClose={() => setGazetteApp(null)}
        onConfirm={() => {
          if (!gazetteApp) return
          statusMutation.mutate(
            { id: gazetteApp.id, status: 'GAZETTE', note: 'Gazette notice published' },
            {
              onSuccess: () => {
                setGazetteApp(null)
                toast.success('Gazette notice published. 21-day objection period started.')
              },
            }
          )
        }}
        title="Publish Gazette Notice"
        description="This will begin the 21-day objection period. Are you sure?"
        confirmLabel="Publish Gazette"
        loading={statusMutation.isPending}
      />

      {/* Issue Digital License Confirm */}
      <ConfirmDialog
        open={!!licenseApp}
        onClose={() => setLicenseApp(null)}
        onConfirm={() => {
          if (!licenseApp) return
          statusMutation.mutate(
            { id: licenseApp.id, status: 'APPROVED', note: 'Digital license issued' },
            {
              onSuccess: () => {
                setLicenseApp(null)
                toast.success('Digital license issued and sent to applicant.')
              },
            }
          )
        }}
        title="Issue Digital License"
        description={`Issue a digital mining license to ${licenseApp?.applicantName}? This action will mark the application as Approved.`}
        confirmLabel="Issue License"
        loading={statusMutation.isPending}
      />

      {/* Reject Modal */}
      <Modal
        open={!!rejectApp}
        onClose={() => setRejectApp(null)}
        title="Reject Application"
        maxWidth="560px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            You are rejecting application <span className="font-mono font-semibold">{rejectApp?.id}</span> for{' '}
            <strong>{rejectApp?.applicantName}</strong>. A written decision is required.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Written Decision <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectDecision}
              onChange={(e) => setRejectDecision(e.target.value)}
              rows={5}
              placeholder="Provide a clear written decision explaining the grounds for rejection..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setRejectApp(null)} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={rejectDecision.trim().length < 10 || statusMutation.isPending}
              onClick={() => {
                if (!rejectApp) return
                statusMutation.mutate(
                  { id: rejectApp.id, status: 'REJECTED', note: rejectDecision },
                  {
                    onSuccess: () => {
                      setRejectApp(null)
                      setRejectDecision('')
                      toast.success('Application rejected.')
                    },
                  }
                )
              }}
              className="btn-danger disabled:opacity-50"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>

      {/* Schedule Site Visit Modal */}
      <Modal
        open={!!siteVisitApp}
        onClose={() => setSiteVisitApp(null)}
        title="Schedule Site Visit"
        maxWidth="520px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Scheduling site visit for application{' '}
            <span className="font-mono font-semibold">{siteVisitApp?.id}</span> —{' '}
            <strong>{siteVisitApp?.applicantName}</strong>
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Officer Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={siteVisitOfficer}
              onChange={(e) => setSiteVisitOfficer(e.target.value)}
              placeholder="Enter officer name..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Visit Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={siteVisitDate}
              onChange={(e) => setSiteVisitDate(e.target.value)}
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">Notes</label>
            <textarea
              value={siteVisitNotes}
              onChange={(e) => setSiteVisitNotes(e.target.value)}
              rows={3}
              placeholder="Optional notes..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setSiteVisitApp(null)} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={!siteVisitOfficer.trim() || !siteVisitDate}
              onClick={() => {
                setSiteVisitApp(null)
                toast.success(`Site visit scheduled for ${siteVisitDate}. Officer: ${siteVisitOfficer}.`)
              }}
              className="btn-primary disabled:opacity-50"
            >
              Schedule Visit
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
