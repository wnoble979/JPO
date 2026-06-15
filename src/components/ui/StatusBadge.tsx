import React from 'react'

type BadgeType =
  | 'application'
  | 'report'
  | 'company'
  | 'user'
  | 'transfer'
  | 'compliance'
  | 'alert'
  | 'certificate'

interface StatusBadgeProps {
  status: string
  type?: BadgeType
}

interface BadgeStyle {
  label: string
  classes: string
}

const STATUS_MAP: Record<string, BadgeStyle> = {
  // Application statuses
  DRAFT: { label: 'Draft', classes: 'bg-earth-100 text-earth-500' },
  SUBMITTED: { label: 'Submitted', classes: 'bg-blue-50 text-blue-600' },
  DISTRICT_REVIEW: { label: 'District Review', classes: 'bg-gold-100 text-gold-600' },
  GAZETTE: { label: 'Gazette', classes: 'bg-gold-50 text-gold-600' },
  OBJECTION_PERIOD: { label: 'Objection Period', classes: 'bg-orange-50 text-orange-600' },
  COMMISSION_REVIEW: { label: 'Commission Review', classes: 'bg-purple-50 text-purple-600' },
  MINISTER_DECISION: { label: 'Minister Decision', classes: 'bg-indigo-50 text-indigo-600' },
  APPROVED: { label: 'Approved', classes: 'bg-forest-100 text-forest-700' },
  REJECTED: { label: 'Rejected', classes: 'bg-red-50 text-red-600' },

  // Report statuses
  PENDING_REVIEW: { label: 'Pending Review', classes: 'bg-gold-50 text-gold-600' },
  UNDER_REVIEW: { label: 'Under Review', classes: 'bg-blue-50 text-blue-600' },
  FORWARDED: { label: 'Forwarded', classes: 'bg-forest-100 text-forest-600' },
  DISMISSED: { label: 'Dismissed', classes: 'bg-earth-100 text-earth-500' },

  // Company statuses
  ACTIVE: { label: 'Active', classes: 'bg-forest-100 text-forest-600' },
  SUSPENDED: { label: 'Suspended', classes: 'bg-red-50 text-red-600' },
  PENDING_VERIFICATION: { label: 'Pending Verification', classes: 'bg-gold-100 text-gold-600' },
  TIER_1_GOLD: { label: 'Tier 1 Gold Partner', classes: 'bg-gold-100 text-gold-700' },
  TIER_2_VERIFIED: { label: 'Tier 2 Verified', classes: 'bg-forest-100 text-forest-700' },
  PENDING: { label: 'Pending', classes: 'bg-earth-100 text-earth-500' },

  // Transfer statuses
  SUCCESS: { label: 'Success', classes: 'bg-forest-100 text-forest-600' },
  FAILED: { label: 'Failed', classes: 'bg-red-50 text-red-600' },

  // Alert severities
  CRITICAL: { label: 'Critical', classes: 'bg-red-50 text-red-600' },
  WARNING: { label: 'Warning', classes: 'bg-gold-100 text-gold-600' },
  RESOLVED: { label: 'Resolved', classes: 'bg-forest-100 text-forest-600' },

  // Certificate statuses
  VALID: { label: 'Valid', classes: 'bg-forest-100 text-forest-600' },
  EXPIRED: { label: 'Expired', classes: 'bg-earth-100 text-earth-500' },
  REVOKED: { label: 'Revoked', classes: 'bg-red-50 text-red-600' },

  // Ghana card / verification statuses
  VERIFIED: { label: 'Verified', classes: 'bg-forest-100 text-forest-600' },
  PENDING_STATUS: { label: 'Pending', classes: 'bg-gold-100 text-gold-600' },
  FAILED_STATUS: { label: 'Failed', classes: 'bg-red-50 text-red-600' },

  // User account roles
  LANDOWNER: { label: 'Landowner', classes: 'bg-blue-50 text-blue-600' },
  COMPANY_REP: { label: 'Company Rep', classes: 'bg-purple-50 text-purple-600' },
  CITIZEN: { label: 'Citizen', classes: 'bg-earth-100 text-earth-600' },
}

function formatFallbackLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_MAP[status]

  const label = config?.label ?? formatFallbackLabel(status)
  const classes = config?.classes ?? 'bg-earth-100 text-earth-500'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}
    >
      {label}
    </span>
  )
}
