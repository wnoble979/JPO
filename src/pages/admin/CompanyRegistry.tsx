import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { format, differenceInDays } from 'date-fns'
import {
  LayoutGrid,
  List,
  Star,
  CheckCircle,
  XCircle,
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  Briefcase,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { getCompanies, updateCompany } from '@/api/companies'
import type { MiningCompany } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import StatusBadge from '@/components/ui/StatusBadge'
import SideDrawer from '@/components/ui/SideDrawer'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Modal from '@/components/ui/Modal'
import DataTable from '@/components/DataTable'
import EmptyState from '@/components/ui/EmptyState'
import { SkeletonBlock } from '@/components/ui/LoadingSkeleton'
import type { ColumnDef } from '@tanstack/react-table'

// ── Star Rating display ───────────────────────────────────────────────────────
function StarRating({ rating }: { rating: number }) {
  const full = Math.round(rating)
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={13}
          className={i < full ? 'text-gold-500 fill-gold-500' : 'text-earth-300'}
        />
      ))}
      <span className="ml-1 text-xs text-earth-500">{rating.toFixed(1)}</span>
    </span>
  )
}

// ── Company initials avatar ───────────────────────────────────────────────────
function CompanyAvatar({ name }: { name: string }) {
  const initials = name.slice(0, 2).toUpperCase()
  return (
    <div
      className="w-12 h-12 rounded-full bg-gold-500 flex items-center justify-center flex-shrink-0"
      aria-hidden="true"
    >
      <span className="font-display font-bold text-forest-900 text-sm">{initials}</span>
    </div>
  )
}

// ── Document checklist labels ─────────────────────────────────────────────────
const DOCUMENT_LABELS: Record<keyof MiningCompany['documents'], string> = {
  registrationCertificate: 'Registration Certificate',
  epaPermit: 'EPA Permit',
  mineralsCommissionLicence: 'Minerals Commission Licence',
  equipmentProof: 'Equipment Proof of Ownership',
  insuranceCertificate: 'Insurance Certificate',
}

export default function CompanyRegistry() {
  const queryClient = useQueryClient()

  // ── UI state ───────────────────────────────────────────────────────────────
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
  const [filter, setFilter] = useState('')
  const [selectedCompany, setSelectedCompany] = useState<MiningCompany | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [pendingQueueExpanded, setPendingQueueExpanded] = useState(true)

  // ── Dialog/modal state ─────────────────────────────────────────────────────
  const [suspendConfirmOpen, setSuspendConfirmOpen] = useState(false)
  const [suspendReason, setSuspendReason] = useState('')
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  // ── Data ───────────────────────────────────────────────────────────────────
  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: getCompanies,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<MiningCompany> }) =>
      updateCompany(id, updates),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      // Keep drawer in sync with updated data
      setSelectedCompany(updated)
    },
  })

  // ── Derived lists ──────────────────────────────────────────────────────────
  const pendingCompanies = useMemo(
    () => companies.filter((c) => c.status === 'PENDING_VERIFICATION'),
    [companies]
  )

  const filteredCompanies = useMemo(() => {
    if (!filter.trim()) return companies
    const q = filter.toLowerCase()
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.registrationNumber.toLowerCase().includes(q) ||
        c.contactEmail.toLowerCase().includes(q)
    )
  }, [companies, filter])

  // ── Handlers ───────────────────────────────────────────────────────────────
  const openDrawer = (company: MiningCompany) => {
    setSelectedCompany(company)
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    setDrawerOpen(false)
  }

  const handleApproveVerification = () => {
    if (!selectedCompany) return
    const tier = selectedCompany.rating >= 4 ? 'TIER_1_GOLD' : 'TIER_2_VERIFIED'
    updateMutation.mutate(
      { id: selectedCompany.id, updates: { isVerified: true, status: 'ACTIVE', tier } },
      {
        onSuccess: () => toast.success(`${selectedCompany.name} approved and set to ${tier === 'TIER_1_GOLD' ? 'Tier 1 Gold' : 'Tier 2 Verified'}.`),
      }
    )
  }

  const handleRejectSubmit = () => {
    if (!selectedCompany || rejectReason.trim().length < 5) return
    updateMutation.mutate(
      { id: selectedCompany.id, updates: { status: 'ACTIVE' } },
      {
        onSuccess: () => {
          setRejectModalOpen(false)
          setRejectReason('')
          toast.success('Verification rejected. Company notified.')
        },
      }
    )
  }

  const handleSuspendConfirm = () => {
    if (!selectedCompany) return
    updateMutation.mutate(
      { id: selectedCompany.id, updates: { status: 'SUSPENDED' } },
      {
        onSuccess: () => {
          setSuspendConfirmOpen(false)
          setSuspendReason('')
          toast.success(`${selectedCompany.name} has been suspended.`)
        },
      }
    )
  }

  const handleReactivate = () => {
    if (!selectedCompany) return
    updateMutation.mutate(
      { id: selectedCompany.id, updates: { status: 'ACTIVE' } },
      {
        onSuccess: () => toast.success(`${selectedCompany.name} reactivated.`),
      }
    )
  }

  const handleDowngrade = () => {
    if (!selectedCompany) return
    updateMutation.mutate(
      { id: selectedCompany.id, updates: { tier: 'TIER_2_VERIFIED' } },
      {
        onSuccess: () => toast.success(`${selectedCompany.name} downgraded to Tier 2.`),
      }
    )
  }

  // ── Table columns ──────────────────────────────────────────────────────────
  const columns: ColumnDef<MiningCompany, unknown>[] = [
    {
      accessorKey: 'name',
      header: 'Company Name',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <CompanyAvatar name={row.original.name} />
          <div>
            <p className="font-medium text-forest-900 text-sm">{row.original.name}</p>
            <p className="text-xs text-earth-500 font-mono">{row.original.registrationNumber}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'tier',
      header: 'Tier',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="company" />,
    },
    {
      accessorKey: 'rating',
      header: 'Rating',
      cell: ({ getValue }) => <StarRating rating={getValue() as number} />,
    },
    {
      accessorKey: 'isVerified',
      header: 'Verified',
      cell: ({ getValue }) =>
        getValue() ? (
          <CheckCircle size={16} className="text-forest-500" />
        ) : (
          <XCircle size={16} className="text-red-400" />
        ),
    },
    {
      accessorKey: 'activeDeployments',
      header: 'Active Deployments',
      cell: ({ getValue }) => (
        <span className="text-earth-800 text-sm">{getValue() as number}</span>
      ),
    },
    {
      accessorKey: 'pendingDocuments',
      header: 'Pending Docs',
      cell: ({ getValue }) => {
        const v = getValue() as number
        return (
          <span
            className={`text-sm font-medium ${v > 0 ? 'text-red-500' : 'text-forest-600'}`}
          >
            {v}
          </span>
        )
      },
    },
    {
      accessorKey: 'joinedDate',
      header: 'Joined Date',
      cell: ({ getValue }) => (
        <span className="text-earth-600 text-sm">
          {format(new Date(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={() => openDrawer(row.original)}
          className="btn-secondary text-xs px-3 py-1.5"
        >
          View Details
        </button>
      ),
    },
  ]

  // ── Tier calculator ────────────────────────────────────────────────────────
  function TierCalculator({ company }: { company: MiningCompany }) {
    const ratingPts = Math.round(company.rating * 10)
    const deployPts = company.activeDeployments * 5
    const total = ratingPts + deployPts
    return (
      <div className="bg-gold-50 border border-gold-200 rounded-xl p-4">
        <h4 className="font-display font-bold text-forest-900 text-sm mb-3">Tier Score Calculator</h4>
        <div className="flex items-center gap-2 flex-wrap text-sm text-earth-800">
          <span className="bg-white border border-earth-200 px-3 py-1.5 rounded-lg font-medium">
            Rating ({company.rating.toFixed(1)}) × 10 = <strong>{ratingPts}</strong>
          </span>
          <span className="text-earth-400 font-bold">+</span>
          <span className="bg-white border border-earth-200 px-3 py-1.5 rounded-lg font-medium">
            Deployments ({company.activeDeployments}) × 5 = <strong>{deployPts}</strong>
          </span>
          <span className="text-earth-400 font-bold">=</span>
          <span className="bg-forest-800 text-gold-300 px-3 py-1.5 rounded-lg font-bold">
            Total Score: {total}
          </span>
        </div>
      </div>
    )
  }

  // ── Drawer footer ──────────────────────────────────────────────────────────
  function DrawerFooter() {
    if (!selectedCompany) return null
    const { status, isVerified } = selectedCompany

    if (status === 'PENDING_VERIFICATION') {
      return (
        <div className="flex items-center gap-3">
          <button
            onClick={handleApproveVerification}
            disabled={updateMutation.isPending}
            className="btn-primary disabled:opacity-50"
          >
            Approve Verification
          </button>
          <button
            onClick={() => setRejectModalOpen(true)}
            disabled={updateMutation.isPending}
            className="btn-danger disabled:opacity-50"
          >
            Reject Verification
          </button>
        </div>
      )
    }

    if (status === 'SUSPENDED') {
      return (
        <div className="flex items-center gap-3">
          <button
            onClick={handleReactivate}
            disabled={updateMutation.isPending}
            className="btn-primary disabled:opacity-50"
          >
            Reactivate Company
          </button>
        </div>
      )
    }

    if (isVerified && status === 'ACTIVE') {
      return (
        <div className="flex items-center gap-3">
          <button
            onClick={handleDowngrade}
            disabled={updateMutation.isPending || selectedCompany.tier === 'TIER_2_VERIFIED'}
            className="btn-secondary disabled:opacity-50"
          >
            Downgrade Tier
          </button>
          <button
            onClick={() => setSuspendConfirmOpen(true)}
            disabled={updateMutation.isPending}
            className="btn-danger disabled:opacity-50"
          >
            Suspend Company
          </button>
        </div>
      )
    }

    return null
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Registry"
        subtitle="Manage mining company verifications, tiers, and deployment records"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-forest-800 text-gold-300'
                  : 'bg-white border border-earth-200 text-earth-500 hover:bg-earth-50'
              }`}
              title="Grid view"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-forest-800 text-gold-300'
                  : 'bg-white border border-earth-200 text-earth-500 hover:bg-earth-50'
              }`}
              title="Table view"
            >
              <List size={18} />
            </button>
          </div>
        }
      />

      {/* ── Pending Verification Queue ──────────────────────────────────────── */}
      {pendingCompanies.length > 0 && (
        <div className="border border-gold-500 bg-gold-100 rounded-xl overflow-hidden">
          <button
            onClick={() => setPendingQueueExpanded((v) => !v)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gold-200 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-gold-700" />
              <h2 className="font-display font-bold text-gold-800 text-base">
                Pending Verification Queue ({pendingCompanies.length}{' '}
                {pendingCompanies.length === 1 ? 'company' : 'companies'})
              </h2>
            </div>
            {pendingQueueExpanded ? (
              <ChevronUp size={18} className="text-gold-700" />
            ) : (
              <ChevronDown size={18} className="text-gold-700" />
            )}
          </button>

          {pendingQueueExpanded && (
            <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pendingCompanies.map((c) => {
                const daysSince = differenceInDays(new Date(), new Date(c.joinedDate))
                return (
                  <div
                    key={c.id}
                    className="bg-white border border-gold-200 rounded-xl p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <CompanyAvatar name={c.name} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-forest-900 text-sm truncate">{c.name}</p>
                        <p className="text-xs text-earth-500">
                          Joined {daysSince} {daysSince === 1 ? 'day' : 'days'} ago
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-earth-600">
                        <span className="font-medium text-red-500">{c.pendingDocuments}</span> pending docs
                      </span>
                      <button
                        onClick={() => openDrawer(c)}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Search bar ─────────────────────────────────────────────────────── */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-earth-400" />
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Search companies..."
          className="w-full border border-earth-200 rounded-lg pl-9 pr-4 py-2 text-sm text-earth-800 placeholder-earth-400 bg-white focus:outline-none focus:ring-2 focus:ring-gold-400"
        />
      </div>

      {/* ── Grid / Table View ──────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : filteredCompanies.length === 0 ? (
        <EmptyState
          title="No companies found"
          description="No companies match your search. Try a different query."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCompanies.map((company) => (
            <div
              key={company.id}
              className="bg-white border border-earth-200 rounded-xl shadow-sm p-5 flex flex-col gap-4 hover:shadow-md transition-shadow"
            >
              {/* Top: avatar + name + tier */}
              <div className="flex items-center gap-3">
                <CompanyAvatar name={company.name} />
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-forest-900 text-base truncate leading-tight">
                    {company.name}
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={company.tier} type="company" />
                  </div>
                </div>
              </div>

              {/* Rating */}
              <StarRating rating={company.rating} />

              {/* Verified badge + deployments */}
              <div className="flex items-center justify-between text-sm">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                    company.isVerified
                      ? 'bg-forest-100 text-forest-700'
                      : 'bg-earth-100 text-earth-600'
                  }`}
                >
                  {company.isVerified ? (
                    <CheckCircle size={11} />
                  ) : (
                    <XCircle size={11} />
                  )}
                  {company.isVerified ? 'Verified' : 'Unverified'}
                </span>
                <span className="flex items-center gap-1 text-earth-500 text-xs">
                  <Briefcase size={12} />
                  {company.activeDeployments} active
                </span>
              </div>

              <button
                onClick={() => openDrawer(company)}
                className="btn-ghost border border-earth-200 w-full text-sm py-1.5"
              >
                View Details
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-earth-200 rounded-xl shadow-sm overflow-hidden">
          <DataTable columns={columns} data={filteredCompanies} isLoading={false} pageSize={15} />
        </div>
      )}

      {/* ── Company Detail Drawer ─────────────────────────────────────────────── */}
      <SideDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        title={selectedCompany?.name ?? ''}
        width="620px"
        footer={<DrawerFooter />}
      >
        {selectedCompany && (
          <div className="space-y-8">
            {/* ── 1. Company Profile ──────────────────────────────────────── */}
            <section>
              <h3 className="font-display font-bold text-forest-900 text-base mb-4">
                Company Profile
              </h3>
              <div className="flex items-center gap-4 mb-4">
                <CompanyAvatar name={selectedCompany.name} />
                <div>
                  <p className="font-bold text-forest-900">{selectedCompany.name}</p>
                  <p className="font-mono text-xs text-earth-500">
                    {selectedCompany.registrationNumber}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <StatusBadge status={selectedCompany.status} type="company" />
                    <StatusBadge status={selectedCompany.tier} type="company" />
                  </div>
                </div>
              </div>
              <dl className="grid grid-cols-1 gap-2 text-sm">
                <div className="flex gap-2">
                  <dt className="text-earth-500 w-36 flex-shrink-0">Email:</dt>
                  <dd className="text-earth-800">{selectedCompany.contactEmail}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-earth-500 w-36 flex-shrink-0">Phone:</dt>
                  <dd className="text-earth-800">{selectedCompany.contactPhone}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-earth-500 w-36 flex-shrink-0">Address:</dt>
                  <dd className="text-earth-800">{selectedCompany.address}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="text-earth-500 w-36 flex-shrink-0">Joined:</dt>
                  <dd className="text-earth-800">
                    {format(new Date(selectedCompany.joinedDate), 'dd MMMM yyyy')}
                  </dd>
                </div>
              </dl>
            </section>

            {/* ── 2. Documents Checklist ──────────────────────────────────── */}
            <section>
              <h3 className="font-display font-bold text-forest-900 text-base mb-4">
                Documents Checklist
              </h3>
              <ul className="space-y-2">
                {(Object.keys(selectedCompany.documents) as (keyof MiningCompany['documents'])[]).map(
                  (key) => {
                    const submitted = selectedCompany.documents[key]
                    return (
                      <li key={key} className="flex items-center justify-between py-2 border-b border-earth-100 last:border-b-0">
                        <div className="flex items-center gap-2">
                          {submitted ? (
                            <CheckCircle size={16} className="text-forest-500 flex-shrink-0" />
                          ) : (
                            <XCircle size={16} className="text-red-400 flex-shrink-0" />
                          )}
                          <span className="text-sm text-earth-800">{DOCUMENT_LABELS[key]}</span>
                        </div>
                        {submitted && (
                          <a
                            href="#"
                            className="flex items-center gap-1 text-xs text-forest-600 hover:text-forest-800 font-medium"
                            onClick={(e) => e.preventDefault()}
                          >
                            <Download size={12} />
                            Download
                          </a>
                        )}
                      </li>
                    )
                  }
                )}
              </ul>
            </section>

            {/* ── 3. Rating History Chart ─────────────────────────────────── */}
            <section>
              <h3 className="font-display font-bold text-forest-900 text-base mb-4">
                Rating History (Last 10 Ratings)
              </h3>
              <div className="bg-earth-50 rounded-xl p-4">
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart
                    data={selectedCompany.ratingHistory.map((v, i) => ({
                      label: `#${i + 1}`,
                      rating: v,
                    }))}
                    margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
                  >
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716C' }} />
                    <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#78716C' }} tickCount={6} />
                    <Tooltip
                      contentStyle={{ fontSize: 12, borderRadius: 8 }}
                      formatter={(v: number) => [v.toFixed(1), 'Rating']}
                    />
                    <Bar dataKey="rating" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* ── 4. Deployment History ───────────────────────────────────── */}
            <section>
              <h3 className="font-display font-bold text-forest-900 text-base mb-4">
                Deployment History
              </h3>
              {selectedCompany.deploymentHistory.length === 0 ? (
                <p className="text-sm text-earth-500">No deployments on record.</p>
              ) : (
                <ul className="space-y-3">
                  {selectedCompany.deploymentHistory.map((dep) => (
                    <li
                      key={dep.id}
                      className="border border-earth-200 rounded-xl p-4 bg-white text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-forest-900">{dep.landownerName}</p>
                          <p className="text-earth-500 text-xs mt-0.5">{dep.region}</p>
                        </div>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            dep.endDate
                              ? 'bg-earth-100 text-earth-600'
                              : 'bg-forest-100 text-forest-700'
                          }`}
                        >
                          {dep.endDate ? 'Completed' : 'Active'}
                        </span>
                      </div>
                      <p className="text-earth-500 text-xs mt-2">
                        {format(new Date(dep.startDate), 'dd MMM yyyy')}
                        {dep.endDate && ` – ${format(new Date(dep.endDate), 'dd MMM yyyy')}`}
                      </p>
                      {dep.outcome && (
                        <p className="text-earth-700 text-xs mt-1 italic">{dep.outcome}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* ── 5. Tier Calculator ──────────────────────────────────────── */}
            <section>
              <h3 className="font-display font-bold text-forest-900 text-base mb-4">
                Tier Calculator
              </h3>
              <TierCalculator company={selectedCompany} />
            </section>
          </div>
        )}
      </SideDrawer>

      {/* ── Suspend Confirm Dialog ────────────────────────────────────────────── */}
      <ConfirmDialog
        open={suspendConfirmOpen}
        onClose={() => setSuspendConfirmOpen(false)}
        onConfirm={handleSuspendConfirm}
        title={`Suspend ${selectedCompany?.name ?? 'Company'}`}
        description={`Are you sure you want to suspend this company? They will lose access to the platform and all active deployments will be paused.${suspendReason ? ` Reason: ${suspendReason}` : ''}`}
        confirmLabel="Suspend Company"
        variant="danger"
        loading={updateMutation.isPending}
      />

      {/* ── Reject Verification Modal ─────────────────────────────────────────── */}
      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Reject Verification"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Please provide a reason for rejecting this company's verification. This will be
            communicated to the company.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="e.g. Missing EPA permit, incomplete registration documents..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setRejectModalOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              onClick={handleRejectSubmit}
              disabled={rejectReason.trim().length < 5 || updateMutation.isPending}
              className="btn-danger disabled:opacity-50"
            >
              Confirm Rejection
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
