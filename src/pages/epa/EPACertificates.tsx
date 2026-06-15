import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO, differenceInDays } from 'date-fns'
import {
  Award,
  CheckCircle,
  Clock,
  XCircle,
  Download,
  RefreshCcw,
  Trash2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import { getEPACertificates } from '@/api/compliance'
import type { EPACertificate } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import DataTable from '@/components/DataTable'

// ── Days until expiry helper ──────────────────────────────────────────────────
function ExpiryCell({ expiryDate }: { expiryDate: string }) {
  const date = parseISO(expiryDate)
  const days = differenceInDays(date, new Date())

  if (days < 0) {
    return (
      <div>
        <p className="text-sm text-earth-700">{format(date, 'dd MMM yyyy')}</p>
        <p className="text-xs font-semibold text-red-600">
          EXPIRED {Math.abs(days)} days ago
        </p>
      </div>
    )
  }

  return (
    <div>
      <p className="text-sm text-earth-700">{format(date, 'dd MMM yyyy')}</p>
      <p
        className={`text-xs font-medium ${
          days <= 30 ? 'text-red-500' : days <= 90 ? 'text-gold-600' : 'text-earth-500'
        }`}
      >
        {days} days remaining
      </p>
    </div>
  )
}

// ── Revoke Flow (confirm + reason modal) ─────────────────────────────────────
function RevokeCertificateFlow({
  cert,
  open,
  onClose,
}: {
  cert: EPACertificate | null
  open: boolean
  onClose: () => void
}) {
  const [step, setStep] = useState<'confirm' | 'reason'>('confirm')
  const [reason, setReason] = useState('')

  React.useEffect(() => {
    if (open) { setStep('confirm'); setReason('') }
  }, [open])

  if (!cert) return null

  return (
    <>
      <ConfirmDialog
        open={open && step === 'confirm'}
        onClose={onClose}
        onConfirm={() => setStep('reason')}
        title="Revoke EPA Certificate"
        description={`You are about to revoke the EPA certificate for ${cert.companyName} (${cert.licenseNumber}). This action cannot be undone. You will be asked to provide a reason.`}
        confirmLabel="Proceed to Revoke"
        variant="danger"
      />

      <Modal
        open={open && step === 'reason'}
        onClose={onClose}
        title="Provide Revocation Reason"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Revoking certificate <span className="font-mono font-semibold">{cert.id}</span> for{' '}
            <strong>{cert.companyName}</strong>. Please provide the reason for revocation.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Revocation Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="Enter reason for revocation..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={onClose} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={reason.trim().length < 10}
              onClick={() => {
                onClose()
                toast.success(`Certificate revoked. Reason recorded.`)
              }}
              className="btn-danger disabled:opacity-50"
            >
              Confirm Revocation
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function EPACertificates() {
  const [revokeOpen, setRevokeOpen] = useState(false)
  const [revokeCert, setRevokeCert] = useState<EPACertificate | null>(null)
  const [renewalCert, setRenewalCert] = useState<EPACertificate | null>(null)

  const { data: certificates = [], isLoading } = useQuery({
    queryKey: ['epaCertificates'],
    queryFn: getEPACertificates,
  })

  const total = certificates.length
  const valid = certificates.filter((c) => c.status === 'VALID').length
  const expired = certificates.filter((c) => c.status === 'EXPIRED').length
  const revoked = certificates.filter((c) => c.status === 'REVOKED').length

  const columns: ColumnDef<EPACertificate, unknown>[] = [
    {
      header: 'Certificate ID',
      accessorKey: 'id',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
          {getValue() as string}
        </span>
      ),
    },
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
        <span className="font-mono text-sm text-earth-700">{getValue() as string}</span>
      ),
    },
    {
      header: 'Issue Date',
      accessorKey: 'issueDate',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">
          {format(parseISO(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      header: 'Expiry Date',
      accessorKey: 'expiryDate',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">
          {format(parseISO(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      header: 'Days Until Expiry',
      id: 'daysUntilExpiry',
      cell: ({ row }) => <ExpiryCell expiryDate={row.original.expiryDate} />,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="certificate" />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => {
        const cert = row.original
        return (
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => toast.success('Certificate PDF downloaded (mock).')}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
            >
              <Download size={12} />
              PDF
            </button>
            <button
              onClick={() => setRenewalCert(cert)}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gold-700 bg-gold-50 border border-gold-200 rounded-lg hover:bg-gold-100 transition-colors"
            >
              <RefreshCcw size={12} />
              Renew
            </button>
            {cert.status !== 'REVOKED' && (
              <button
                onClick={() => { setRevokeCert(cert); setRevokeOpen(true) }}
                className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
              >
                <Trash2 size={12} />
                Revoke
              </button>
            )}
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="EPA Certificates"
        subtitle="Issued environmental compliance certificates"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Issued"
          value={isLoading ? '—' : total}
          icon={<Award size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Valid"
          value={isLoading ? '—' : valid}
          icon={<CheckCircle size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Expired"
          value={isLoading ? '—' : expired}
          icon={<Clock size={18} className="text-gold-600" />}
          badge={expired > 0 ? { text: 'Renewal needed', variant: 'warning' } : undefined}
        />
        <StatCard
          title="Revoked"
          value={isLoading ? '—' : revoked}
          icon={<XCircle size={18} className="text-gold-600" />}
          badge={revoked > 0 ? { text: 'Review required', variant: 'danger' } : undefined}
        />
      </div>

      {/* Table */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={certificates}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* Revoke flow */}
      <RevokeCertificateFlow
        cert={revokeCert}
        open={revokeOpen}
        onClose={() => { setRevokeOpen(false); setRevokeCert(null) }}
      />

      {/* Issue Renewal Confirm */}
      <ConfirmDialog
        open={!!renewalCert}
        onClose={() => setRenewalCert(null)}
        onConfirm={() => {
          setRenewalCert(null)
          toast.success('Renewal certificate issued. Valid for 12 months.')
        }}
        title="Issue Renewal Certificate"
        description={`Issue a renewal EPA certificate to ${renewalCert?.companyName} (${renewalCert?.licenseNumber})? The new certificate will be valid for 12 months from today.`}
        confirmLabel="Issue Renewal"
      />
    </div>
  )
}
