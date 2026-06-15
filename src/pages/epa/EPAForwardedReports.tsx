import React, { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MapContainer, TileLayer, Marker, Circle, Popup } from 'react-leaflet'
import L from 'leaflet'
import { format, differenceInHours } from 'date-fns'
import {
  Inbox,
  Clock,
  Send,
  BarChart2,
  CameraOff,
  ChevronDown,
  CheckCircle,
  Search,
} from 'lucide-react'
import toast from 'react-hot-toast'

import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

import { getReports, updateReport } from '@/api/reports'
import type { IntelligenceReport } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'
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
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${map[lang]}`}>
      {lang}
    </span>
  )
}

const REGIONS = ['All Regions', 'Ashanti', 'Western', 'Eastern', 'Northern', 'Volta', 'Central', 'Greater Accra']

// ── Main Component ────────────────────────────────────────────────────────────
export default function EPAForwardedReports() {
  const queryClient = useQueryClient()

  const [regionFilter, setRegionFilter] = useState('All Regions')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Close Investigation modal
  const [closeModalOpen, setCloseModalOpen] = useState(false)
  const [closeNotes, setCloseNotes] = useState('')

  const { data: allReports = [], isLoading } = useQuery({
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

  // Filter to FORWARDED only
  const forwardedReports = useMemo(() => {
    let list = allReports.filter((r) => r.status === 'FORWARDED')
    if (regionFilter !== 'All Regions') list = list.filter((r) => r.region === regionFilter)
    list.sort((a, b) => {
      const diff = new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      return sort === 'newest' ? diff : -diff
    })
    return list
  }, [allReports, regionFilter, sort])

  const selectedReport = forwardedReports.find((r) => r.id === selectedId) ?? null

  const totalForwarded = forwardedReports.length
  const underInvestigation = allReports.filter(
    (r) => r.status === 'UNDER_REVIEW' && r.reviewNotes?.startsWith('EPA:')
  ).length
  const avgForwardedAge = useMemo(() => {
    if (!forwardedReports.length) return 0
    const avg =
      forwardedReports.reduce(
        (sum, r) => sum + differenceInHours(new Date(), new Date(r.submittedAt)),
        0
      ) / forwardedReports.length
    return Math.round(avg / 24)
  }, [forwardedReports])

  const handleMarkUnderInvestigation = () => {
    if (!selectedReport) return
    updateMutation.mutate(
      {
        id: selectedReport.id,
        updates: {
          status: 'UNDER_REVIEW',
          reviewNotes: 'EPA: Under investigation',
          reviewedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          toast.success('Report marked as under investigation.')
          setSelectedId(null)
        },
      }
    )
  }

  const handleCloseInvestigation = () => {
    if (!selectedReport || closeNotes.trim().length < 10) return
    updateMutation.mutate(
      {
        id: selectedReport.id,
        updates: {
          status: 'DISMISSED',
          reviewNotes: `EPA: Investigation closed. ${closeNotes}`,
          reviewedAt: new Date().toISOString(),
        },
      },
      {
        onSuccess: () => {
          setCloseModalOpen(false)
          setCloseNotes('')
          toast.success('Investigation closed.')
          setSelectedId(null)
        },
      }
    )
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageHeader
        title="Forwarded Intelligence Reports"
        subtitle="Reports forwarded by MineRight Admin for EPA action"
      />

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-28 rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              title="Forwarded Reports"
              value={totalForwarded}
              icon={<Inbox size={20} className="text-gold-600" />}
            />
            <StatCard
              title="Under Investigation"
              value={underInvestigation}
              icon={<Search size={20} className="text-gold-600" />}
              badge={underInvestigation > 0 ? { text: 'Active', variant: 'info' } : undefined}
            />
            <StatCard
              title="Avg Age (Days)"
              value={avgForwardedAge}
              icon={<Clock size={20} className="text-gold-600" />}
            />
            <StatCard
              title="Total Reports"
              value={allReports.filter((r) => r.status === 'FORWARDED').length}
              icon={<BarChart2 size={20} className="text-gold-600" />}
            />
          </>
        )}
      </div>

      {/* Split View */}
      <div className="flex flex-1 min-h-0 gap-4 overflow-hidden">
        {/* Left panel — report list */}
        <div
          className="flex flex-col bg-white border border-earth-200 rounded-xl shadow-sm overflow-hidden"
          style={{ width: '40%', flexShrink: 0 }}
        >
          {/* Filters */}
          <div className="px-4 py-3 border-b border-earth-200 bg-earth-50 flex items-center gap-2 flex-wrap">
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

            <div className="relative ml-auto">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as 'newest' | 'oldest')}
                className="appearance-none bg-white border border-earth-200 rounded-lg text-sm text-earth-700 px-3 py-1.5 pr-7 focus:outline-none focus:ring-2 focus:ring-gold-400"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
              <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-earth-400 pointer-events-none" />
            </div>
          </div>

          {/* Report cards */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonBlock key={i} className="h-20 rounded-lg" />
                ))}
              </div>
            ) : forwardedReports.length === 0 ? (
              <EmptyState
                title="No forwarded reports"
                description="No reports have been forwarded for EPA action yet."
              />
            ) : (
              forwardedReports.map((report) => {
                const isSelected = selectedId === report.id
                return (
                  <button
                    key={report.id}
                    onClick={() => setSelectedId(report.id)}
                    className={`w-full text-left px-4 py-3 border-b border-earth-100 transition-colors relative ${
                      isSelected
                        ? 'bg-forest-800 border-l-4 border-l-gold-500'
                        : 'hover:bg-forest-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <span className={`font-mono text-xs ${isSelected ? 'text-gold-300' : 'text-earth-500'}`}>
                          {report.trackingCode}
                        </span>
                        <p className={`text-sm font-medium truncate mt-0.5 ${isSelected ? 'text-white' : 'text-forest-900'}`}>
                          {report.region} &middot; {report.district}
                        </p>
                        <p className={`text-xs mt-0.5 ${isSelected ? 'text-gold-200' : 'text-earth-400'}`}>
                          {format(new Date(report.submittedAt), 'dd MMM yyyy, HH:mm')}
                        </p>
                      </div>
                      <div className="flex-shrink-0 mt-0.5">
                        <StatusBadge status={report.status} type="report" />
                      </div>
                    </div>
                    {report.forwardedTo && (
                      <p className={`text-xs mt-1 ${isSelected ? 'text-forest-200' : 'text-earth-400'}`}>
                        Fwd to: {report.forwardedTo.join(', ')}
                      </p>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right panel — detail */}
        <div className="flex-1 overflow-y-auto bg-white border border-earth-200 rounded-xl shadow-sm">
          {!selectedReport ? (
            <div className="h-full flex items-center justify-center">
              <EmptyState
                title="Select a report to view details"
                description="Click any forwarded report in the list to review its details and take EPA action."
              />
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Map */}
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
                  <Marker position={[selectedReport.gpsCoordinates.lat, selectedReport.gpsCoordinates.lng]}>
                    <Popup>{selectedReport.trackingCode}</Popup>
                  </Marker>
                  <Circle
                    center={[selectedReport.gpsCoordinates.lat, selectedReport.gpsCoordinates.lng]}
                    radius={5000}
                    pathOptions={{ color: '#3B82F6', fillColor: '#3B82F6', fillOpacity: 0.2 }}
                  />
                  {selectedReport.nearbyConcessions.map((c, idx) => {
                    const angle = (idx * 72 * Math.PI) / 180
                    const offsetLat =
                      selectedReport.gpsCoordinates.lat + (c.distanceKm / 111) * Math.cos(angle)
                    const offsetLng =
                      selectedReport.gpsCoordinates.lng +
                      (c.distanceKm /
                        (111 * Math.cos((selectedReport.gpsCoordinates.lat * Math.PI) / 180))) *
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
                {/* Video */}
                <div>
                  <h3 className="font-display font-bold text-forest-900 text-base mb-2">Video Evidence</h3>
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

                {/* Description & Metadata */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <h3 className="font-display font-bold text-forest-900 text-base">Report Details</h3>
                    <LanguageBadge lang={selectedReport.language} />
                  </div>
                  <p className="text-sm text-earth-700 leading-relaxed mb-4">
                    {selectedReport.description}
                  </p>
                  <dl className="grid grid-cols-1 gap-1.5 text-sm">
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-36 flex-shrink-0">Submitted:</dt>
                      <dd className="text-earth-800 font-medium">
                        {format(new Date(selectedReport.submittedAt), 'dd MMM yyyy, HH:mm')}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-36 flex-shrink-0">Tracking Code:</dt>
                      <dd className="font-mono text-earth-800">{selectedReport.trackingCode}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-36 flex-shrink-0">Reporter:</dt>
                      <dd className="text-earth-800">
                        Anonymous{' '}
                        <span className="font-mono text-xs text-earth-500">
                          (ID: {selectedReport.reporterHash.slice(0, 8)}...)
                        </span>
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="text-earth-500 w-36 flex-shrink-0">Location:</dt>
                      <dd className="text-earth-800">
                        {selectedReport.region}, {selectedReport.district}
                      </dd>
                    </div>
                    {selectedReport.forwardedAt && (
                      <div className="flex gap-2">
                        <dt className="text-earth-500 w-36 flex-shrink-0">Forwarded:</dt>
                        <dd className="text-earth-800">
                          {format(new Date(selectedReport.forwardedAt), 'dd MMM yyyy, HH:mm')}
                        </dd>
                      </div>
                    )}
                    {selectedReport.forwardedTo && (
                      <div className="flex gap-2">
                        <dt className="text-earth-500 w-36 flex-shrink-0">Forwarded To:</dt>
                        <dd className="text-earth-800">{selectedReport.forwardedTo.join(', ')}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Nearby concessions */}
                {selectedReport.nearbyConcessions.length > 0 && (
                  <div>
                    <h3 className="font-display font-bold text-forest-900 text-base mb-3">
                      Nearby Licensed Concessions
                    </h3>
                    <div className="overflow-hidden rounded-lg border border-earth-200">
                      <table className="w-full text-sm">
                        <thead>
                          <tr>
                            <th className="table-header-cell">License #</th>
                            <th className="table-header-cell">Holder Name</th>
                            <th className="table-header-cell">Distance</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-earth-100 bg-white">
                          {selectedReport.nearbyConcessions.map((c) => (
                            <tr key={c.licenseNumber} className="table-row-hover">
                              <td className="px-4 py-2.5">
                                <span className="font-mono text-xs text-earth-700">{c.licenseNumber}</span>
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

                {/* EPA Action Panel */}
                <div className="border border-earth-200 rounded-xl p-5 bg-earth-50 space-y-4">
                  <h3 className="font-display font-bold text-forest-900 text-base">EPA Actions</h3>

                  {selectedReport.reviewNotes && (
                    <div className="bg-white border border-earth-200 rounded-lg p-3 text-sm">
                      <p className="text-earth-500 text-xs mb-1">Admin Review Notes</p>
                      <p className="text-earth-700">{selectedReport.reviewNotes}</p>
                    </div>
                  )}

                  {selectedReport.credibilityVerdict && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-earth-500">Credibility:</span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          selectedReport.credibilityVerdict === 'CREDIBLE'
                            ? 'bg-forest-100 text-forest-700'
                            : 'bg-red-50 text-red-600'
                        }`}
                      >
                        {selectedReport.credibilityVerdict}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      onClick={handleMarkUnderInvestigation}
                      disabled={updateMutation.isPending || selectedReport.status !== 'FORWARDED'}
                      className="btn-primary text-sm disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Search size={14} />
                      Mark Under Investigation
                    </button>
                    <button
                      onClick={() => { setCloseNotes(''); setCloseModalOpen(true) }}
                      disabled={updateMutation.isPending}
                      className="btn-danger text-sm disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <CheckCircle size={14} />
                      Close Investigation
                    </button>
                  </div>

                  {selectedReport.status === 'FORWARDED' && (
                    <div className="flex items-start gap-2 bg-forest-50 border border-forest-200 rounded-lg px-4 py-3 text-sm text-forest-700">
                      <Send size={16} className="text-forest-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <span className="font-medium">Forwarded by Admin to: </span>
                        {selectedReport.forwardedTo?.join(', ')}
                        {selectedReport.forwardedAt && (
                          <span className="text-forest-500 ml-1">
                            on {format(new Date(selectedReport.forwardedAt), 'dd MMM yyyy, HH:mm')}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Close Investigation Modal */}
      <Modal
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        title="Close Investigation"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Close the EPA investigation for report{' '}
            <span className="font-mono font-semibold">{selectedReport?.trackingCode}</span>. Please
            provide outcome notes.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Outcome Notes <span className="text-red-500">*</span>
            </label>
            <textarea
              value={closeNotes}
              onChange={(e) => setCloseNotes(e.target.value)}
              rows={4}
              placeholder="Describe the investigation outcome and findings (min. 10 characters)..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400 resize-none"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setCloseModalOpen(false)} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={closeNotes.trim().length < 10 || updateMutation.isPending}
              onClick={handleCloseInvestigation}
              className="btn-danger disabled:opacity-50"
            >
              Close Investigation
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
