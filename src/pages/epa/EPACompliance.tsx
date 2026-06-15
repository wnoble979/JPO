import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import {
  ClipboardCheck,
  CheckCircle,
  AlertTriangle,
  Clock,
  Flag,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import { getComplianceSubmissions, updateComplianceStatus } from '@/api/compliance'
import type { ComplianceSubmission } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import SideDrawer from '@/components/ui/SideDrawer'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import DataTable from '@/components/DataTable'

// ── Score color helper ────────────────────────────────────────────────────────
function scoreColor(score: number): string {
  if (score >= 80) return 'text-forest-600'
  if (score >= 60) return 'text-gold-600'
  return 'text-red-600'
}

function scoreBgColor(score: number): string {
  if (score >= 80) return 'text-forest-600'
  if (score >= 60) return 'text-gold-700'
  return 'text-red-600'
}

// ── Checklist Result Badge ────────────────────────────────────────────────────
function ResultBadge({ result }: { result: 'COMPLIANT' | 'NON_COMPLIANT' | 'NA' }) {
  if (result === 'COMPLIANT') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-forest-100 text-forest-700">
        Compliant
      </span>
    )
  }
  if (result === 'NON_COMPLIANT') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600">
        Non-Compliant
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-earth-100 text-earth-500">
      N/A
    </span>
  )
}

// ── Compliance Review Drawer ──────────────────────────────────────────────────
function ComplianceDrawer({
  submission,
  open,
  onClose,
  onMarkReviewed,
  onIssueCertificate,
  onFlagForInspection,
  isMutating,
}: {
  submission: ComplianceSubmission | null
  open: boolean
  onClose: () => void
  onMarkReviewed: () => void
  onIssueCertificate: () => void
  onFlagForInspection: () => void
  isMutating: boolean
}) {
  const [certConfirmOpen, setCertConfirmOpen] = useState(false)
  const [flagModalOpen, setFlagModalOpen] = useState(false)
  const [flagNotes, setFlagNotes] = useState('')

  if (!submission) return null

  const compliantCount = submission.items.filter((i) => i.result === 'COMPLIANT').length
  const half = Math.ceil(submission.items.length / 2)
  const col1 = submission.items.slice(0, half)
  const col2 = submission.items.slice(half)

  return (
    <>
      <SideDrawer
        open={open}
        onClose={onClose}
        title={`Compliance Checklist — ${submission.companyName}`}
        width="720px"
        footer={
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={onMarkReviewed}
              disabled={isMutating}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              <CheckCircle size={14} className="inline mr-1" />
              Mark Reviewed
            </button>
            <button
              onClick={() => setCertConfirmOpen(true)}
              disabled={isMutating}
              className="btn-primary text-sm disabled:opacity-50"
            >
              <ClipboardCheck size={14} className="inline mr-1" />
              Issue Certificate
            </button>
            <button
              onClick={() => { setFlagNotes(''); setFlagModalOpen(true) }}
              disabled={isMutating}
              className="btn-danger text-sm disabled:opacity-50"
            >
              <Flag size={14} className="inline mr-1" />
              Flag for Inspection
            </button>
          </div>
        }
      >
        {/* Score summary */}
        <div className="flex items-center gap-6 mb-6 p-5 bg-earth-50 rounded-xl">
          <div>
            <p
              className={`font-display font-bold leading-none ${scoreBgColor(submission.checklistScore)}`}
              style={{ fontSize: '60px' }}
            >
              {submission.checklistScore}%
            </p>
          </div>
          <div>
            <p className="text-earth-700 font-medium">{compliantCount} items compliant / {submission.items.length} total</p>
            <p className="text-xs text-earth-500 mt-1">
              License: <span className="font-mono">{submission.licenseNumber}</span> · Region: {submission.region}
            </p>
            <p className="text-xs text-earth-500">
              Submitted: {format(parseISO(submission.submittedDate), 'dd MMM yyyy')}
            </p>
            <div className="mt-2">
              <StatusBadge status={submission.status} type="compliance" />
            </div>
          </div>
        </div>

        {/* Checklist items — 2 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {[col1, col2].map((col, ci) => (
            <div key={ci} className="space-y-2">
              {col.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 border border-earth-200 rounded-lg bg-white"
                >
                  <p className="text-sm text-earth-800 flex-1 leading-snug">{item.label}</p>
                  <ResultBadge result={item.result} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </SideDrawer>

      {/* Certificate confirm */}
      <ConfirmDialog
        open={certConfirmOpen}
        onClose={() => setCertConfirmOpen(false)}
        onConfirm={() => {
          setCertConfirmOpen(false)
          onIssueCertificate()
        }}
        title="Issue EPA Certificate"
        description={`Issue an environmental compliance certificate to ${submission.companyName}? This action marks the submission as CERTIFIED.`}
        confirmLabel="Issue Certificate"
        loading={isMutating}
      />

      {/* Flag for inspection modal */}
      <Modal
        open={flagModalOpen}
        onClose={() => setFlagModalOpen(false)}
        title="Flag for Inspection"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Flag <strong>{submission.companyName}</strong> for a site inspection. Please provide
            reasons for flagging.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Inspection Notes <span className="text-red-500">*</span>
            </label>
            <textarea
              value={flagNotes}
              onChange={(e) => setFlagNotes(e.target.value)}
              rows={4}
              placeholder="Describe why this submission requires an inspection..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setFlagModalOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={flagNotes.trim().length < 10 || isMutating}
              onClick={() => {
                setFlagModalOpen(false)
                onFlagForInspection()
              }}
              className="btn-danger disabled:opacity-50"
            >
              Flag for Inspection
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function EPACompliance() {
  const queryClient = useQueryClient()

  const [drawerSub, setDrawerSub] = useState<ComplianceSubmission | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const { data: submissions = [], isLoading } = useQuery({
    queryKey: ['complianceSubmissions'],
    queryFn: getComplianceSubmissions,
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ComplianceSubmission['status'] }) =>
      updateComplianceStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complianceSubmissions'] })
    },
  })

  const total = submissions.length
  const pending = submissions.filter((s) => s.status === 'PENDING_REVIEW').length
  const certified = submissions.filter((s) => s.status === 'CERTIFIED').length
  const flagged = submissions.filter((s) => s.status === 'FLAGGED').length

  const columns: ColumnDef<ComplianceSubmission, unknown>[] = [
    {
      header: 'Company Name',
      accessorKey: 'companyName',
      cell: ({ getValue }) => (
        <span className="font-medium text-earth-800">{getValue() as string}</span>
      ),
    },
    {
      header: 'License Number',
      accessorKey: 'licenseNumber',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
          {getValue() as string}
        </span>
      ),
    },
    {
      header: 'Region',
      accessorKey: 'region',
    },
    {
      header: 'Submitted Date',
      accessorKey: 'submittedDate',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">
          {format(parseISO(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      header: 'Checklist Score',
      accessorKey: 'checklistScore',
      cell: ({ getValue }) => {
        const score = getValue() as number
        return (
          <span className={`font-semibold text-sm ${scoreColor(score)}`}>{score}%</span>
        )
      },
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="compliance" />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => (
        <button
          onClick={() => { setDrawerSub(row.original); setDrawerOpen(true) }}
          className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
        >
          <ClipboardCheck size={12} />
          Review Checklist
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Environmental Compliance"
        subtitle="EPA Compliance Review Portal"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Submissions"
          value={isLoading ? '—' : total}
          icon={<ClipboardCheck size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Pending Review"
          value={isLoading ? '—' : pending}
          icon={<Clock size={18} className="text-gold-600" />}
          badge={pending > 0 ? { text: 'Action needed', variant: 'warning' } : undefined}
        />
        <StatCard
          title="Certified"
          value={isLoading ? '—' : certified}
          icon={<CheckCircle size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Flagged for Inspection"
          value={isLoading ? '—' : flagged}
          icon={<AlertTriangle size={18} className="text-gold-600" />}
          badge={flagged > 0 ? { text: 'Requires action', variant: 'danger' } : undefined}
        />
      </div>

      {/* Table */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={submissions}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* Compliance Review Drawer */}
      <ComplianceDrawer
        submission={drawerSub}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        isMutating={statusMutation.isPending}
        onMarkReviewed={() => {
          if (!drawerSub) return
          statusMutation.mutate(
            { id: drawerSub.id, status: 'REVIEWED' },
            {
              onSuccess: () => {
                setDrawerOpen(false)
                toast.success('Submission marked as reviewed.')
              },
            }
          )
        }}
        onIssueCertificate={() => {
          if (!drawerSub) return
          statusMutation.mutate(
            { id: drawerSub.id, status: 'CERTIFIED' },
            {
              onSuccess: () => {
                setDrawerOpen(false)
                toast.success('Certificate issued.')
              },
            }
          )
        }}
        onFlagForInspection={() => {
          if (!drawerSub) return
          statusMutation.mutate(
            { id: drawerSub.id, status: 'FLAGGED' },
            {
              onSuccess: () => {
                setDrawerOpen(false)
                toast.success('Submission flagged for inspection.')
              },
            }
          )
        }}
      />
    </div>
  )
}
