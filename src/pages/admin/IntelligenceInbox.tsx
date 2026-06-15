import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MapContainer, TileLayer, Marker, Circle, Popup } from 'react-leaflet'
import L from 'leaflet'
import { format, isThisMonth, differenceInHours } from 'date-fns'
import {
  Inbox,
  Clock,
  Send,
  BarChart2,
  CameraOff,
  ChevronDown,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react'
import toast from 'react-hot-toast'

import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

import { getReports, updateReport } from '@/api/reports'
import type { IntelligenceReport, ReportStatus } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import Modal from '@/components/ui/Modal'
import { SkeletonBlock } from '@/components/ui/LoadingSkeleton'

// ── Fix Leaflet default icon ──────────────────────────────────────────────────
const DefaultIcon = L.icon({
  iconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

// ── Gold concession divIcon ───────────────────────────────────────────────────
const goldDotIcon = L.divIcon({
  className: '',
  html: '<div style="width:10px;height:10px;border-radius:50%;background:#F59E0B;border:2px solid #78350F;"></div>',
  iconSize: [10, 10],
  iconAnchor: [5, 5],
})

// ── Language badge helper ─────────────────────────────────────────────────────
function LanguageBadge({ lang }: { lang: IntelligenceReport['language'] }) {
  const map: Record<IntelligenceReport['language'], string> = {
    English: 'bg-green-50 text-green-700',
    Twi: 'bg-gold-100 text-gold-700',
    Dagbani: 'bg-blue-50 text-blue-700',
  }
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${map[lang]}`}
    >
      {lang}
    </span>
  )
}

// ── Regions extracted from mock data ─────────────────────────────────────────
const REGIONS = ['All Regions', 'Ashanti', 'Western', 'Eastern', 'Northern']

// ── Threshold for "NEW" badge: pending and submitted < 24 h ago ──────────────
const NEW_THRESHOLD_HOURS = 24

export default function IntelligenceInbox() {
  const queryClient = useQueryClient()

  // ── Filters ────────────────────────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL')
  const [regionFilter, setRegionFilter] = useState('All Regions')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')

  // ── Selection ──────────────────────────────────────────────────────────────
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // ── Review state ───────────────────────────────────────────────────────────
  const [verdict, setVerdict] = useState<'CREDIBLE' | 'FALSE' | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')

  // ── Dialogs ────────────────────────────────────────────────────────────────
  const [forwardConfirmOpen, setForwardConfirmOpen] = useState(false)
  const [dismissModalOpen, setDismissModalOpen] = useState(false)
  const [dismissReason, setDismissReason] = useState('')

  // ── Data ───────────────────────────────────────────────────────────────────
  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => getReports(),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: Partial<IntelligenceReport> }) =>
      updateReport(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] })
    },
  })

  // ── Derived stats ──────────────────────────────────────────────────────────
  const totalReports = reports.length
  const pendingReview = reports.filter((r) => r.status === 'PENDING_REVIEW').length
  const forwardedThisMonth = reports.filter(
    (r) => r.status === 'FORWARDED' && r.forwardedAt && isThisMonth(new Date(r.forwardedAt))
  ).length

  // ── Filtered + sorted list ─────────────────────────────────────────────────
  const filteredReports = useMemo(() => {
    let list = [...reports]
    if (statusFilter !== 'ALL') list = list.filter((r) => r.status === statusFilter)
    if (regionFilter !== 'All Regions') list = list.filter((r) => r.region === regionFilter)
    list.sort((a, b) => {
      const diff = new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      return sort === 'newest' ? diff : -diff
    })
    return list
  }, [reports, statusFilter, regionFilter, sort])

  const selectedReport = reports.find((r) => r.id === selectedId) ?? null

  // Sync review state when selection changes
  const handleSelectReport = (report: IntelligenceReport) => {
    setSelectedId(report.id)
    setVerdict(report.credibilityVerdict ?? null)
    setReviewNotes(report.reviewNotes ?? '')
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleSaveReview = () => {
    if (!selectedReport) return
    updateMutation.mutate(
      {
        id: selectedReport.id,
        updates: {
          status: 'UNDER_REVIEW',
          credibilityVerdict: verdict ?? undefined,
          reviewNotes,
          reviewedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => toast.success('Review saved.'),
      }
    )
  }

  const handleForwardConfirm = () => {
    if (!selectedReport) return
    updateMutation.mutate(
      {
        id: selectedReport.id,
        updates: {
          status: 'FORWARDED',
          forwardedTo: ['Minerals Commission', 'Ghana Police Service', 'Operation Halt'],
          forwardedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          setForwardConfirmOpen(false)
          toast.success('Report forwarded. Anonymous notification sent to reporter.')
        },
      }
    )
  }

  const handleDismissSubmit = () => {
    if (!selectedReport || dismissReason.trim().length < 5) return
    updateMutation.mutate(
      {
        id: selectedReport.id,
        updates: {
          status: 'DISMISSED',
          reviewNotes: dismissReason,
          reviewedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          setDismissModalOpen(false)
          setDismissReason('')
          toast.success('Report dismissed.')
        },
      }
    )
  }

  const canForward =
    selectedReport?.status === 'UNDER_REVIEW' && verdict === 'CREDIBLE'

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full min-h-0">
      <PageHeader
        title="Intelligence Inbox"
        subtitle="Review anonymous galamsey reports and coordinate forwarding to authorities"
      />

      {/* ── Stats Row ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-28 rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              title="Total Reports"
              value={totalReports}
              icon={<Inbox size={20} className="text-gold-600" />}
            />
            <StatCard
              title="Pending Review"
              value={pendingReview}
              icon={<Clock size={20} className="text-gold-600" />}
              badge={pendingReview > 0 ? { text: 'Action needed', variant: 'warning' } : undefined}
            />
            <StatCard
              title="Forwarded This Month"
              value={forwardedThisMonth}
              icon={<Send size={20} className="text-gold-600" />}
            />
            <StatCard
              title="Avg Review Time"
              value="2.3 days"
              icon={<BarChart2 size={20} className="text-gold-600" />}
            />
          </>
        )}
      </div>

      {/* ── Split View ─────────────────────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 gap-4 overflow-hidden">
        {/* ── Left Panel: Report List ──────────────────────────────────────── */}
        <div
          className="flex flex-col bg-white border border-earth-200 rounded-xl shadow-sm overflow-hidden"
          style={{ width: '40%', flexShrink: 0 }}
        >
          {/* Filter Row */}
          <div className="px-4 py-3 border-b border-earth-200 bg-earth-50 flex items-center gap-2 flex-wrap">
            {/* Status */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReportStatus | 'ALL')}
                className="appearance-none bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING_REVIEW">Pending Review</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="FORWARDED">Forwarded</option>
                <option value="DISMISSED">Dismissed</option>
              </select>
              <ChevronDown
                size={14}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none"
              />
            </div>

            {/* Region */}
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
              <ChevronDown
                size={14}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none"
              />
            </div>

            {/* Sort */}
            <div className="relative ml-auto">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
                className="appearance-none bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
              <ChevronDown
                size={14}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none"
              />
            </div>
          </div>

          {/* Report Cards */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonBlock key={i} className="h-20 rounded-lg" />
                ))}
              </div>
            ) : filteredReports.length === 0 ? (
              <EmptyState
                title="No reports found"
                description="No reports match your current filters."
              />
            ) : (
              filteredReports.map((report) => {
                const isSelected = selectedId === report.id
                const isNew =
                  report.status === 'PENDING_REVIEW' &&
                  differenceInHours(new Date(), new Date(report.submittedAt)) < NEW_THRESHOLD_HOURS

                return (
                  <button
                    key={report.id}
                    onClick={() => handleSelectReport(report)}
                    className={`w-full text-left px-4 py-3 border-b border-earth-100 transition-colors relative ${
                      isSelected
                        ? 'bg-forest-800 border-l-4 border-l-gold-500'
                        : 'hover:bg-forest-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`font-mono text-xs ${
                              isSelected ? 'text-gold-300' : 'text-earth-500'
                            }`}
                          >
                            {report.trackingCode}
                          </span>
                          {isNew && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-bold bg-red-500 text-white">
                              NEW
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-sm font-medium truncate ${
                            isSelected ? 'text-white' : 'text-forest-900'
                          }`}
                        >
                          {report.region} &middot; {report.district}
                        </p>
                        <p
                          className={`text-xs mt-0.5 ${
                            isSelected ? 'text-gold-200' : 'text-earth-400'
                          }`}
                        >
                          {format(new Date(report.submittedAt), 'dd MMM yyyy, HH:mm')}
                        </p>
                      </div>
                      <div className="flex-shrink-0 mt-0.5">
                        <StatusBadge status={report.status} type="report" />
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* ── Right Panel: Detail ──────────────────────────────────────────── */}
        <div
          className="flex-1 overflow-y-auto bg-white border border-earth-200 rounded-xl shadow-sm"
        >
          {!selectedReport ? (
            <div className="h-full flex items-center justify-center">
              <EmptyState
                title="Select a report to view details"
                description="Click any report in the list to review its details, video evidence, and take action."
              />
            </div>
          ) : (
            <div className="flex flex-col">
              {/* ── Map Section ────────────────────────────────────────────── */}
              <div style={{ height: '300px' }} className="relative flex-shrink-0">
                <MapContainer
                  center={[selectedReport.gpsCoordinates.lat, selectedReport.gpsCoordinates.lng]}
                  zoom={12}
                  style={{ height: '300px', width: '100%' }}
                  key={selectedReport.id}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />

                  {/* Report marker */}
                  <Marker
                    position={[
                      selectedReport.gpsCoordinates.lat,
                      selectedReport.gpsCoordinates.lng,
                    ]}
                  >
                    <Popup>{selectedReport.trackingCode}</Popup>
                  </Marker>

                  {/* 5 km radius circle */}
                  <Circle
                    center={[
                      selectedReport.gpsCoordinates.lat,
                      selectedReport.gpsCoordinates.lng,
                    ]}
                    radius={5000}
                    pathOptions={{ color: '#3B82F6', fillColor: '#3B82F6', fillOpacity: 0.2 }}
                  />

                  {/* Nearby concession gold dot markers */}
                  {selectedReport.nearbyConcessions.map((c) => {
                    // Offset by distanceKm in a rough cardinal direction for visual spread
                    const angle = (selectedReport.nearbyConcessions.indexOf(c) * 72 * Math.PI) / 180
                    const offsetLat = selectedReport.gpsCoordinates.lat + (c.distanceKm / 111) * Math.cos(angle)
                    const offsetLng =
                      selectedReport.gpsCoordinates.lng +
                      (c.distanceKm / (111 * Math.cos((selectedReport.gpsCoordinates.lat * Math.PI) / 180))) *
                        Math.sin(angle)
                    return (
                      <Marker key={c.licenseNumber} position={[offsetLat, offsetLng]} icon={goldDotIcon}>
                        <Popup>
                          <strong>{c.licenseNumber}</strong>
                          <br />
                          {c.holderName}
                          <br />
                          {c.distanceKm} km away
                        </Popup>
                      </Marker>
                    )
                  })}
                </MapContainer>
              </div>

              <div className="p-6 space-y-6">
                {/* ── Video Section ─────────────────────────────────────────── */}
                <div>
                  <h3 className="font-display font-bold text-forest-900 text-base mb-2">
                    Video Evidence
                  </h3>
                  {selectedReport.videoUrl ? (
                    <video
                      src={selectedReport.videoUrl}
                      controls
                      className="w-full rounded-lg"
                      style={{ maxHeight: '200px' }}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center bg-earth-100 rounded-lg py-8 gap-2 text-earth-400">
                      <CameraOff size={32} />
                      <span className="text-sm">Video unavailable</span>
                    </div>
                  )}
                </div>

                {/* ── Description & Metadata ────────────────────────────────── */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="font-display font-bold text-forest-900 text-base">
                      Report Details
                    </h3>
                    <LanguageBadge lang={selectedReport.language} />
                  </div>
                  <p className="text-sm text-earth-700 leading-relaxed mb-4">
                    {selectedReport.description}
                  </p>
                  <dl className="grid grid-cols-1 gap-1.5 text-sm">
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-32 flex-shrink-0">Submitted:</dt>
                      <dd className="text-earth-800 font-medium">
                        {format(new Date(selectedReport.submittedAt), 'dd MMM yyyy, HH:mm')}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-32 flex-shrink-0">Tracking Code:</dt>
                      <dd className="font-mono text-earth-800">{selectedReport.trackingCode}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-32 flex-shrink-0">Reporter:</dt>
                      <dd className="text-earth-800">
                        Anonymous{' '}
                        <span className="font-mono text-xs text-earth-500">
                          (ID: {selectedReport.reporterHash.slice(0, 8)}...)
                        </span>
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-32 flex-shrink-0">Location:</dt>
                      <dd className="text-earth-800">
                        {selectedReport.region}, {selectedReport.district}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* ── Nearby Licensed Concessions ───────────────────────────── */}
                {selectedReport.nearbyConcessions.length > 0 && (
                  <div>
                    <h3 className="font-display font-bold text-forest-900 text-base mb-3">
                      Nearby Licensed Concessions
                    </h3>
                    <div className="overflow-hidden rounded-lg border border-earth-200">
                      <table className="w-full text-sm">
                        <thead>
                          <tr>
                            <th className="table-header-cell rounded-tl-lg">License #</th>
                            <th className="table-header-cell">Holder Name</th>
                            <th className="table-header-cell rounded-tr-lg">Distance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-earth-100 bg-white">
                          {selectedReport.nearbyConcessions.map((c) => (
                            <tr key={c.licenseNumber} className="table-row-hover">
                              <td className="px-4 py-2.5">
                                <span className="font-mono text-xs text-earth-700">
                                  {c.licenseNumber}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-earth-800">{c.holderName}</td>
                              <td className="px-4 py-2.5 text-earth-600">{c.distanceKm} km</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ── Admin Review Section ──────────────────────────────────── */}
                <div className="border border-earth-200 rounded-xl p-5 bg-earth-50 space-y-4">
                  <h3 className="font-display font-bold text-forest-900 text-base">
                    Admin Review
                  </h3>

                  {/* Credibility verdict radio */}
                  <div>
                    <p className="text-sm font-medium text-earth-700 mb-2">Credibility Assessment</p>
                    <div className="flex flex-col gap-2">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="radio"
                          name="verdict"
                          value="CREDIBLE"
                          checked={verdict === 'CREDIBLE'}
                          onChange={() => setVerdict('CREDIBLE')}
                          className="accent-forest-600 w-4 h-4"
                        />
                        <span className="flex items-center gap-1.5 text-sm text-earth-800">
                          <CheckCircle size={15} className="text-forest-500" />
                          Credible Report
                        </span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="radio"
                          name="verdict"
                          value="FALSE"
                          checked={verdict === 'FALSE'}
                          onChange={() => setVerdict('FALSE')}
                          className="accent-red-500 w-4 h-4"
                        />
                        <span className="flex items-center gap-1.5 text-sm text-earth-800">
                          <XCircle size={15} className="text-red-500" />
                          False Report / Insufficient Evidence
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Review notes */}
                  <div>
                    <label className="block text-sm font-medium text-earth-700 mb-1">
                      Review Notes <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      rows={3}
                      placeholder="Add your review notes (min. 10 characters)..."
                      className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
                    />
                    {reviewNotes.length > 0 && reviewNotes.length < 10 && (
                      <p className="text-xs text-red-500 mt-1">
                        Minimum 10 characters required.
                      </p>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      onClick={handleSaveReview}
                      disabled={reviewNotes.length < 10 || updateMutation.isPending}
                      className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Save Review
                    </button>

                    <button
                      onClick={() => setForwardConfirmOpen(true)}
                      disabled={!canForward || updateMutation.isPending}
                      className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="flex items-center gap-1.5">
                        <Send size={14} />
                        Forward to Authorities
                      </span>
                    </button>

                    <button
                      onClick={() => setDismissModalOpen(true)}
                      disabled={updateMutation.isPending}
                      className="btn-danger disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Dismiss Report
                    </button>
                  </div>

                  {selectedReport.status === 'FORWARDED' && selectedReport.forwardedTo && (
                    <div className="flex items-start gap-2 bg-forest-50 border border-forest-200 rounded-lg px-4 py-3 text-sm text-forest-700">
                      <CheckCircle size={16} className="text-forest-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-medium">Forwarded to: </span>
                        {selectedReport.forwardedTo.join(', ')}
                        {selectedReport.forwardedAt && (
                          <span className="text-forest-500 ml-1">
                            on {format(new Date(selectedReport.forwardedAt), 'dd MMM yyyy, HH:mm')}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {!canForward && selectedReport.status !== 'FORWARDED' && verdict === 'CREDIBLE' && selectedReport.status !== 'UNDER_REVIEW' && (
                    <p className="text-xs text-earth-500 flex items-center gap-1">
                      <AlertTriangle size={12} />
                      Save review first to enable forwarding.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Forward Confirm Dialog ────────────────────────────────────────────── */}
      <ConfirmDialog
        open={forwardConfirmOpen}
        onClose={() => setForwardConfirmOpen(false)}
        onConfirm={handleForwardConfirm}
        title="Forward Report to Authorities"
        description="This report will be forwarded to: Minerals Commission, Ghana Police Service, Operation Halt. The anonymous reporter will receive a notification that their report has been actioned."
        confirmLabel="Forward Report"
        loading={updateMutation.isPending}
      />

      {/* ── Dismiss Modal ─────────────────────────────────────────────────────── */}
      <Modal
        open={dismissModalOpen}
        onClose={() => setDismissModalOpen(false)}
        title="Dismiss Report"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Please provide a reason for dismissing this report. This will be recorded in the
            audit log.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Dismissal Reason <span className="text-red-500">*</span>
            </label>
            <textarea
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              rows={4}
              placeholder="Enter reason for dismissal..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 placeholder-earth-400 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDismissModalOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              onClick={handleDismissSubmit}
              disabled={dismissReason.trim().length < 5 || updateMutation.isPending}
              className="btn-danger disabled:opacity-50"
            >
              Confirm Dismissal
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
