import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { MapContainer, TileLayer, Marker, Polygon, Popup } from 'react-leaflet'
import L from 'leaflet'
import {
  AlertTriangle,
  Map,
  CheckCircle,
  Send,
  FileWarning,
  ShieldAlert,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type { ColumnDef } from '@tanstack/react-table'

import iconUrl from 'leaflet/dist/images/marker-icon.png'
import iconShadow from 'leaflet/dist/images/marker-shadow.png'

import { getGeoFenceAlerts } from '@/api/compliance'
import type { GeoFenceAlert } from '@/types'

import PageHeader from '@/components/layout/PageHeader'
import ContentCard from '@/components/layout/ContentCard'
import StatCard from '@/components/ui/StatCard'
import StatusBadge from '@/components/ui/StatusBadge'
import Modal from '@/components/ui/Modal'
import ConfirmDialog from '@/components/ui/ConfirmDialog'
import DataTable from '@/components/DataTable'

// ── Fix Leaflet default icon ──────────────────────────────────────────────────
const DefaultIcon = L.icon({
  iconUrl,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})
L.Marker.prototype.options.icon = DefaultIcon

const RedIcon = L.icon({
  iconUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41"><path d="M12.5 0C5.596 0 0 5.596 0 12.5C0 21.875 12.5 41 12.5 41C12.5 41 25 21.875 25 12.5C25 5.596 19.404 0 12.5 0Z" fill="#DC2626"/><circle cx="12.5" cy="12.5" r="5" fill="white"/></svg>'
  )}`,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

// ── Distance color ────────────────────────────────────────────────────────────
function distanceColor(meters: number, severity: string): string {
  if (severity === 'RESOLVED') return 'text-forest-600'
  if (meters < 50) return 'text-red-600'
  if (meters <= 100) return 'text-gold-600'
  return 'text-earth-600'
}

// ── Map Modal ─────────────────────────────────────────────────────────────────
function AlertMapModal({
  alert,
  open,
  onClose,
}: {
  alert: GeoFenceAlert | null
  open: boolean
  onClose: () => void
}) {
  if (!alert || !open) return null

  const waterBodyPositions: [number, number][] = alert.waterBodyPolygon.map(
    (p) => [p.lat, p.lng]
  )

  return (
    <Modal open={open} onClose={onClose} title={`Map — ${alert.companyName}`} maxWidth="740px">
      <div className="space-y-3">
        <div className="flex items-center gap-4 text-sm text-earth-600 flex-wrap">
          <span>
            License:{' '}
            <span className="font-mono font-semibold text-earth-800">{alert.licenseNumber}</span>
          </span>
          <span>Water Body: <strong>{alert.waterBodyName}</strong></span>
          <span>
            Distance:{' '}
            <span className={`font-bold ${distanceColor(alert.distanceMeters, alert.severity)}`}>
              {alert.distanceMeters}m
            </span>
          </span>
          <StatusBadge status={alert.severity} type="alert" />
        </div>

        <div className="rounded-xl overflow-hidden border border-earth-200">
          <MapContainer
            center={[alert.miningLocation.lat, alert.miningLocation.lng]}
            zoom={14}
            style={{ height: '350px', width: '100%' }}
            key={alert.id}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            />

            {/* Mining site marker (red) */}
            <Marker
              position={[alert.miningLocation.lat, alert.miningLocation.lng]}
              icon={RedIcon}
            >
              <Popup>
                <strong>Mining Site</strong>
                <br />
                {alert.companyName}
                <br />
                <span className="font-mono text-xs">{alert.licenseNumber}</span>
              </Popup>
            </Marker>

            {/* Water body polygon (blue) */}
            <Polygon
              positions={waterBodyPositions}
              pathOptions={{
                color: '#2563EB',
                fillColor: '#3B82F6',
                fillOpacity: 0.25,
                weight: 2,
              }}
            >
              <Popup>{alert.waterBodyName}</Popup>
            </Polygon>
          </MapContainer>
        </div>

        <div className="bg-earth-50 rounded-lg p-3 text-xs text-earth-600 flex items-center gap-2">
          <ShieldAlert size={14} className="text-red-500 flex-shrink-0" />
          Measured distance from mining operation boundary to protected water body:{' '}
          <span className={`font-bold ml-1 ${distanceColor(alert.distanceMeters, alert.severity)}`}>
            {alert.distanceMeters}m
          </span>
          {alert.distanceMeters < 100 && (
            <span className="ml-1 text-red-600 font-medium">— Below 100m regulatory minimum</span>
          )}
        </div>

        <div className="flex justify-end">
          <button onClick={onClose} className="btn-ghost">
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function EPAGeoFenceAlerts() {
  const [mapAlert, setMapAlert] = useState<GeoFenceAlert | null>(null)
  const [mapOpen, setMapOpen] = useState(false)

  const [ackAlert, setAckAlert] = useState<GeoFenceAlert | null>(null)
  const [warningAlert, setWarningAlert] = useState<GeoFenceAlert | null>(null)

  const [dispatchAlert, setDispatchAlert] = useState<GeoFenceAlert | null>(null)
  const [dispatchInspector, setDispatchInspector] = useState('')
  const [dispatchDate, setDispatchDate] = useState('')

  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['geoFenceAlerts'],
    queryFn: getGeoFenceAlerts,
  })

  const total = alerts.length
  const critical = alerts.filter((a) => a.severity === 'CRITICAL').length
  const warning = alerts.filter((a) => a.severity === 'WARNING').length
  const resolved = alerts.filter((a) => a.severity === 'RESOLVED').length

  const columns: ColumnDef<GeoFenceAlert, unknown>[] = [
    {
      header: 'Alert ID',
      accessorKey: 'id',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-earth-600">{getValue() as string}</span>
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
        <span className="font-mono text-xs bg-earth-100 text-earth-700 px-2 py-1 rounded-full">
          {getValue() as string}
        </span>
      ),
    },
    {
      header: 'Water Body',
      accessorKey: 'waterBodyName',
    },
    {
      header: 'Distance (m)',
      accessorKey: 'distanceMeters',
      cell: ({ row }) => {
        const d = row.original.distanceMeters
        const s = row.original.severity
        return (
          <span className={`font-bold text-sm ${distanceColor(d, s)}`}>{d}m</span>
        )
      },
    },
    {
      header: 'Alert Date',
      accessorKey: 'alertDate',
      cell: ({ getValue }) => (
        <span className="text-sm text-earth-700">
          {format(parseISO(getValue() as string), 'dd MMM yyyy')}
        </span>
      ),
    },
    {
      header: 'Severity',
      accessorKey: 'severity',
      cell: ({ getValue }) => <StatusBadge status={getValue() as string} type="alert" />,
    },
    {
      header: 'Actions',
      id: 'actions',
      cell: ({ row }) => {
        const a = row.original
        return (
          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => { setMapAlert(a); setMapOpen(true) }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-forest-700 bg-forest-50 border border-forest-200 rounded-lg hover:bg-forest-100 transition-colors"
            >
              <Map size={12} />
              View Map
            </button>
            <button
              onClick={() => setAckAlert(a)}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-earth-700 bg-white border border-earth-200 rounded-lg hover:bg-earth-50 transition-colors"
            >
              <CheckCircle size={12} />
              Acknowledge
            </button>
            <button
              onClick={() => { setDispatchAlert(a); setDispatchInspector(''); setDispatchDate('') }}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Send size={12} />
              Dispatch
            </button>
            <button
              onClick={() => setWarningAlert(a)}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
            >
              <FileWarning size={12} />
              Formal Warning
            </button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Geo-Fence Alerts"
        subtitle="Mining operations near protected water bodies"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Alerts"
          value={isLoading ? '—' : total}
          icon={<AlertTriangle size={18} className="text-gold-600" />}
        />
        <StatCard
          title="Critical (<50m)"
          value={isLoading ? '—' : critical}
          icon={<ShieldAlert size={18} className="text-gold-600" />}
          badge={critical > 0 ? { text: 'Immediate action', variant: 'danger' } : undefined}
        />
        <StatCard
          title="Warning (50-100m)"
          value={isLoading ? '—' : warning}
          icon={<AlertTriangle size={18} className="text-gold-600" />}
          badge={warning > 0 ? { text: 'Monitor closely', variant: 'warning' } : undefined}
        />
        <StatCard
          title="Resolved"
          value={isLoading ? '—' : resolved}
          icon={<CheckCircle size={18} className="text-gold-600" />}
        />
      </div>

      {/* Table */}
      <ContentCard>
        <DataTable
          columns={columns}
          data={alerts}
          isLoading={isLoading}
          pageSize={15}
        />
      </ContentCard>

      {/* Map Modal */}
      <AlertMapModal
        alert={mapAlert}
        open={mapOpen}
        onClose={() => setMapOpen(false)}
      />

      {/* Acknowledge Confirm */}
      <ConfirmDialog
        open={!!ackAlert}
        onClose={() => setAckAlert(null)}
        onConfirm={() => {
          setAckAlert(null)
          toast.success('Alert acknowledged.')
        }}
        title="Acknowledge Alert"
        description={`Acknowledge geo-fence alert for ${ackAlert?.companyName} — ${ackAlert?.waterBodyName}? This records your acknowledgement in the system.`}
        confirmLabel="Acknowledge"
      />

      {/* Formal Warning Confirm */}
      <ConfirmDialog
        open={!!warningAlert}
        onClose={() => setWarningAlert(null)}
        onConfirm={() => {
          setWarningAlert(null)
          toast.success('Formal warning notice generated (PDF mock).')
        }}
        title="Issue Formal Warning"
        description={`Issue a formal written warning notice to ${warningAlert?.companyName} regarding proximity to ${warningAlert?.waterBodyName}?`}
        confirmLabel="Issue Warning"
        variant="danger"
      />

      {/* Dispatch Inspector Modal */}
      <Modal
        open={!!dispatchAlert}
        onClose={() => setDispatchAlert(null)}
        title="Dispatch Inspector"
        maxWidth="500px"
      >
        <div className="space-y-4">
          <p className="text-sm text-earth-600">
            Dispatch an inspector to{' '}
            <strong>{dispatchAlert?.companyName}</strong> (
            <span className="font-mono">{dispatchAlert?.licenseNumber}</span>) regarding
            proximity to <strong>{dispatchAlert?.waterBodyName}</strong>.
          </p>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Inspector Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={dispatchInspector}
              onChange={(e) => setDispatchInspector(e.target.value)}
              placeholder="Enter inspector name..."
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-1">
              Inspection Date <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={dispatchDate}
              onChange={(e) => setDispatchDate(e.target.value)}
              className="w-full border border-earth-200 rounded-lg px-3 py-2 text-sm text-earth-800 focus:outline-none focus:ring-2 focus:ring-gold-400"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDispatchAlert(null)} className="btn-ghost">
              Cancel
            </button>
            <button
              disabled={!dispatchInspector.trim() || !dispatchDate}
              onClick={() => {
                setDispatchAlert(null)
                toast.success(`Inspector dispatched: ${dispatchInspector} on ${dispatchDate}.`)
              }}
              className="btn-primary disabled:opacity-50"
            >
              Dispatch Inspector
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
