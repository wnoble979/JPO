import React, { useState, useMemo, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { type ColumnDef } from '@tanstack/react-table'
import {
  MoreVertical, Eye, Edit2, MapPin, Newspaper, StickyNote,
  XCircle, Download, CheckCircle, X, ChevronDown,
} from 'lucide-react'

import { getApplications, updateApplicationStatus, addInternalNote } from '@/api/applications'
import type { LicenseApplication, ApplicationStatus } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import DataTable from '@/components/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import SideDrawer from '@/components/ui/SideDrawer'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Modal from '@/components/ui/Modal'
import FilterBar from '@/components/forms/FilterBar'

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_STATUSES: ApplicationStatus[] = [
  'DRAFT', 'SUBMITTED', 'DISTRICT_REVIEW', 'GAZETTE',
  'OBJECTION_PERIOD', 'COMMISSION_REVIEW', 'MINISTER_DECISION',
  'APPROVED', 'REJECTED',
]

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  DISTRICT_REVIEW: 'District Review',
  GAZETTE: 'Gazette',
  OBJECTION_PERIOD: 'Objection Period',
  COMMISSION_REVIEW: 'Commission Review',
  MINISTER_DECISION: 'Minister Decision',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

const GHANA_REGIONS = [
  'Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central',
  'Eastern', 'Greater Accra', 'North East', 'Northern',
  'Oti', 'Savannah', 'Upper East', 'Upper West',
  'Volta', 'Western', 'Western North',
]

const MINERAL_BADGE_COLORS: Record<string, string> = {
  Gold: 'bg-gold-100 text-gold-700',
  Diamond: 'bg-blue-100 text-blue-700',
  Bauxite: 'bg-orange-100 text-orange-700',
  Manganese: 'bg-purple-100 text-purple-700',
  'Iron Ore': 'bg-red-100 text-red-700',
  Chromite: 'bg-green-100 text-green-700',
  Limestone: 'bg-stone-100 text-stone-700',
  'Silica Sand': 'bg-amber-100 text-amber-700',
}

// ─── Status timeline steps ────────────────────────────────────────────────────

const PIPELINE_STEPS: ApplicationStatus[] = [
  'DRAFT', 'SUBMITTED', 'DISTRICT_REVIEW', 'GAZETTE',
  'OBJECTION_PERIOD', 'COMMISSION_REVIEW', 'MINISTER_DECISION',
  'APPROVED',
]

function formatDate(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GH', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function formatDateTime(iso: string): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GH', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function maskPhone(phone: string): string {
  if (phone.length < 5) return phone
  return phone.slice(0, -4).replace(/\d/g, '*') + phone.slice(-4)
}

function maskGhanaCard(card: string): string {
  const parts = card.split('-')
  if (parts.length !== 3) return card
  return `${parts[0]}-XXXXX-${parts[2]}`
}

// ─── Row action dropdown ──────────────────────────────────────────────────────

interface RowActionsProps {
  application: LicenseApplication
  onView: () => void
  onUpdateStatus: () => void
  onScheduleVisit: () => void
  onGazette: () => void
  onAddNote: () => void
  onReject: () => void
}

function RowActions({
  application,
  onView,
  onUpdateStatus,
  onScheduleVisit,
  onGazette,
  onAddNote,
  onReject,
}: RowActionsProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const actions = [
    { label: 'View Full Application', icon: <Eye size={14} />, onClick: onView },
    { label: 'Update Status', icon: <Edit2 size={14} />, onClick: onUpdateStatus },
    { label: 'Schedule Site Visit', icon: <MapPin size={14} />, onClick: onScheduleVisit },
    { label: 'Publish Gazette', icon: <Newspaper size={14} />, onClick: onGazette },
    { label: 'Add Internal Note', icon: <StickyNote size={14} />, onClick: onAddNote },
    { label: 'Reject Application', icon: <XCircle size={14} className="text-red-500" />, onClick: onReject, danger: true },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className="p-1.5 rounded-md hover:bg-earth-100 text-earth-500 hover:text-earth-800 transition-colors"
        aria-label="Row actions"
      >
        <MoreVertical size={16} />
      </button>
      {open && (
        <div className="absolute right-0 top-8 z-30 w-52 bg-white border border-earth-200 rounded-xl shadow-xl py-1 text-sm">
          {actions.map(a => (
            <button
              key={a.label}
              onClick={() => { setOpen(false); a.onClick() }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-earth-50 transition-colors text-left ${a.danger ? 'text-red-600' : 'text-earth-700'}`}
            >
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Drawer sections ──────────────────────────────────────────────────────────

function DrawerSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h4 className="font-display font-bold text-forest-900 text-sm uppercase tracking-wide mb-3 border-b border-earth-100 pb-1">
        {title}
      </h4>
      {children}
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-2 text-sm mb-2">
      <span className="w-36 flex-shrink-0 text-earth-500 font-medium">{label}</span>
      <span className="text-earth-800">{value}</span>
    </div>
  )
}

// ─── Application drawer body ──────────────────────────────────────────────────

function ApplicationDrawerBody({
  application,
  onAddNote,
}: {
  application: LicenseApplication
  onAddNote: (note: string) => void
}) {
  const [noteText, setNoteText] = useState('')
  const [savingNote, setSavingNote] = useState(false)

  const activeStepIndex = PIPELINE_STEPS.indexOf(
    application.status === 'REJECTED' ? 'APPROVED' : application.status,
  )

  function handleSaveNote() {
    if (!noteText.trim()) return
    setSavingNote(true)
    onAddNote(noteText.trim())
    setNoteText('')
    setSavingNote(false)
  }

  return (
    <div className="space-y-0">
      {/* 1. Applicant Profile */}
      <DrawerSection title="Applicant Profile">
        <InfoRow label="Full Name" value={<span className="font-semibold">{application.applicantName}</span>} />
        <InfoRow label="Phone" value={<span className="font-mono text-sm">{maskPhone(application.applicantPhone)}</span>} />
        <InfoRow label="Ghana Card" value={<span className="font-mono text-sm">{maskGhanaCard(application.applicantGhanaCard)}</span>} />
      </DrawerSection>

      {/* 2. Land Details */}
      <DrawerSection title="Land Details">
        <InfoRow label="Region" value={application.region} />
        <InfoRow label="District" value={application.district} />
        <InfoRow
          label="GPS Coordinates"
          value={
            <span className="font-mono text-sm">
              Lat: {application.gpsCoordinates.lat.toFixed(4)}, Lng: {application.gpsCoordinates.lng.toFixed(4)}
            </span>
          }
        />
        <InfoRow label="Area" value={`${application.areaAcres} acres`} />
      </DrawerSection>

      {/* 3. Documents */}
      <DrawerSection title="Documents">
        {application.documents.length === 0 ? (
          <p className="text-sm text-earth-400 italic">No documents uploaded.</p>
        ) : (
          <ul className="space-y-2">
            {application.documents.map((doc, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <Download size={13} className="text-earth-400 flex-shrink-0" />
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline truncate"
                >
                  {doc.name}
                </a>
                <span className="text-xs text-earth-400 uppercase ml-auto flex-shrink-0">{doc.type}</span>
              </li>
            ))}
          </ul>
        )}
      </DrawerSection>

      {/* 4. Mineral & Proposed Start */}
      <DrawerSection title="Mining Details">
        <InfoRow
          label="Mineral Type"
          value={
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${MINERAL_BADGE_COLORS[application.mineralType] ?? 'bg-earth-100 text-earth-600'}`}>
              {application.mineralType}
            </span>
          }
        />
        <InfoRow label="Proposed Start" value={formatDate(application.proposedStartDate)} />
        {application.gazettePublishedAt && (
          <InfoRow label="Gazette Date" value={formatDate(application.gazettePublishedAt)} />
        )}
        {application.objectionDeadline && (
          <InfoRow label="Objection Deadline" value={formatDate(application.objectionDeadline)} />
        )}
      </DrawerSection>

      {/* 5. Guarantors */}
      <DrawerSection title="Guarantors">
        {[application.guarantor1, application.guarantor2].map((g, i) => (
          <div key={i} className="mb-3 pl-3 border-l-2 border-gold-300">
            <p className="text-sm font-semibold text-forest-900">{g.name} <span className="text-earth-400 font-normal text-xs">(G{i + 1})</span></p>
            <p className="text-xs text-earth-500 font-mono mt-0.5">{maskPhone(g.phone)}</p>
            <p className="text-xs text-earth-500 font-mono">{maskGhanaCard(g.ghanaCard)}</p>
          </div>
        ))}
      </DrawerSection>

      {/* 6. Environmental Pledge */}
      <DrawerSection title="Environmental Pledge">
        {application.environmentalPledge ? (
          <span className="inline-flex items-center gap-1.5 bg-forest-100 text-forest-700 text-sm font-medium px-3 py-1 rounded-full">
            <CheckCircle size={14} />
            Pledge Signed
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 text-sm font-medium px-3 py-1 rounded-full">
            <X size={14} />
            Pledge Not Signed
          </span>
        )}
      </DrawerSection>

      {/* 7. Status Timeline */}
      <DrawerSection title="Status Timeline">
        <ol className="space-y-4">
          {PIPELINE_STEPS.map((step, idx) => {
            const historyEntry = application.statusHistory.find(h => h.status === step)
            const isPast = idx < activeStepIndex
            const isActive = application.status === step || (application.status === 'REJECTED' && step === 'APPROVED')
            const isFuture = !isPast && !isActive && application.status !== 'REJECTED'

            let dotClass = 'bg-earth-200 border-earth-200'
            if (isActive && application.status !== 'REJECTED') dotClass = 'bg-gold-500 border-gold-500'
            if (isPast) dotClass = 'bg-forest-500 border-forest-500'

            return (
              <li key={step} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className={`w-3 h-3 rounded-full border-2 flex-shrink-0 mt-0.5 ${dotClass}`} />
                  {idx < PIPELINE_STEPS.length - 1 && (
                    <div className={`w-0.5 flex-1 mt-1 ${isPast ? 'bg-forest-300' : 'bg-earth-200'}`} style={{ minHeight: 16 }} />
                  )}
                </div>
                <div className="pb-2 flex-1">
                  <p className={`text-sm font-semibold ${isFuture ? 'text-earth-300' : isPast ? 'text-forest-800' : 'text-gold-700'}`}>
                    {STATUS_LABELS[step]}
                  </p>
                  {historyEntry && (
                    <>
                      <p className="text-xs text-earth-500 mt-0.5">
                        {historyEntry.actor} · {formatDateTime(historyEntry.timestamp)}
                      </p>
                      {historyEntry.note && (
                        <p className="text-xs text-earth-600 mt-1 italic">"{historyEntry.note}"</p>
                      )}
                    </>
                  )}
                  {application.status === 'REJECTED' && step === 'APPROVED' && (
                    <div className="mt-1">
                      {application.statusHistory.filter(h => h.status === 'REJECTED').map((h, i) => (
                        <div key={i}>
                          <p className="text-xs text-red-500 font-semibold">REJECTED</p>
                          <p className="text-xs text-earth-500">{h.actor} · {formatDateTime(h.timestamp)}</p>
                          {h.note && <p className="text-xs text-red-500 italic mt-0.5">"{h.note}"</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      </DrawerSection>

      {/* 8. Internal Notes */}
      <DrawerSection title="Internal Notes">
        {application.internalNotes.length === 0 ? (
          <p className="text-sm text-earth-400 italic mb-3">No internal notes yet.</p>
        ) : (
          <div className="space-y-3 mb-4">
            {application.internalNotes.map((note, i) => (
              <div key={i} className="bg-earth-50 rounded-lg p-3 border border-earth-100">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-forest-800">{note.author}</span>
                  <span className="text-xs text-earth-400">{formatDateTime(note.createdAt)}</span>
                </div>
                <p className="text-sm text-earth-700">{note.note}</p>
              </div>
            ))}
          </div>
        )}

        {/* Add note form */}
        <div className="mt-2">
          <textarea
            value={noteText}
            onChange={e => setNoteText(e.target.value)}
            rows={3}
            placeholder="Write an internal note..."
            className="w-full text-sm border border-earth-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none text-earth-800 placeholder-earth-400"
          />
          <button
            onClick={handleSaveNote}
            disabled={!noteText.trim() || savingNote}
            className="mt-2 btn-primary text-sm py-1.5 disabled:opacity-50"
          >
            Save Note
          </button>
        </div>
      </DrawerSection>
    </div>
  )
}

// ─── Update Status Modal ──────────────────────────────────────────────────────

function UpdateStatusModal({
  open,
  onClose,
  applicationId,
  currentStatus,
  onConfirm,
  loading,
}: {
  open: boolean
  onClose: () => void
  applicationId: string
  currentStatus: ApplicationStatus
  onConfirm: (newStatus: ApplicationStatus, reason: string) => void
  loading: boolean
}) {
  const [newStatus, setNewStatus] = useState<ApplicationStatus>(currentStatus)
  const [reason, setReason] = useState('')

  React.useEffect(() => {
    if (open) { setNewStatus(currentStatus); setReason('') }
  }, [open, currentStatus])

  return (
    <Modal open={open} onClose={onClose} title={`Update Status — ${applicationId}`}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">New Status</label>
          <select
            value={newStatus}
            onChange={e => setNewStatus(e.target.value as ApplicationStatus)}
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            {ALL_STATUSES.filter(s => s !== 'REJECTED').map(s => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Reason / Note</label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={3}
            placeholder="Optional note for the status change..."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} disabled={loading} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={() => onConfirm(newStatus, reason)}
            disabled={loading || newStatus === currentStatus}
            className="btn-primary text-sm disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <span className="w-3 h-3 border-2 border-forest-900/30 border-t-forest-900 rounded-full animate-spin" />}
            Update Status
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Schedule Visit Modal ─────────────────────────────────────────────────────

function ScheduleVisitModal({
  open,
  onClose,
  applicationId,
}: {
  open: boolean
  onClose: () => void
  applicationId: string
}) {
  const [officerName, setOfficerName] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [notes, setNotes] = useState('')

  function handleSubmit() {
    // In a real app this would call an API
    onClose()
    setOfficerName(''); setScheduledDate(''); setNotes('')
  }

  return (
    <Modal open={open} onClose={onClose} title={`Schedule Site Visit — ${applicationId}`}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Officer Name</label>
          <input
            value={officerName}
            onChange={e => setOfficerName(e.target.value)}
            placeholder="e.g. Officer Mensah K."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Scheduled Date</label>
          <input
            type="date"
            value={scheduledDate}
            onChange={e => setScheduledDate(e.target.value)}
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="Visit notes or instructions..."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!officerName || !scheduledDate}
            className="btn-primary text-sm disabled:opacity-50"
          >
            Schedule Visit
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Reject Modal ─────────────────────────────────────────────────────────────

function RejectModal({
  open,
  onClose,
  applicationId,
  onConfirm,
  loading,
}: {
  open: boolean
  onClose: () => void
  applicationId: string
  onConfirm: (reason: string) => void
  loading: boolean
}) {
  const [reason, setReason] = useState('')

  React.useEffect(() => { if (open) setReason('') }, [open])

  return (
    <Modal open={open} onClose={onClose} title={`Reject Application — ${applicationId}`}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 bg-red-50 rounded-lg p-3">
          <XCircle size={18} className="text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">
            This action will permanently mark the application as <strong>Rejected</strong>. The applicant will be notified.
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">
            Rejection Reason <span className="text-red-500">*</span>
          </label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={4}
            placeholder="Provide a clear reason for rejection..."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-red-400 resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} disabled={loading} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={loading || !reason.trim()}
            className="btn-danger text-sm disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Confirm Rejection
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Add Note Modal ───────────────────────────────────────────────────────────

function AddNoteModal({
  open,
  onClose,
  applicationId,
  onConfirm,
  loading,
}: {
  open: boolean
  onClose: () => void
  applicationId: string
  onConfirm: (note: string) => void
  loading: boolean
}) {
  const [note, setNote] = useState('')
  React.useEffect(() => { if (open) setNote('') }, [open])

  return (
    <Modal open={open} onClose={onClose} title={`Add Note — ${applicationId}`}>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-earth-700 mb-1">Internal Note</label>
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={5}
            placeholder="Write your note here..."
            className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
          />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} disabled={loading} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={() => onConfirm(note)}
            disabled={loading || !note.trim()}
            className="btn-primary text-sm disabled:opacity-50 flex items-center gap-2"
          >
            {loading && <span className="w-3 h-3 border-2 border-forest-900/30 border-t-forest-900 rounded-full animate-spin" />}
            Save Note
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Main page component ──────────────────────────────────────────────────────

interface Filters {
  status: ApplicationStatus | ''
  region: string
  search: string
  dateFrom: string
  dateTo: string
}

interface ConfirmGazetteDialog {
  open: boolean
  applicationId: string
}

interface UpdateStatusDialog {
  open: boolean
  applicationId: string
  currentStatus: ApplicationStatus
}

interface RejectDialog {
  open: boolean
  applicationId: string
}

interface AddNoteDialog {
  open: boolean
  applicationId: string
}

interface ScheduleVisitDialog {
  open: boolean
  applicationId: string
}

export default function ApplicationPipeline() {
  const queryClient = useQueryClient()

  // ── State ──────────────────────────────────────────────────────────────────
  const [selectedApplication, setSelectedApplication] = useState<LicenseApplication | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [filters, setFilters] = useState<Filters>({ status: '', region: '', search: '', dateFrom: '', dateTo: '' })
  const [pendingFilters, setPendingFilters] = useState<Filters>({ status: '', region: '', search: '', dateFrom: '', dateTo: '' })

  const [gazetteDialog, setGazetteDialog] = useState<ConfirmGazetteDialog>({ open: false, applicationId: '' })
  const [updateStatusDialog, setUpdateStatusDialog] = useState<UpdateStatusDialog>({ open: false, applicationId: '', currentStatus: 'SUBMITTED' })
  const [rejectDialog, setRejectDialog] = useState<RejectDialog>({ open: false, applicationId: '' })
  const [addNoteDialog, setAddNoteDialog] = useState<AddNoteDialog>({ open: false, applicationId: '' })
  const [scheduleVisitDialog, setScheduleVisitDialog] = useState<ScheduleVisitDialog>({ open: false, applicationId: '' })

  // ── Data ───────────────────────────────────────────────────────────────────
  const { data: allApplications = [], isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => getApplications(),
  })

  const filteredApplications = useMemo(() => {
    let result = [...allApplications]
    if (filters.status) result = result.filter(a => a.status === filters.status)
    if (filters.region) result = result.filter(a => a.region === filters.region)
    if (filters.search) {
      const q = filters.search.toLowerCase()
      result = result.filter(a =>
        a.applicantName.toLowerCase().includes(q) || a.id.toLowerCase().includes(q),
      )
    }
    if (filters.dateFrom) result = result.filter(a => a.submittedAt >= filters.dateFrom)
    if (filters.dateTo)   result = result.filter(a => a.submittedAt <= filters.dateTo + 'T23:59:59Z')
    return result
  }, [allApplications, filters])

  // ── Mutations ──────────────────────────────────────────────────────────────
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ApplicationStatus; note: string }) =>
      updateApplicationStatus(id, status, note, 'Admin User'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      setUpdateStatusDialog({ open: false, applicationId: '', currentStatus: 'SUBMITTED' })
      if (selectedApplication) {
        // refresh drawer data from cache on next cycle
        setTimeout(() => {
          const updated = queryClient.getQueryData<LicenseApplication[]>(['applications'])
          if (updated) {
            const fresh = updated.find(a => a.id === selectedApplication.id)
            if (fresh) setSelectedApplication(fresh)
          }
        }, 100)
      }
    },
  })

  const gazettePublishMutation = useMutation({
    mutationFn: (id: string) =>
      updateApplicationStatus(id, 'GAZETTE', 'Published in Ghana Gazette', 'Admin User'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      setGazetteDialog({ open: false, applicationId: '' })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      updateApplicationStatus(id, 'REJECTED', reason, 'Admin User'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      setRejectDialog({ open: false, applicationId: '' })
    },
  })

  const addNoteMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      addInternalNote(id, note, 'Admin User'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
      setAddNoteDialog({ open: false, applicationId: '' })
    },
  })

  // ── Helpers to open dialogs ────────────────────────────────────────────────
  function openDrawer(app: LicenseApplication) {
    setSelectedApplication(app)
    setDrawerOpen(true)
  }

  function openUpdateStatus(app: LicenseApplication) {
    setUpdateStatusDialog({ open: true, applicationId: app.id, currentStatus: app.status })
  }

  function openGazette(app: LicenseApplication) {
    setGazetteDialog({ open: true, applicationId: app.id })
  }

  function openAddNote(app: LicenseApplication) {
    setAddNoteDialog({ open: true, applicationId: app.id })
  }

  function openReject(app: LicenseApplication) {
    setRejectDialog({ open: true, applicationId: app.id })
  }

  function openScheduleVisit(app: LicenseApplication) {
    setScheduleVisitDialog({ open: true, applicationId: app.id })
  }

  function handleAddNoteFromDrawer(note: string) {
    if (!selectedApplication) return
    addInternalNote(selectedApplication.id, note, 'Admin User').then(() => {
      queryClient.invalidateQueries({ queryKey: ['applications'] })
    })
  }

  // ── Column definitions ─────────────────────────────────────────────────────
  const columns = useMemo<ColumnDef<LicenseApplication, unknown>[]>(() => [
    {
      id: 'id',
      accessorKey: 'id',
      header: 'Application ID',
      size: 160,
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-0.5 rounded">
          {getValue() as string}
        </span>
      ),
    },
    {
      id: 'applicantName',
      accessorKey: 'applicantName',
      header: 'Applicant Name',
      size: 200,
      cell: ({ getValue }) => (
        <span className="font-medium text-forest-900 text-sm">{getValue() as string}</span>
      ),
    },
    {
      id: 'location',
      header: 'Location',
      size: 180,
      cell: ({ row }) => (
        <span className="text-sm text-earth-600">
          {row.original.region} / {row.original.district}
        </span>
      ),
    },
    {
      id: 'mineralType',
      accessorKey: 'mineralType',
      header: 'Mineral',
      size: 120,
      cell: ({ getValue }) => {
        const m = getValue() as string
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${MINERAL_BADGE_COLORS[m] ?? 'bg-earth-100 text-earth-600'}`}>
            {m}
          </span>
        )
      },
    },
    {
      id: 'submittedAt',
      accessorKey: 'submittedAt',
      header: 'Submitted',
      size: 120,
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-600">{formatDate(getValue() as string)}</span>
      ),
    },
    {
      id: 'status',
      accessorKey: 'status',
      header: 'Status',
      size: 160,
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="application" />,
    },
    {
      id: 'daysWaiting',
      accessorKey: 'daysWaiting',
      header: 'Days Waiting',
      size: 110,
      cell: ({ getValue }) => {
        const d = getValue() as number
        return (
          <span className={`text-sm font-medium ${d > 14 ? 'text-red-600 font-semibold' : 'text-earth-600'}`}>
            {d}d
          </span>
        )
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      size: 80,
      enableSorting: false,
      cell: ({ row }) => (
        <RowActions
          application={row.original}
          onView={() => openDrawer(row.original)}
          onUpdateStatus={() => openUpdateStatus(row.original)}
          onScheduleVisit={() => openScheduleVisit(row.original)}
          onGazette={() => openGazette(row.original)}
          onAddNote={() => openAddNote(row.original)}
          onReject={() => openReject(row.original)}
        />
      ),
    },
  ], [])

  // ── Drawer footer ──────────────────────────────────────────────────────────
  const drawerFooter = selectedApplication ? (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        onClick={() => openUpdateStatus(selectedApplication)}
        className="btn-primary text-sm"
      >
        Update Status
      </button>
      {selectedApplication.status !== 'GAZETTE' && selectedApplication.status !== 'APPROVED' && selectedApplication.status !== 'REJECTED' && (
        <button
          onClick={() => openGazette(selectedApplication)}
          className="btn-secondary text-sm"
        >
          Publish Gazette
        </button>
      )}
      {selectedApplication.status !== 'REJECTED' && selectedApplication.status !== 'APPROVED' && (
        <button
          onClick={() => openReject(selectedApplication)}
          className="btn-danger text-sm"
        >
          Reject
        </button>
      )}
    </div>
  ) : undefined

  return (
    <div className="space-y-6">
      {/* Page header */}
      <PageHeader
        title="Application Pipeline"
        subtitle={`${filteredApplications.length} application${filteredApplications.length !== 1 ? 's' : ''} ${filters.status || filters.region || filters.search ? '(filtered)' : 'total'}`}
      />

      {/* ── Filter bar ──────────────────────────────────────────────────────── */}
      <FilterBar
        onApply={() => setFilters({ ...pendingFilters })}
        onClear={() => {
          const cleared: Filters = { status: '', region: '', search: '', dateFrom: '', dateTo: '' }
          setPendingFilters(cleared)
          setFilters(cleared)
        }}
      >
        {/* Status dropdown */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-earth-500 uppercase tracking-wide">Status</label>
          <div className="relative">
            <select
              value={pendingFilters.status}
              onChange={e => setPendingFilters(prev => ({ ...prev, status: e.target.value as ApplicationStatus | '' }))}
              className="appearance-none pl-3 pr-8 py-2 text-sm border border-earth-200 rounded-lg text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 bg-white cursor-pointer"
            >
              <option value="">All Statuses</option>
              {ALL_STATUSES.map(s => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none" />
          </div>
        </div>

        {/* Region dropdown */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-earth-500 uppercase tracking-wide">Region</label>
          <div className="relative">
            <select
              value={pendingFilters.region}
              onChange={e => setPendingFilters(prev => ({ ...prev, region: e.target.value }))}
              className="appearance-none pl-3 pr-8 py-2 text-sm border border-earth-200 rounded-lg text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 bg-white cursor-pointer"
            >
              <option value="">All Regions</option>
              {GHANA_REGIONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none" />
          </div>
        </div>

        {/* Date from */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-earth-500 uppercase tracking-wide">From</label>
          <input
            type="date"
            value={pendingFilters.dateFrom}
            onChange={e => setPendingFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
            className="px-3 py-2 text-sm border border-earth-200 rounded-lg text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>

        {/* Date to */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-earth-500 uppercase tracking-wide">To</label>
          <input
            type="date"
            value={pendingFilters.dateTo}
            onChange={e => setPendingFilters(prev => ({ ...prev, dateTo: e.target.value }))}
            className="px-3 py-2 text-sm border border-earth-200 rounded-lg text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>

        {/* Search */}
        <div className="flex flex-col gap-1 flex-1 min-w-48">
          <label className="text-xs font-medium text-earth-500 uppercase tracking-wide">Search</label>
          <input
            type="text"
            value={pendingFilters.search}
            onChange={e => setPendingFilters(prev => ({ ...prev, search: e.target.value }))}
            placeholder="Search by name or Application ID..."
            className="px-3 py-2 text-sm border border-earth-200 rounded-lg text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
      </FilterBar>

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={filteredApplications}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* ── Application Side Drawer ─────────────────────────────────────────── */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={selectedApplication ? `Application ${selectedApplication.id}` : 'Application'}
        footer={drawerFooter}
        width="640px"
      >
        {selectedApplication && (
          <ApplicationDrawerBody
            application={selectedApplication}
            onAddNote={handleAddNoteFromDrawer}
          />
        )}
      </SideDrawer>

      {/* ── Update Status Modal ─────────────────────────────────────────────── */}
      <UpdateStatusModal
        open={updateStatusDialog.open}
        onClose={() => setUpdateStatusDialog(d => ({ ...d, open: false }))}
        applicationId={updateStatusDialog.applicationId}
        currentStatus={updateStatusDialog.currentStatus}
        onConfirm={(newStatus, reason) =>
          updateStatusMutation.mutate({ id: updateStatusDialog.applicationId, status: newStatus, note: reason })
        }
        loading={updateStatusMutation.isPending}
      />

      {/* ── Gazette Confirm Dialog ──────────────────────────────────────────── */}
      <ConfirmDialog
        open={gazetteDialog.open}
        onClose={() => setGazetteDialog({ open: false, applicationId: '' })}
        onConfirm={() => gazettePublishMutation.mutate(gazetteDialog.applicationId)}
        title="Publish Gazette Notice"
        description={`Are you sure you want to publish the gazette notice for application ${gazetteDialog.applicationId}? This will start the 21-day objection period and cannot be undone.`}
        confirmLabel="Publish Gazette"
        loading={gazettePublishMutation.isPending}
      />

      {/* ── Reject Modal ────────────────────────────────────────────────────── */}
      <RejectModal
        open={rejectDialog.open}
        onClose={() => setRejectDialog({ open: false, applicationId: '' })}
        applicationId={rejectDialog.applicationId}
        onConfirm={reason => rejectMutation.mutate({ id: rejectDialog.applicationId, reason })}
        loading={rejectMutation.isPending}
      />

      {/* ── Add Note Modal ──────────────────────────────────────────────────── */}
      <AddNoteModal
        open={addNoteDialog.open}
        onClose={() => setAddNoteDialog({ open: false, applicationId: '' })}
        applicationId={addNoteDialog.applicationId}
        onConfirm={note => addNoteMutation.mutate({ id: addNoteDialog.applicationId, note })}
        loading={addNoteMutation.isPending}
      />

      {/* ── Schedule Visit Modal ────────────────────────────────────────────── */}
      <ScheduleVisitModal
        open={scheduleVisitDialog.open}
        onClose={() => setScheduleVisitDialog({ open: false, applicationId: '' })}
        applicationId={scheduleVisitDialog.applicationId}
      />
    </div>
  )
}
