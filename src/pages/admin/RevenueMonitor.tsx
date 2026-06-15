import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import {
  DollarSign, AlertTriangle, Clock, XCircle,
  RefreshCw, Eye, Download, FileText
} from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import DataTable from '@/components/DataTable'
import Modal from '@/components/ui/Modal'
import { getTransactions, retryTransfer } from '@/api/revenue'
import type { RevenueTransaction } from '@/types'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGHS(amount: number): string {
  return `GHS ${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(ts: string): string {
  return new Date(ts).toLocaleDateString('en-GH', {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  })
}

// ─── Mock chart data ───────────────────────────────────────────────────────────

const DAILY_REVENUE: { day: string; revenue: number }[] = [
  { day: 'Apr 1',  revenue: 68000 }, { day: 'Apr 2',  revenue: 41000 },
  { day: 'Apr 3',  revenue: 125000 },{ day: 'Apr 4',  revenue: 79000 },
  { day: 'Apr 5',  revenue: 33000 }, { day: 'Apr 6',  revenue: 102000 },
  { day: 'Apr 7',  revenue: 56000 }, { day: 'Apr 8',  revenue: 88000 },
  { day: 'Apr 9',  revenue: 44000 }, { day: 'Apr 10', revenue: 140000 },
  { day: 'Apr 11', revenue: 73000 }, { day: 'Apr 12', revenue: 5000 },
  { day: 'Apr 13', revenue: 98500 }, { day: 'Apr 14', revenue: 67000 },
  { day: 'Apr 15', revenue: 29000 }, { day: 'Apr 16', revenue: 110000 },
  { day: 'Apr 17', revenue: 54000 }, { day: 'Apr 18', revenue: 76500 },
  { day: 'Apr 19', revenue: 38000 }, { day: 'Apr 20', revenue: 150000 },
  { day: 'Apr 21', revenue: 62000 }, { day: 'Apr 22', revenue: 93000 },
  { day: 'Apr 23', revenue: 47500 }, { day: 'Apr 24', revenue: 120000 },
  { day: 'Apr 25', revenue: 85000 }, { day: 'Apr 26', revenue: 60000 },
  { day: 'Apr 27', revenue: 95000 }, { day: 'Apr 28', revenue: 72000 },
  { day: 'Apr 29', revenue: 88000 }, { day: 'Apr 30', revenue: 115000 },
]

const REVENUE_SPLIT = [
  { name: 'Landowner 60%', value: 60 },
  { name: 'GRA 25%', value: 25 },
  { name: 'Platform 15%', value: 15 },
]
const PIE_COLORS = ['#3b6b3b', '#c8960c', '#c4a97a']

const FAILED_BAR: { day: string; failed: number }[] = [
  { day: 'Apr 20', failed: 1 }, { day: 'Apr 21', failed: 0 },
  { day: 'Apr 22', failed: 2 }, { day: 'Apr 23', failed: 0 },
  { day: 'Apr 24', failed: 1 }, { day: 'Apr 25', failed: 0 },
  { day: 'Apr 26', failed: 3 },
]

// ─── Toast stub ───────────────────────────────────────────────────────────────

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

// ─── Split Breakdown Modal ─────────────────────────────────────────────────────

interface SplitModalProps {
  txn: RevenueTransaction | null
  onClose: () => void
}

function SplitModal({ txn, onClose }: SplitModalProps) {
  if (!txn) return null
  return (
    <Modal open={!!txn} onClose={onClose} title={`Split Breakdown — ${txn.id}`} maxWidth="700px">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Landowner */}
        <div className="bg-forest-50 border border-forest-200 rounded-xl p-4 space-y-2">
          <p className="text-xs font-semibold text-forest-600 uppercase tracking-wide">Landowner Transfer</p>
          <p className="text-sm text-earth-700">Landowner</p>
          <p className="font-mono font-bold text-forest-800 text-lg">{formatGHS(txn.landownerTransfer.amount)}</p>
          <p className="font-mono text-xs text-earth-500">{txn.landownerTransfer.reference}</p>
          <StatusBadge status={txn.landownerTransfer.status} type="transfer" />
        </div>
        {/* GRA */}
        <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 space-y-2">
          <p className="text-xs font-semibold text-gold-600 uppercase tracking-wide">GRA Transfer</p>
          <p className="text-sm text-earth-700">Ghana Revenue Authority</p>
          <p className="font-mono font-bold text-gold-700 text-lg">{formatGHS(txn.graTransfer.amount)}</p>
          <p className="font-mono text-xs text-earth-500">{txn.graTransfer.reference}</p>
          <StatusBadge status={txn.graTransfer.status} type="transfer" />
        </div>
        {/* Platform */}
        <div className="bg-earth-50 border border-earth-200 rounded-xl p-4 space-y-2">
          <p className="text-xs font-semibold text-earth-600 uppercase tracking-wide">Platform Transfer</p>
          <p className="text-sm text-earth-700">MineRight Platform</p>
          <p className="font-mono font-bold text-earth-700 text-lg">{formatGHS(txn.platformTransfer.amount)}</p>
          <p className="font-mono text-xs text-earth-500">{txn.platformTransfer.reference}</p>
          <StatusBadge status={txn.platformTransfer.status} type="transfer" />
        </div>
      </div>
      {/* Summary row */}
      <div className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
        <div>
          <p className="text-earth-400 text-xs">Gross Amount</p>
          <p className="font-mono font-semibold text-forest-800">{formatGHS(txn.grossAmount)}</p>
        </div>
        <div>
          <p className="text-earth-400 text-xs">Agency Cost</p>
          <p className="font-mono font-semibold text-earth-600">{formatGHS(txn.agencyCost)}</p>
        </div>
        <div>
          <p className="text-earth-400 text-xs">Net Amount</p>
          <p className="font-mono font-semibold text-forest-800">{formatGHS(txn.netAmount)}</p>
        </div>
      </div>
    </Modal>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function RevenueMonitor() {
  const queryClient = useQueryClient()
  const [splitTxn, setSplitTxn] = useState<RevenueTransaction | null>(null)
  const [retryingIds, setRetryingIds] = useState<Set<string>>(new Set())

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => getTransactions(),
  })

  const retryMutation = useMutation({
    mutationFn: (id: string) => retryTransfer(id),
    onMutate: (id) => setRetryingIds(prev => new Set(prev).add(id)),
    onSuccess: (_data, id) => {
      setRetryingIds(prev => { const s = new Set(prev); s.delete(id); return s })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      showToast('Transfer retry initiated successfully', 'success')
    },
    onError: (_err, id) => {
      setRetryingIds(prev => { const s = new Set(prev); s.delete(id); return s })
      showToast('Failed to retry transfer. Try again.', 'error')
    },
  })

  // ─── Stat calculations ─────────────────────────────────────────────────────
  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()

  const { totalRevenue, totalFees, pendingTxns, failedTxns } = useMemo(() => {
    const monthTxns = transactions.filter(t => {
      const d = new Date(t.timestamp)
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear
    })
    const totalRevenue = monthTxns.reduce((s, t) => s + t.grossAmount, 0)
    const totalFees = monthTxns.reduce((s, t) => s + t.platformFee, 0)
    const pendingTxns = transactions.filter(t => t.transferStatus === 'PENDING')
    const failedTxns = transactions.filter(t => t.transferStatus === 'FAILED')
    return { totalRevenue, totalFees, pendingTxns, failedTxns }
  }, [transactions, currentMonth, currentYear])

  const pendingTotal = pendingTxns.reduce((s, t) => s + t.grossAmount, 0)

  // ─── Table columns ─────────────────────────────────────────────────────────
  const columns: ColumnDef<RevenueTransaction, unknown>[] = [
    {
      id: 'id',
      header: 'Transaction ID',
      accessorKey: 'id',
      cell: ({ row }) => (
        <span
          className="font-mono text-xs text-earth-700 bg-earth-100 px-2 py-0.5 rounded cursor-default"
          title={row.original.id}
        >
          {row.original.id.slice(0, 16)}
        </span>
      ),
    },
    {
      id: 'goldbodSaleId',
      header: 'GoldBod Sale ID',
      accessorKey: 'goldbodSaleId',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-earth-600">{getValue() as string}</span>
      ),
    },
    {
      id: 'licenseNumber',
      header: 'License #',
      accessorKey: 'licenseNumber',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs font-medium">{getValue() as string}</span>
      ),
    },
    {
      id: 'grossAmount',
      header: () => <div className="text-right">Gross Amount</div>,
      accessorKey: 'grossAmount',
      cell: ({ getValue }) => (
        <div className="text-right font-mono font-semibold text-gold-700 text-xs">
          {formatGHS(getValue() as number)}
        </div>
      ),
    },
    {
      id: 'agencyCost',
      header: () => <div className="text-right">Agency Cost</div>,
      accessorKey: 'agencyCost',
      cell: ({ getValue }) => (
        <div className="text-right font-mono text-xs text-earth-600">{formatGHS(getValue() as number)}</div>
      ),
    },
    {
      id: 'netAmount',
      header: () => <div className="text-right">Net Amount</div>,
      accessorKey: 'netAmount',
      cell: ({ getValue }) => (
        <div className="text-right font-mono text-xs">{formatGHS(getValue() as number)}</div>
      ),
    },
    {
      id: 'landownerShare',
      header: () => <div className="text-right">Landowner</div>,
      accessorKey: 'landownerShare',
      cell: ({ getValue }) => (
        <div className="text-right font-mono text-xs text-forest-700">{formatGHS(getValue() as number)}</div>
      ),
    },
    {
      id: 'graShare',
      header: () => <div className="text-right">GRA Share</div>,
      accessorKey: 'graShare',
      cell: ({ getValue }) => (
        <div className="text-right font-mono text-xs">{formatGHS(getValue() as number)}</div>
      ),
    },
    {
      id: 'platformFee',
      header: () => <div className="text-right">Platform Fee</div>,
      accessorKey: 'platformFee',
      cell: ({ getValue }) => (
        <div className="text-right font-mono text-xs">{formatGHS(getValue() as number)}</div>
      ),
    },
    {
      id: 'momoReference',
      header: 'MoMo Ref',
      accessorKey: 'momoReference',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-earth-500">{getValue() as string}</span>
      ),
    },
    {
      id: 'transferStatus',
      header: 'Status',
      accessorKey: 'transferStatus',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="transfer" />,
    },
    {
      id: 'timestamp',
      header: 'Timestamp',
      accessorKey: 'timestamp',
      cell: ({ getValue }) => (
        <span className="text-xs text-earth-500">{formatDate(getValue() as string)}</span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          onClick={() => setSplitTxn(row.original)}
          className="flex items-center gap-1.5 text-xs font-medium text-forest-700 hover:text-forest-900 hover:bg-forest-50 px-2.5 py-1.5 rounded-lg transition-colors border border-forest-200"
        >
          <Eye size={13} />
          View Split
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revenue Monitor"
        subtitle="Platform-wide GoldBod revenue, MoMo transfer status, and earnings distribution"
        actions={
          <div className="flex items-center gap-2">
            <button
              className="btn-secondary flex items-center gap-2 text-sm"
              onClick={() => showToast('CSV exported successfully')}
            >
              <Download size={15} />
              Export CSV
            </button>
            <button
              className="btn-secondary flex items-center gap-2 text-sm"
              onClick={() => showToast('PDF report generated')}
            >
              <FileText size={15} />
              Monthly PDF
            </button>
          </div>
        }
      />

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Revenue This Month"
          value={formatGHS(totalRevenue)}
          icon={<DollarSign size={20} className="text-gold-600" />}
          trend={{ value: 12.4, label: 'vs last month', positive: true }}
          subtitle="Current month gross revenue"
        />
        <StatCard
          title="Platform Fees Collected"
          value={formatGHS(totalFees)}
          icon={<DollarSign size={20} className="text-gold-600" />}
          subtitle="15% of net revenue"
        />
        <StatCard
          title="Pending MoMo Transfers"
          value={pendingTxns.length}
          icon={<Clock size={20} className="text-gold-600" />}
          badge={{ text: formatGHS(pendingTotal), variant: 'warning' }}
          subtitle={`${pendingTxns.length} transfer${pendingTxns.length !== 1 ? 's' : ''} awaiting processing`}
        />
        <StatCard
          title="Failed Transfers"
          value={failedTxns.length}
          icon={<XCircle size={20} className={failedTxns.length > 0 ? 'text-red-500' : 'text-gold-600'} />}
          badge={failedTxns.length > 0 ? { text: 'Action Required', variant: 'danger' } : undefined}
          subtitle="Transfers that could not complete"
        />
      </div>

      {/* ── Failed Transfer Alert Panel ── */}
      {failedTxns.length > 0 && (
        <div className="border-2 border-red-300 bg-red-50 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle size={18} className="text-red-600" />
            <h3 className="font-semibold text-red-700 text-sm">
              {failedTxns.length} Failed Transfer{failedTxns.length > 1 ? 's' : ''} Require Attention
            </h3>
          </div>
          <div className="space-y-3">
            {failedTxns.map(txn => (
              <div
                key={txn.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-white border border-red-200 rounded-lg px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="font-mono text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded" title={txn.id}>
                    {txn.id.slice(0, 16)}
                  </span>
                  <span className="font-mono text-xs text-earth-600">{txn.licenseNumber}</span>
                  <span className="font-mono font-semibold text-red-700">{formatGHS(txn.grossAmount)}</span>
                </div>
                <button
                  onClick={() => retryMutation.mutate(txn.id)}
                  disabled={retryingIds.has(txn.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw size={13} className={retryingIds.has(txn.id) ? 'animate-spin' : ''} />
                  {retryingIds.has(txn.id) ? 'Retrying…' : 'Retry Transfer'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Transactions Table ── */}
      <ContentCard
        header={
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-forest-900 text-lg">Revenue Transactions</h2>
            <span className="text-sm text-earth-500">{transactions.length} total records</span>
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={transactions}
          isLoading={isLoading}
          pageSize={10}
        />
      </ContentCard>

      {/* ── Charts Section ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Daily Revenue – full width on xl */}
        <ContentCard
          header={<h2 className="font-display font-bold text-forest-900 text-lg">Daily Revenue — Last 30 Days</h2>}
          className="xl:col-span-2"
        >
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={DAILY_REVENUE} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f5d98a" stopOpacity={0.7} />
                  <stop offset="95%" stopColor="#f5d98a" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#78716c' }} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: '#78716c' }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(v: number) => formatGHS(v)} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#c8960c"
                strokeWidth={2}
                fill="url(#revGrad)"
                name="Revenue"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ContentCard>

        {/* Revenue Split Pie */}
        <ContentCard
          header={<h2 className="font-display font-bold text-forest-900 text-lg">Revenue Split</h2>}
        >
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={REVENUE_SPLIT}
                cx="50%"
                cy="50%"
                outerRadius={90}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}%`}
                labelLine={false}
              >
                {REVENUE_SPLIT.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip formatter={(v: number) => `${v}%`} />
            </PieChart>
          </ResponsiveContainer>
        </ContentCard>

        {/* Failed Transfers Bar */}
        <ContentCard
          header={<h2 className="font-display font-bold text-forest-900 text-lg">Failed Transfers — Last 7 Days</h2>}
        >
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={FAILED_BAR} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#78716c' }} />
              <YAxis tick={{ fontSize: 11, fill: '#78716c' }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="failed" name="Failed Transfers" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ContentCard>
      </div>

      {/* Split Modal */}
      <SplitModal txn={splitTxn} onClose={() => setSplitTxn(null)} />
    </div>
  )
}
