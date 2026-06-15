import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Users, Search, ChevronDown, X } from 'lucide-react'
import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import FilterBar from '@/components/forms/FilterBar'
import StatusBadge from '@/components/ui/StatusBadge'
import DataTable from '@/components/DataTable'
import SideDrawer from '@/components/ui/SideDrawer'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import { getUsers, updateUser } from '@/api/users'
import type { PlatformUser, UserAccountRole, AccountStatus } from '@/types'
import type { ColumnDef } from '@tanstack/react-table'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGHS(amount: number): string {
  return `GHS ${amount.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-GH', { year: 'numeric', month: 'short', day: '2-digit' })
}

function maskPhone(phone: string): string {
  // Input: +233244567890  Output: +233 XX XXX XXXX
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 12) return phone
  const cc = digits.slice(0, 3)   // 233
  const p1 = 'XX'
  const p2 = 'XXX'
  const p3 = 'XXXX'
  return `+${cc} ${p1} ${p2} ${p3}`
}

function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase()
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

const LANG_CLASSES: Record<string, string> = {
  EN: 'bg-blue-50 text-blue-600',
  TW: 'bg-gold-100 text-gold-700',
  DAG: 'bg-forest-100 text-forest-700',
}

// ─── User Profile Drawer ───────────────────────────────────────────────────────

interface ProfileDrawerProps {
  user: PlatformUser | null
  open: boolean
  onClose: () => void
}

function ProfileDrawer({ user, open, onClose }: ProfileDrawerProps) {
  if (!user) return null
  return (
    <SideDrawer open={open} onClose={onClose} title="User Profile" width="520px">
      {/* Avatar + header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-gold-500 flex items-center justify-center flex-shrink-0">
          <span className="text-forest-900 font-bold text-xl">{getInitials(user.fullName)}</span>
        </div>
        <div>
          <h3 className="font-display font-bold text-forest-900 text-lg">{user.fullName}</h3>
          <p className="text-earth-500 text-sm">{maskPhone(user.phoneNumber)}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <StatusBadge status={user.role} type="user" />
            <StatusBadge status={user.accountStatus} type="user" />
          </div>
        </div>
      </div>

      {/* Profile details */}
      <div className="bg-earth-50 rounded-xl p-4 space-y-3 mb-4">
        <h4 className="text-xs font-semibold text-earth-500 uppercase tracking-wide">Profile Details</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-earth-400 mb-0.5">Ghana Card</p>
            <p className="font-mono text-earth-700">
              {user.ghanaCardNumber.replace(/(\w{3})-(\d{4})(\d+)-(\d)/, '$1-$2XXXX-$4')}
            </p>
          </div>
          <div>
            <p className="text-xs text-earth-400 mb-0.5">Ghana Card Status</p>
            <StatusBadge status={user.ghanaCardStatus} type="user" />
          </div>
          <div>
            <p className="text-xs text-earth-400 mb-0.5">Language</p>
            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${LANG_CLASSES[user.languagePreference]}`}>
              {user.languagePreference}
            </span>
          </div>
          <div>
            <p className="text-xs text-earth-400 mb-0.5">Registered</p>
            <p className="text-earth-700">{formatDate(user.registeredDate)}</p>
          </div>
        </div>
      </div>

      {/* Earnings + Licenses */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white border border-earth-200 rounded-xl p-4 text-center">
          <p className="text-xs text-earth-400 mb-1">Total Earnings</p>
          <p className="font-mono font-bold text-gold-700 text-sm">{formatGHS(user.earnings)}</p>
        </div>
        <div className="bg-white border border-earth-200 rounded-xl p-4 text-center">
          <p className="text-xs text-earth-400 mb-1">Active Licenses</p>
          <p className="font-bold text-forest-800 text-xl">{user.activeLicenses}</p>
        </div>
      </div>

      {/* Activity Log */}
      <div>
        <h4 className="text-xs font-semibold text-earth-500 uppercase tracking-wide mb-3">Activity Log</h4>
        {user.activityLog.length === 0 ? (
          <p className="text-sm text-earth-400 italic">No activity recorded.</p>
        ) : (
          <div className="space-y-2">
            {[...user.activityLog]
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
              .map((entry, i) => (
                <div key={i} className="flex gap-3 text-sm">
                  <div className="flex flex-col items-center gap-1 pt-0.5">
                    <div className="w-2 h-2 rounded-full bg-gold-400 flex-shrink-0" />
                    {i < user.activityLog.length - 1 && <div className="w-px flex-1 bg-earth-200" />}
                  </div>
                  <div className="pb-3">
                    <p className="text-earth-700">{entry.action}</p>
                    <p className="text-xs text-earth-400 mt-0.5">
                      {new Date(entry.timestamp).toLocaleString('en-GH')}
                      {entry.ip && <span className="ml-2 font-mono">{entry.ip}</span>}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </SideDrawer>
  )
}

// ─── Activity Log Modal ────────────────────────────────────────────────────────

interface ActivityLogModalProps {
  user: PlatformUser | null
  onClose: () => void
}

function ActivityLogModal({ user, onClose }: ActivityLogModalProps) {
  if (!user) return null
  return (
    <Modal open={!!user} onClose={onClose} title={`Activity Log — ${user.fullName}`} maxWidth="560px">
      {user.activityLog.length === 0 ? (
        <p className="text-earth-400 italic text-sm">No activity recorded.</p>
      ) : (
        <div className="space-y-3">
          {[...user.activityLog]
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .map((entry, i) => (
              <div key={i} className="flex gap-3 border-b border-earth-100 pb-3 last:border-0">
                <div className="w-8 h-8 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0 text-xs font-bold text-gold-700">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm text-earth-800">{entry.action}</p>
                  <p className="text-xs text-earth-400 mt-0.5">
                    {new Date(entry.timestamp).toLocaleString('en-GH')}
                    {entry.ip && <span className="ml-2 font-mono text-earth-300">{entry.ip}</span>}
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}
    </Modal>
  )
}

// ─── Change Role Modal ─────────────────────────────────────────────────────────

interface ChangeRoleModalProps {
  user: PlatformUser | null
  onClose: () => void
  onConfirm: (role: UserAccountRole) => void
  loading: boolean
}

function ChangeRoleModal({ user, onClose, onConfirm, loading }: ChangeRoleModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserAccountRole>(user?.role ?? 'CITIZEN')
  React.useEffect(() => {
    if (user) setSelectedRole(user.role)
  }, [user])
  if (!user) return null
  return (
    <Modal open={!!user} onClose={onClose} title={`Change Role — ${user.fullName}`} maxWidth="420px">
      <div className="space-y-4">
        <p className="text-sm text-earth-500">
          Current role: <StatusBadge status={user.role} type="user" />
        </p>
        <div>
          <label className="text-sm font-medium text-earth-700 block mb-1">New Role</label>
          <select
            value={selectedRole}
            onChange={e => setSelectedRole(e.target.value as UserAccountRole)}
            className="w-full border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            <option value="LANDOWNER">Landowner</option>
            <option value="COMPANY_REP">Company Rep</option>
            <option value="CITIZEN">Citizen</option>
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-ghost text-sm">Cancel</button>
          <button
            onClick={() => onConfirm(selectedRole)}
            disabled={loading || selectedRole === user.role}
            className="btn-primary text-sm disabled:opacity-50 flex items-center gap-2"
          >
            {loading && (
              <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            Confirm Change
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ─── Row Action Dropdown ───────────────────────────────────────────────────────

interface RowActionsProps {
  user: PlatformUser
  onViewProfile: () => void
  onSuspend: () => void
  onReactivate: () => void
  onChangeRole: () => void
  onViewLog: () => void
}

function RowActions({ user, onViewProfile, onSuspend, onReactivate, onChangeRole, onViewLog }: RowActionsProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-xs font-medium text-earth-600 hover:text-earth-800 border border-earth-200 rounded-lg px-2.5 py-1.5 hover:bg-earth-50 transition-colors"
      >
        Actions <ChevronDown size={12} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 bg-white border border-earth-200 rounded-xl shadow-lg py-1 w-44 text-sm">
            {[
              { label: 'View Profile', fn: onViewProfile },
              { label: user.accountStatus === 'ACTIVE' ? 'Suspend Account' : null, fn: onSuspend, danger: true },
              { label: user.accountStatus === 'SUSPENDED' ? 'Reactivate Account' : null, fn: onReactivate, success: true },
              { label: 'Change Role', fn: onChangeRole },
              { label: 'View Activity Log', fn: onViewLog },
            ]
              .filter(a => a.label)
              .map((action) => (
                <button
                  key={action.label!}
                  onClick={() => { setOpen(false); action.fn() }}
                  className={`w-full text-left px-4 py-2 hover:bg-earth-50 transition-colors ${
                    action.danger ? 'text-red-600' : action.success ? 'text-forest-600' : 'text-earth-700'
                  }`}
                >
                  {action.label}
                </button>
              ))}
          </div>
        </>
      )}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

interface Filters {
  search: string
  role: string
  status: string
  ghanaCardStatus: string
}

interface DialogState {
  type: 'suspend' | 'reactivate' | 'bulk_suspend' | null
  user: PlatformUser | null
}

interface ModalState {
  type: 'changeRole' | 'activityLog' | null
  user: PlatformUser | null
}

export default function UserManagement() {
  const queryClient = useQueryClient()
  const [selectedUser, setSelectedUser] = useState<PlatformUser | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [bulkAction, setBulkAction] = useState('')
  const [dialogState, setDialogState] = useState<DialogState>({ type: null, user: null })
  const [modalState, setModalState] = useState<ModalState>({ type: null, user: null })
  const [filters, setFilters] = useState<Filters>({ search: '', role: '', status: '', ghanaCardStatus: '' })

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => getUsers(),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<PlatformUser> }) =>
      updateUser(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setDialogState({ type: null, user: null })
      setModalState({ type: null, user: null })
      showToast('User updated successfully')
    },
    onError: () => showToast('Update failed', 'error'),
  })

  // ─── Filtered data ─────────────────────────────────────────────────────────
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      if (filters.search) {
        const q = filters.search.toLowerCase()
        if (!u.fullName.toLowerCase().includes(q) && !u.phoneNumber.includes(q)) return false
      }
      if (filters.role && u.role !== filters.role) return false
      if (filters.status && u.accountStatus !== filters.status) return false
      if (filters.ghanaCardStatus && u.ghanaCardStatus !== filters.ghanaCardStatus) return false
      return true
    })
  }, [users, filters])

  const allSelected = filteredUsers.length > 0 && selectedRows.length === filteredUsers.length
  const toggleAll = () =>
    setSelectedRows(allSelected ? [] : filteredUsers.map(u => u.id))
  const toggleRow = (id: string) =>
    setSelectedRows(prev =>
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    )

  // ─── Bulk action handler ───────────────────────────────────────────────────
  const handleBulkAction = () => {
    if (bulkAction === 'send_notification') {
      showToast(`Notification queued for ${selectedRows.length} users`)
      setSelectedRows([])
    } else if (bulkAction === 'export_selected') {
      showToast(`Exporting ${selectedRows.length} users`)
      setSelectedRows([])
    } else if (bulkAction === 'bulk_suspend') {
      setDialogState({ type: 'bulk_suspend', user: null })
    }
    setBulkAction('')
  }

  // ─── Table columns ─────────────────────────────────────────────────────────
  const columns: ColumnDef<PlatformUser, unknown>[] = [
    {
      id: 'select',
      header: () => (
        <input
          type="checkbox"
          checked={allSelected}
          onChange={toggleAll}
          className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
        />
      ),
      enableSorting: false,
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={selectedRows.includes(row.original.id)}
          onChange={() => toggleRow(row.original.id)}
          className="rounded border-earth-300 text-gold-500 focus:ring-gold-400"
        />
      ),
    },
    {
      id: 'id',
      header: 'User ID',
      accessorKey: 'id',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs bg-earth-100 text-earth-600 px-2 py-0.5 rounded">
          {(getValue() as string).slice(0, 8)}…
        </span>
      ),
    },
    {
      id: 'fullName',
      header: 'Full Name',
      accessorKey: 'fullName',
      cell: ({ getValue }) => (
        <span className="font-medium text-forest-900 text-sm">{getValue() as string}</span>
      ),
    },
    {
      id: 'phoneNumber',
      header: 'Phone Number',
      accessorKey: 'phoneNumber',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-earth-600">{maskPhone(getValue() as string)}</span>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      accessorKey: 'role',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="user" />,
    },
    {
      id: 'ghanaCardStatus',
      header: 'Ghana Card',
      accessorKey: 'ghanaCardStatus',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="user" />,
    },
    {
      id: 'accountStatus',
      header: 'Account Status',
      accessorKey: 'accountStatus',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="user" />,
    },
    {
      id: 'registeredDate',
      header: 'Registered',
      accessorKey: 'registeredDate',
      cell: ({ getValue }) => (
        <span className="text-xs text-earth-500">{formatDate(getValue() as string)}</span>
      ),
    },
    {
      id: 'languagePreference',
      header: 'Language',
      accessorKey: 'languagePreference',
      cell: ({ getValue }) => {
        const lang = getValue() as string
        return (
          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${LANG_CLASSES[lang] ?? 'bg-earth-100 text-earth-600'}`}>
            {lang}
          </span>
        )
      },
    },
    {
      id: 'activeLicenses',
      header: 'Licenses',
      accessorKey: 'activeLicenses',
      cell: ({ getValue, row }) => (
        <button
          onClick={() => { setSelectedUser(row.original); setDrawerOpen(true) }}
          className="font-semibold text-forest-700 underline underline-offset-2 text-sm hover:text-forest-900 transition-colors"
        >
          {getValue() as number}
        </button>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <RowActions
          user={row.original}
          onViewProfile={() => { setSelectedUser(row.original); setDrawerOpen(true) }}
          onSuspend={() => setDialogState({ type: 'suspend', user: row.original })}
          onReactivate={() => setDialogState({ type: 'reactivate', user: row.original })}
          onChangeRole={() => setModalState({ type: 'changeRole', user: row.original })}
          onViewLog={() => setModalState({ type: 'activityLog', user: row.original })}
        />
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        subtitle="Manage platform users, verify Ghana Card status, and control account access"
        actions={
          <div className="flex items-center gap-2 text-sm text-earth-500">
            <Users size={16} />
            <span>{users.length} total users</span>
          </div>
        }
      />

      {/* ── Filter Bar ── */}
      <FilterBar
        onClear={() => setFilters({ search: '', role: '', status: '', ghanaCardStatus: '' })}
      >
        {/* Search */}
        <div className="relative min-w-[220px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-earth-400" />
          <input
            type="text"
            placeholder="Search name or phone…"
            value={filters.search}
            onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
            className="w-full pl-9 pr-3 py-2 text-sm border border-earth-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gold-400"
          />
        </div>
        {/* Role */}
        <select
          value={filters.role}
          onChange={e => setFilters(f => ({ ...f, role: e.target.value }))}
          className="border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          <option value="">All Roles</option>
          <option value="LANDOWNER">Landowner</option>
          <option value="COMPANY_REP">Company Rep</option>
          <option value="CITIZEN">Citizen</option>
        </select>
        {/* Status */}
        <select
          value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        {/* Ghana Card */}
        <select
          value={filters.ghanaCardStatus}
          onChange={e => setFilters(f => ({ ...f, ghanaCardStatus: e.target.value }))}
          className="border border-earth-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
        >
          <option value="">All Ghana Card</option>
          <option value="VERIFIED">Verified</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
        </select>
      </FilterBar>

      {/* ── Bulk Actions Row ── */}
      {selectedRows.length > 0 && (
        <div className="bg-gold-50 border border-gold-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-forest-800">
            {selectedRows.length} user{selectedRows.length !== 1 ? 's' : ''} selected
          </span>
          <select
            value={bulkAction}
            onChange={e => setBulkAction(e.target.value)}
            className="border border-earth-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
          >
            <option value="">Bulk Actions…</option>
            <option value="send_notification">Send Notification</option>
            <option value="export_selected">Export Selected</option>
            <option value="bulk_suspend">Bulk Suspend</option>
          </select>
          <button
            onClick={handleBulkAction}
            disabled={!bulkAction}
            className="btn-primary text-sm py-1.5 disabled:opacity-40"
          >
            Apply
          </button>
          <button
            onClick={() => setSelectedRows([])}
            className="flex items-center gap-1 text-sm text-earth-500 hover:text-earth-700 ml-auto"
          >
            <X size={14} /> Clear
          </button>
        </div>
      )}

      {/* ── Users Table ── */}
      <ContentCard
        header={
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-forest-900 text-lg">Platform Users</h2>
            <span className="text-sm text-earth-500">{filteredUsers.length} records</span>
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filteredUsers}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* ── Profile Drawer ── */}
      <ProfileDrawer
        user={selectedUser}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* ── Suspend Confirm ── */}
      <ConfirmDialog
        open={dialogState.type === 'suspend'}
        onClose={() => setDialogState({ type: null, user: null })}
        onConfirm={() => {
          if (dialogState.user) {
            updateMutation.mutate({
              id: dialogState.user.id,
              updates: { accountStatus: 'SUSPENDED' as AccountStatus },
            })
          }
        }}
        title={`Suspend ${dialogState.user?.fullName ?? 'Account'}?`}
        description="This will immediately suspend the user's access to the MineRight platform. They will not be able to log in or submit applications until reactivated."
        confirmLabel="Suspend Account"
        variant="danger"
        loading={updateMutation.isPending}
      />

      {/* ── Reactivate Confirm ── */}
      <ConfirmDialog
        open={dialogState.type === 'reactivate'}
        onClose={() => setDialogState({ type: null, user: null })}
        onConfirm={() => {
          if (dialogState.user) {
            updateMutation.mutate({
              id: dialogState.user.id,
              updates: { accountStatus: 'ACTIVE' as AccountStatus },
            })
          }
        }}
        title={`Reactivate ${dialogState.user?.fullName ?? 'Account'}?`}
        description="This will restore the user's full access to the MineRight platform."
        confirmLabel="Reactivate Account"
        variant="default"
        loading={updateMutation.isPending}
      />

      {/* ── Bulk Suspend Confirm ── */}
      <ConfirmDialog
        open={dialogState.type === 'bulk_suspend'}
        onClose={() => setDialogState({ type: null, user: null })}
        onConfirm={async () => {
          for (const id of selectedRows) {
            await updateUser(id, { accountStatus: 'SUSPENDED' as AccountStatus })
          }
          queryClient.invalidateQueries({ queryKey: ['users'] })
          setSelectedRows([])
          setDialogState({ type: null, user: null })
          showToast(`${selectedRows.length} accounts suspended`)
        }}
        title={`Suspend ${selectedRows.length} Accounts?`}
        description={`This will immediately suspend ${selectedRows.length} user accounts. They will not be able to access the platform until reactivated individually.`}
        confirmLabel="Suspend All"
        variant="danger"
        loading={updateMutation.isPending}
      />

      {/* ── Change Role Modal ── */}
      <ChangeRoleModal
        user={modalState.type === 'changeRole' ? modalState.user : null}
        onClose={() => setModalState({ type: null, user: null })}
        onConfirm={(role) => {
          if (modalState.user) {
            updateMutation.mutate({ id: modalState.user.id, updates: { role } })
          }
        }}
        loading={updateMutation.isPending}
      />

      {/* ── Activity Log Modal ── */}
      <ActivityLogModal
        user={modalState.type === 'activityLog' ? modalState.user : null}
        onClose={() => setModalState({ type: null, user: null })}
      />
    </div>
  )
}
