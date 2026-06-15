// ─── Auth ─────────────────────────────────────────────────────────────────────

export type UserRole = 'MINERIGHT_ADMIN' | 'MINERALS_COMMISSION' | 'EPA_OFFICER'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
  avatarInitials: string
}

// ─── Application / License Pipeline ──────────────────────────────────────────

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'DISTRICT_REVIEW'
  | 'GAZETTE'
  | 'OBJECTION_PERIOD'
  | 'COMMISSION_REVIEW'
  | 'MINISTER_DECISION'
  | 'APPROVED'
  | 'REJECTED'

export type MineralType =
  | 'Gold'
  | 'Diamond'
  | 'Bauxite'
  | 'Manganese'
  | 'Iron Ore'
  | 'Chromite'
  | 'Limestone'
  | 'Silica Sand'

export interface ApplicationStatusEntry {
  status: ApplicationStatus
  timestamp: string
  actor: string
  note?: string
}

export interface LicenseApplication {
  id: string
  applicantName: string
  applicantPhone: string
  applicantGhanaCard: string
  region: string
  district: string
  gpsCoordinates: { lat: number; lng: number }
  areaAcres: number
  mineralType: MineralType
  proposedStartDate: string
  guarantor1: { name: string; phone: string; ghanaCard: string }
  guarantor2: { name: string; phone: string; ghanaCard: string }
  environmentalPledge: boolean
  documents: { name: string; url: string; type: string }[]
  status: ApplicationStatus
  statusHistory: ApplicationStatusEntry[]
  submittedAt: string
  daysWaiting: number
  internalNotes: { author: string; note: string; createdAt: string }[]
  gazettePublishedAt?: string
  objectionDeadline?: string
}

// ─── Intelligence Reports ─────────────────────────────────────────────────────

export type ReportStatus = 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'FORWARDED' | 'DISMISSED'

export interface IntelligenceReport {
  id: string
  trackingCode: string
  region: string
  district: string
  gpsCoordinates: { lat: number; lng: number }
  description: string
  language: 'English' | 'Twi' | 'Dagbani'
  videoUrl?: string
  reporterHash: string
  status: ReportStatus
  submittedAt: string
  reviewedAt?: string
  reviewNotes?: string
  forwardedAt?: string
  forwardedTo?: string[]
  credibilityVerdict?: 'CREDIBLE' | 'FALSE'
  nearbyConcessions: { licenseNumber: string; holderName: string; distanceKm: number }[]
}

// ─── Companies ────────────────────────────────────────────────────────────────

export type CompanyTier = 'TIER_1_GOLD' | 'TIER_2_VERIFIED' | 'PENDING'
export type CompanyStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION'

export interface MiningCompany {
  id: string
  name: string
  registrationNumber: string
  contactEmail: string
  contactPhone: string
  address: string
  tier: CompanyTier
  rating: number
  ratingHistory: number[]
  isVerified: boolean
  status: CompanyStatus
  activeDeployments: number
  pendingDocuments: number
  joinedDate: string
  documents: {
    registrationCertificate: boolean
    epaPermit: boolean
    mineralsCommissionLicence: boolean
    equipmentProof: boolean
    insuranceCertificate: boolean
  }
  deploymentHistory: {
    id: string
    landownerName: string
    region: string
    startDate: string
    endDate?: string
    outcome?: string
  }[]
}

// ─── Revenue ──────────────────────────────────────────────────────────────────

export type TransferStatus = 'SUCCESS' | 'PENDING' | 'FAILED'

export interface RevenueTransaction {
  id: string
  goldbodSaleId: string
  licenseNumber: string
  grossAmount: number
  agencyCost: number
  netAmount: number
  landownerShare: number
  graShare: number
  platformFee: number
  momoReference: string
  transferStatus: TransferStatus
  landownerTransfer: { reference: string; status: TransferStatus; amount: number }
  graTransfer: { reference: string; status: TransferStatus; amount: number }
  platformTransfer: { reference: string; status: TransferStatus; amount: number }
  timestamp: string
}

// ─── Users ────────────────────────────────────────────────────────────────────

export type UserAccountRole = 'LANDOWNER' | 'COMPANY_REP' | 'CITIZEN'
export type GhanaCardStatus = 'VERIFIED' | 'PENDING' | 'FAILED'
export type AccountStatus = 'ACTIVE' | 'SUSPENDED'
export type LanguagePreference = 'EN' | 'TW' | 'DAG'

export interface PlatformUser {
  id: string
  fullName: string
  phoneNumber: string
  ghanaCardNumber: string
  role: UserAccountRole
  ghanaCardStatus: GhanaCardStatus
  accountStatus: AccountStatus
  registeredDate: string
  languagePreference: LanguagePreference
  activeLicenses: number
  earnings: number
  activityLog: { action: string; timestamp: string; ip?: string }[]
}

// ─── Notifications ────────────────────────────────────────────────────────────

export type NotificationChannel = 'PUSH' | 'SMS'
export type AudienceSegment =
  | 'ALL_USERS'
  | 'BY_REGION'
  | 'BY_ROLE'
  | 'BY_LICENSE_STATUS'
  | 'SPECIFIC_USER'

export interface NotificationRecord {
  id: string
  title: string
  messageEn: string
  messageTw?: string
  messageDag?: string
  audience: AudienceSegment
  audienceDetail?: string
  channels: NotificationChannel[]
  recipientsCount: number
  deliveredCount: number
  sentAt: string
  scheduledFor?: string
}

// ─── EPA ──────────────────────────────────────────────────────────────────────

export type ComplianceStatus = 'PENDING_REVIEW' | 'REVIEWED' | 'FLAGGED' | 'CERTIFIED'
export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'RESOLVED'

export interface ComplianceSubmission {
  id: string
  companyName: string
  licenseNumber: string
  region: string
  submittedDate: string
  checklistScore: number
  status: ComplianceStatus
  items: {
    id: string
    label: string
    result: 'COMPLIANT' | 'NON_COMPLIANT' | 'NA'
  }[]
}

export interface GeoFenceAlert {
  id: string
  companyName: string
  licenseNumber: string
  waterBodyName: string
  distanceMeters: number
  alertDate: string
  severity: AlertSeverity
  miningLocation: { lat: number; lng: number }
  waterBodyPolygon: { lat: number; lng: number }[]
  inspectorName?: string
  inspectionDate?: string
}

export interface EPACertificate {
  id: string
  companyName: string
  licenseNumber: string
  issueDate: string
  expiryDate: string
  status: 'VALID' | 'EXPIRED' | 'REVOKED'
}

// ─── Site Visits ──────────────────────────────────────────────────────────────

export type VisitOutcome = 'SCHEDULED' | 'VISITED' | 'UNABLE_TO_ATTEND' | 'RESCHEDULED'

export interface SiteVisit {
  id: string
  applicationId: string
  applicantName: string
  region: string
  district: string
  officerName: string
  scheduledDate: string
  notes?: string
  outcome: VisitOutcome
}
