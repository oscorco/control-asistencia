// Tipos de dominio compartidos entre el frontend (apps/web) y el backend (apps/api).
// Son sólo tipos (se borran en compilación), por lo que no hay dependencia de runtime.

export type Site = {
  id: string;
  name: string;
  address: string;
  city: string;
  timezone: string;
  accessControlEnabled: boolean;
  settings: SiteSettings;
};

export type SiteSettings = {
  requirePhoto: boolean;
  requireDocument: boolean;
  documentTypes: DocumentType[];
  maxVisitDurationHours: number;
  autoCheckoutEnabled: boolean;
  autoCheckoutTime: string;
  dataRetentionDays: number;
  notifyHostOnArrival: boolean;
  notifyHostOnDeparture: boolean;
  badgePrintingEnabled: boolean;
  languages: Language[];
};

export type Language = 'es' | 'en';

export type DocumentType = 'CC' | 'CE' | 'PA' | 'NIT' | 'TI';

export type User = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  siteIds: string[];
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
};

export type UserRole = 'admin' | 'receptionist' | 'security' | 'host' | 'viewer';

export type Visitor = {
  id: string;
  preRegistrationId?: string;
  siteId: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  documentType: DocumentType;
  documentNumber: string;
  photoUrl?: string;
  company?: string;
  position?: string;
  purpose: string;
  hostId: string;
  hostName: string;
  hostEmail: string;
  status: VisitorStatus;
  checkInAt?: string;
  checkOutAt?: string;
  expectedAt?: string;
  badgeNumber?: string;
  qrCode?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
};

export type VisitorStatus =
  | 'pre_registered'
  | 'checked_in'
  | 'checked_out'
  | 'expired'
  | 'cancelled'
  | 'denied';

export type PreRegistration = {
  id: string;
  siteId: string;
  visitorFirstName: string;
  visitorLastName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  visitorDocumentType: DocumentType;
  visitorDocumentNumber: string;
  visitorCompany?: string;
  visitorPosition?: string;
  purpose: string;
  hostId: string;
  hostName: string;
  hostEmail: string;
  expectedAt: string;
  expiresAt: string;
  status: PreRegistrationStatus;
  qrCode: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
};

export type PreRegistrationStatus = 'pending' | 'used' | 'expired' | 'cancelled';

export type AccessLog = {
  id: string;
  visitorId: string;
  siteId: string;
  deviceId: string;
  deviceName: string;
  direction: 'entry' | 'exit';
  method: 'qr' | 'rfid' | 'manual' | 'face';
  timestamp: string;
  success: boolean;
  errorMessage?: string;
};

export type Notification = {
  id: string;
  type: NotificationType;
  recipientId: string;
  recipientEmail: string;
  subject: string;
  message: string;
  status: 'pending' | 'sent' | 'failed';
  sentAt?: string;
  createdAt?: string;
  metadata?: Record<string, unknown>;
};

export type NotificationType =
  | 'visitor_arrived'
  | 'visitor_departed'
  | 'visitor_overdue'
  | 'pre_registration_created'
  | 'pre_registration_reminder'
  | 'access_denied'
  | 'system_alert';

export type ReportFilters = {
  siteId?: string;
  dateFrom: string;
  dateTo: string;
  hostId?: string;
  status?: VisitorStatus[];
  purpose?: string;
  search?: string;
};

export type VisitorStats = {
  totalVisitors: number;
  checkedIn: number;
  checkedOut: number;
  preRegistered: number;
  avgVisitDurationMinutes: number;
  peakHour: string;
  visitorsByDay: { date: string; count: number }[];
  visitorsByPurpose: { purpose: string; count: number }[];
  visitorsByHost: { hostId: string; hostName: string; count: number }[];
};

export type AccessDevice = {
  id: string;
  siteId: string;
  name: string;
  type: 'gate' | 'door' | 'turnstile' | 'kiosk';
  location: string;
  ipAddress?: string;
  status: 'online' | 'offline' | 'error';
  lastSeenAt: string;
  config: Record<string, unknown>;
};

export type AuditLog = {
  id: string;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress: string;
  userAgent: string;
  timestamp: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
};

// Contratos de autenticación (Fase 1).
export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type AuthSession = {
  user: User;
  tokens: AuthTokens;
};
