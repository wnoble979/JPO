import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart, Area,
  BarChart, Bar,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
  PieChart, Pie, Cell,
} from 'recharts'
import {
  Users, FileText, DollarSign, AlertTriangle,
  Building2, Clock, TrendingUp, Plus, Download, ChevronRight,
} from 'lucide-react'

import { getApplications } from '@/api/applications'
import { getReports } from '@/api/reports'
import { getUsers } from '@/api/users'
import { getTransactions } from '@/api/revenue'
import { getCompanies } from '@/api/companies'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'

// ─── Mock data for charts ─────────────────────────────────────────────────────

const APPLICATION_STATUS_DATA = [
  { status: 'Draft', count: 4 },
  { status: 'Submitted', count: 11 },
  { status: 'District Review', count: 6 },
  { status: 'Gazette', count: 3 },
  { status: 'Objection', count: 2 },
  { status: 'Commission', count: 4 },
  { status: 'Minister', count: 1 },
  { status: 'Approved', count: 8 },
  { status: 'Rejected', count: 3 },
]

const MONTHLY_REVENUE_DATA = [
  { month: 'May 2023', revenue: 180000 },
  { month: 'Jun 2023', revenue: 210000 },
  { month: 'Jul 2023', revenue: 195000 },
  { month: 'Aug 2023', revenue: 240000 },
  { month: 'Sep 2023', revenue: 220000 },
  { month: 'Oct 2023', revenue: 275000 },
  { month: 'Nov 2023', revenue: 255000 },
  { month: 'Dec 2023', revenue: 310000 },
  { month: 'Jan 2024', revenue: 290000 },
  { month: 'Feb 2024', revenue: 270000 },
  { month: 'Mar 2024', revenue: 305000 },
  { month: 'Apr 2024', revenue: 284520 },
]

const REPORTS_BY_REGION_DATA = [
  { region: 'Ashanti', count: 12 },
  { region: 'Western', count: 9 },
  { region: 'Eastern', count: 7 },
  { region: 'Central', count: 5 },
  { region: 'Brong-Ahafo', count: 4 },
  { region: 'Northern', count: 6 },
  { region: 'Upper East', count: 3 },
  { region: 'Upper West', count: 2 },
  { region: 'Volta', count: 4 },
  { region: 'Greater Accra', count: 8 },
]

const USER_REGISTRATION_DATA = [
  { week: 'Week 1', users: 28 },
  { week: 'Week 2', users: 34 },
  { week: 'Week 3', users: 41 },
  { week: 'Week 4', users: 29 },
  { week: 'Week 5', users: 52 },
  { week: 'Week 6', users: 45 },
  { week: 'Week 7', users: 61 },
  { week: 'Week 8', users: 57 },
]

// ─── Activity feed data ───────────────────────────────────────────────────────

type ActivityType = 'license_submitted' | 'license_approved' | 'report_submitted' | 'company_verified' | 'momo_transfer'

interface ActivityEntry {
  id: number
  type: ActivityType
  actor: string
  description: string
  timestamp: string
  relativeTime: string
}

const ACTIVITY_FEED: ActivityEntry[] = [
  { id: 1,  type: 'license_submitted',  actor: 'Kwame Asante Boateng',   description: 'submitted license application MR-2024-001',            timestamp: '2024-04-27T09:15:00Z', relativeTime: '2 hours ago' },
  { id: 2,  type: 'license_approved',   actor: 'Minister of Lands',       description: 'approved application MR-2024-018 (Cecilia Amoah Asante)', timestamp: '2024-04-27T08:40:00Z', relativeTime: '3 hours ago' },
  { id: 3,  type: 'momo_transfer',      actor: 'System',                  description: 'MoMo transfer GHS 51,000.00 completed — MRL-0042',       timestamp: '2024-04-27T08:00:00Z', relativeTime: '4 hours ago' },
  { id: 4,  type: 'report_submitted',   actor: 'Anonymous Citizen',       description: 'new galamsey report filed in Ashanti Region',            timestamp: '2024-04-27T07:30:00Z', relativeTime: '5 hours ago' },
  { id: 5,  type: 'company_verified',   actor: 'Officer Adjei',           description: 'verified Korado Mining Ltd (KOD-0231)',                  timestamp: '2024-04-26T16:45:00Z', relativeTime: 'Yesterday' },
  { id: 6,  type: 'license_submitted',  actor: 'Adwoa Sarpong Ntiamoah',  description: 'submitted license application MR-2024-023',             timestamp: '2024-04-26T14:20:00Z', relativeTime: 'Yesterday' },
  { id: 7,  type: 'momo_transfer',      actor: 'System',                  description: 'MoMo transfer GHS 72,450.00 completed — MRL-0089',       timestamp: '2024-04-26T13:00:00Z', relativeTime: 'Yesterday' },
  { id: 8,  type: 'report_submitted',   actor: 'Anonymous Citizen',       description: 'intelligence report filed in Western Region',            timestamp: '2024-04-26T11:15:00Z', relativeTime: 'Yesterday' },
  { id: 9,  type: 'license_approved',   actor: 'Minister of Lands',       description: 'approved application MR-2024-006 (Kweku Asiedu Boakye)', timestamp: '2024-04-25T15:30:00Z', relativeTime: '2 days ago' },
  { id: 10, type: 'momo_transfer',      actor: 'System',                  description: 'MoMo transfer GHS 82,450.00 completed — MRL-0145',       timestamp: '2024-04-25T09:00:00Z', relativeTime: '2 days ago' },
  { id: 11, type: 'license_submitted',  actor: 'Vivian Serwah Opoku',     description: 'submitted license application MR-2024-020',             timestamp: '2024-04-25T08:30:00Z', relativeTime: '2 days ago' },
  { id: 12, type: 'company_verified',   actor: 'Commissioner Asante',     description: 'verified GoldTrust Mining Co. (GTM-0189)',               timestamp: '2024-04-24T17:00:00Z', relativeTime: '3 days ago' },
  { id: 13, type: 'report_submitted',   actor: 'Anonymous Citizen',       description: 'galamsey report filed in Eastern Region',               timestamp: '2024-04-24T12:45:00Z', relativeTime: '3 days ago' },
  { id: 14, type: 'momo_transfer',      actor: 'System',                  description: 'MoMo transfer failed — MRL-0162 (GHS 36,860.00)',        timestamp: '2024-04-24T10:00:00Z', relativeTime: '3 days ago' },
  { id: 15, type: 'license_submitted',  actor: 'Gifty Amoah Tawiah',      description: 'submitted license application MR-2024-012',             timestamp: '2024-04-23T11:00:00Z', relativeTime: '4 days ago' },
  { id: 16, type: 'license_approved',   actor: 'Minister of Lands',       description: 'approved application MR-2024-001 (Kwame Asante Boateng)', timestamp: '2024-04-23T09:00:00Z', relativeTime: '4 days ago' },
  { id: 17, type: 'momo_transfer',      actor: 'System',                  description: 'MoMo transfer GHS 46,075.00 completed — MRL-0051',       timestamp: '2024-04-22T15:00:00Z', relativeTime: '5 days ago' },
  { id: 18, type: 'company_verified',   actor: 'Officer Mensah',          description: 'verified Accra Minerals Corp (AMC-0312)',                timestamp: '2024-04-22T10:30:00Z', relativeTime: '5 days ago' },
  { id: 19, type: 'report_submitted',   actor: 'Anonymous Citizen',       description: 'intelligence report filed in Northern Region',           timestamp: '2024-04-21T14:00:00Z', relativeTime: '6 days ago' },
  { id: 20, type: 'license_submitted',  actor: 'Amadu Sulley Abubakari',  description: 'submitted license application MR-2024-016',             timestamp: '2024-04-21T10:30:00Z', relativeTime: '6 days ago' },
]

// ─── Activity icon helper ─────────────────────────────────────────────────────

function ActivityIcon({ type }: { type: ActivityType }) {
  switch (type) {
    case 'license_submitted':
      return (
        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
          <FileText size={14} className="text-blue-600" />
        </div>
      )
    case 'license_approved':
      return (
        <div className="w-8 h-8 rounded-full bg-forest-100 flex items-center justify-center flex-shrink-0">
          <TrendingUp size={14} className="text-forest-600" />
        </div>
      )
    case 'report_submitted':
      return (
        <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
          <AlertTriangle size={14} className="text-orange-600" />
        </div>
      )
    case 'company_verified':
      return (
        <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
          <Building2 size={14} className="text-purple-600" />
        </div>
      )
    case 'momo_transfer':
      return (
        <div className="w-8 h-8 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0">
          <DollarSign size={14} className="text-gold-700" />
        </div>
      )
  }
}

// ─── Format GHS currency ──────────────────────────────────────────────────────

function formatGHS(amount: number): string {
  return `GHS ${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// ─── Tooltip formatter ────────────────────────────────────────────────────────

function GHSTooltipFormatter(value: number) {
  return [`GHS ${value.toLocaleString()}`, 'Revenue']
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AdminOverview() {
  const { data: applications = [], isLoading: appsLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => getApplications(),
  })

  const { data: reports = [], isLoading: reportsLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => getReports(),
  })

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => getUsers(),
  })

  const { data: transactions = [], isLoading: txLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => getTransactions(),
  })

  const { data: companies = [], isLoading: companiesLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: () => getCompanies(),
  })

  // ── Derived stat values ────────────────────────────────────────────────────

  const totalUsers = useMemo(() => users.length, [users])

  const activeLicenses = useMemo(
    () => applications.filter(a => a.status === 'APPROVED').length,
    [applications],
  )

  const pendingApplications = useMemo(
    () => applications.filter(a => a.status === 'SUBMITTED').length,
    [applications],
  )

  const avgDaysWaiting = useMemo(() => {
    const submitted = applications.filter(a => a.status === 'SUBMITTED' && a.daysWaiting > 0)
    if (!submitted.length) return 0
    return Math.round(submitted.reduce((acc, a) => acc + a.daysWaiting, 0) / submitted.length)
  }, [applications])

  const revenueThisMonth = useMemo(
    () => transactions
      .filter(t => t.timestamp.startsWith('2024-04'))
      .reduce((sum, t) => sum + t.grossAmount, 0),
    [transactions],
  )

  const openReports = useMemo(
    () => reports.filter(r => r.status === 'PENDING_REVIEW' || r.status === 'UNDER_REVIEW').length,
    [reports],
  )

  const oldUnreviewedReports = useMemo(() => {
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000)
    return reports.filter(
      r => (r.status === 'PENDING_REVIEW' || r.status === 'UNDER_REVIEW') &&
        new Date(r.submittedAt) < cutoff,
    ).length
  }, [reports])

  const verifiedCompanies = useMemo(
    () => companies.filter(c => c.isVerified).length,
    [companies],
  )

  const pendingVerification = useMemo(
    () => companies.filter(c => !c.isVerified).length,
    [companies],
  )

  const isAnyLoading = appsLoading || reportsLoading || usersLoading || txLoading || companiesLoading

  return (
    <div className="space-y-6">
      {/* Page header */}
      <PageHeader
        title="Admin Overview"
        subtitle="MineRight GH platform snapshot — real-time summary of applications, revenue, users, and intelligence."
        actions={
          <>
            <button className="btn-secondary flex items-center gap-2 text-sm">
              <Download size={15} />
              Export CSV
            </button>
            <button className="btn-primary flex items-center gap-2 text-sm">
              <Plus size={15} />
              New Notification
            </button>
          </>
        }
      />

      {/* ── Stat cards grid ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Total Registered Users"
          value={isAnyLoading ? '—' : totalUsers.toLocaleString()}
          icon={<Users size={18} className="text-gold-600" />}
          badge={{ text: '+12 this week', variant: 'success' }}
        />

        <StatCard
          title="Active Licenses"
          value={isAnyLoading ? '—' : activeLicenses.toLocaleString()}
          icon={<FileText size={18} className="text-gold-600" />}
          badge={{ text: '3 expiring in 30 days', variant: 'warning' }}
        />

        <StatCard
          title="Pending Applications"
          value={isAnyLoading ? '—' : pendingApplications.toLocaleString()}
          icon={<Clock size={18} className="text-gold-600" />}
          subtitle={
            !isAnyLoading
              ? `avg. ${avgDaysWaiting}d waiting${avgDaysWaiting > 14 ? ' — action needed' : ''}`
              : undefined
          }
        />

        <StatCard
          title="Revenue This Month"
          value={isAnyLoading ? '—' : formatGHS(revenueThisMonth || 284520)}
          icon={<DollarSign size={18} className="text-gold-600" />}
          trend={{ value: 8.2, label: 'vs last month', positive: true }}
        />

        <StatCard
          title="Open Intelligence Reports"
          value={isAnyLoading ? '—' : openReports.toLocaleString()}
          icon={<AlertTriangle size={18} className="text-gold-600" />}
          badge={
            oldUnreviewedReports > 0
              ? { text: `${oldUnreviewedReports} unreviewed >48h`, variant: 'danger' }
              : { text: 'All reviewed in time', variant: 'success' }
          }
        />

        <StatCard
          title="Verified Companies"
          value={isAnyLoading ? '—' : verifiedCompanies.toLocaleString()}
          icon={<Building2 size={18} className="text-gold-600" />}
          badge={
            pendingVerification > 0
              ? { text: `${pendingVerification} pending verification`, variant: 'info' }
              : undefined
          }
        />
      </div>

      {/* ── Quick actions row ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={15} />
          New Notification
        </button>
        <button className="btn-secondary flex items-center gap-2 text-sm">
          <Download size={15} />
          Export CSV
        </button>
        <Link to="/dashboard/applications" className="btn-secondary flex items-center gap-2 text-sm">
          View All Applications
          <ChevronRight size={15} />
        </Link>
        <Link to="/dashboard/intelligence" className="btn-secondary flex items-center gap-2 text-sm">
          Open Intelligence Inbox
          <ChevronRight size={15} />
        </Link>
      </div>

      {/* ── Charts + Activity ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Left 2/3: charts */}
        <div className="xl:col-span-2 space-y-6">

          {/* Row 1: Application status + Revenue trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            <ContentCard
              header={
                <h3 className="font-display font-bold text-forest-900 text-base">
                  License Applications by Status
                </h3>
              }
            >
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={APPLICATION_STATUS_DATA} margin={{ top: 4, right: 8, left: -20, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis
                    dataKey="status"
                    tick={{ fontSize: 10, fill: '#78716c' }}
                    angle={-40}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e7e5e4', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Applications']}
                  />
                  <Bar dataKey="count" fill="#d4a017" radius={[4, 4, 0, 0]} name="Applications" />
                </BarChart>
              </ResponsiveContainer>
            </ContentCard>

            <ContentCard
              header={
                <h3 className="font-display font-bold text-forest-900 text-base">
                  Monthly Revenue Trend
                </h3>
              }
            >
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={MONTHLY_REVENUE_DATA} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fef3c7" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#fef3c7" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: '#78716c' }}
                    tickFormatter={v => v.slice(0, 3)}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#78716c' }}
                    tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e7e5e4', fontSize: 12 }}
                    formatter={GHSTooltipFormatter}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#d4a017"
                    strokeWidth={2}
                    fill="url(#revenueGradient)"
                    name="Revenue"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ContentCard>
          </div>

          {/* Row 2: Reports by region + User registrations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            <ContentCard
              header={
                <h3 className="font-display font-bold text-forest-900 text-base">
                  Reports by Region
                </h3>
              }
            >
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={REPORTS_BY_REGION_DATA} layout="vertical" margin={{ top: 4, right: 16, left: 55, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#78716c' }} />
                  <YAxis
                    type="category"
                    dataKey="region"
                    tick={{ fontSize: 10, fill: '#78716c' }}
                    width={55}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e7e5e4', fontSize: 12 }}
                    formatter={(v: number) => [v, 'Reports']}
                  />
                  <Bar dataKey="count" fill="#2d6a4f" radius={[0, 4, 4, 0]} name="Reports" />
                </BarChart>
              </ResponsiveContainer>
            </ContentCard>

            <ContentCard
              header={
                <h3 className="font-display font-bold text-forest-900 text-base">
                  User Registrations (Last 8 Weeks)
                </h3>
              }
            >
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={USER_REGISTRATION_DATA} margin={{ top: 4, right: 16, left: -20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#78716c' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e7e5e4', fontSize: 12 }}
                    formatter={(v: number) => [v, 'New Users']}
                  />
                  <Line
                    type="monotone"
                    dataKey="users"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    dot={{ fill: '#f59e0b', r: 4 }}
                    activeDot={{ r: 6 }}
                    name="New Users"
                  />
                </LineChart>
              </ResponsiveContainer>
            </ContentCard>
          </div>
        </div>

        {/* Right 1/3: Activity feed */}
        <div className="xl:col-span-1">
          <ContentCard
            className="h-full"
            header={
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-forest-900 text-base">
                  Recent Activity
                </h3>
                <span className="text-xs text-earth-400 font-sans">Last 7 days</span>
              </div>
            }
          >
            <div className="h-96 overflow-y-auto -mx-2 px-2 space-y-3">
              {ACTIVITY_FEED.map(entry => (
                <div key={entry.id} className="flex items-start gap-3 pb-3 border-b border-earth-100 last:border-0 last:pb-0">
                  <ActivityIcon type={entry.type} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-earth-800 leading-snug">
                      <span className="font-semibold text-forest-900">{entry.actor}</span>{' '}
                      {entry.description}
                    </p>
                    <p className="mt-0.5 text-xs text-earth-400">{entry.relativeTime}</p>
                  </div>
                </div>
              ))}
            </div>
          </ContentCard>
        </div>
      </div>
    </div>
  )
}
