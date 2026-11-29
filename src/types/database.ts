export type UserRole = 'owner' | 'admin' | 'manager' | 'operator' | 'consultant'

export interface User {
  id: string
  email: string
  name?: string
  avatar?: string
  is_platform_admin?: boolean
  created: string
  updated: string
}

// Fundação comercial (licenças por empresa) — escrita exclusiva do backend.
export type LicenseModality = 'lifetime_waiver' | 'trial' | 'standard' | 'enterprise'

export interface CompanyLicense {
  id: string
  company_id: string
  modality: LicenseModality
  start_date?: string
  expiry_date?: string
  notes?: string
  granted_by?: string
  created: string
  updated: string
}

export interface Company {
  id: string
  name: string
  trade_name?: string
  document?: string
  email?: string
  phone?: string
  default_daily_rate_cents: number // default e.g. 7000 = R$ 70,00
  created_by: string
  created: string
  updated: string
}

export interface CompanyMember {
  id: string
  company_id: string
  user_id: string
  role: UserRole
  created: string
  updated: string
  expand?: {
    user_id?: User
    company_id?: Company
  }
}

export interface Property {
  id: string
  company_id: string
  name: string
  location?: string
  coordinates?: string
  total_area_ha?: number
  productive_area_ha?: number
  preservation_area_ha?: number
  notes?: string
  is_active: boolean
  created_by: string
  created: string
  updated: string
}

export type CropCycle = 'perennial' | 'annual' | 'semi_perennial' | 'intercropped'

export interface Crop {
  id: string
  company_id: string
  name: string
  scientific_name?: string
  cycle_type?: CropCycle
  variety?: string
  notes?: string
  created_by: string
  created: string
  updated: string
}

export type ProjectType =
  | 'construction'
  | 'infrastructure'
  | 'land_preparation'
  | 'planting'
  | 'irrigation'
  | 'nursery'
  | 'other'

export type ProjectStatus = 'planned' | 'in_progress' | 'completed' | 'paused'

export interface Project {
  id: string
  company_id: string
  property_id: string
  crop_id?: string
  name: string
  project_type: ProjectType
  status: ProjectStatus
  budget_cents?: number
  responsible?: string
  start_date?: string
  end_date?: string
  notes?: string
  created_by: string
  created: string
  updated: string
  expand?: {
    property_id?: Property
    crop_id?: Crop
  }
}

export interface ExpenseCategory {
  id: string
  company_id: string
  name: string
  type?: 'expense' | 'investment' | 'both'
  is_default: boolean
  created: string
  updated: string
}

export type WorkerType = 'occasional' | 'permanent'

export interface Worker {
  id: string
  company_id: string
  name: string
  worker_type: WorkerType
  phone?: string
  document?: string
  custom_daily_rate_cents?: number
  is_active: boolean
  notes?: string
  created_by: string
  created: string
  updated: string
}

export interface DailyWorkRecord {
  id: string
  company_id: string
  worker_id: string
  property_id: string
  project_id?: string
  date: string
  days_worked: number
  daily_rate_cents: number
  total_amount_cents: number
  activity_description?: string
  batch_id?: string
  created_by: string
  created: string
  updated: string
  expand?: {
    worker_id?: Worker
    property_id?: Property
    project_id?: Project
  }
}

export type TransactionType = 'operational_expense' | 'investment' | 'revenue'
export type TransactionOrigin = 'manual' | 'daily_record' | 'field_diary'
export type PaymentStatus = 'pending' | 'paid'
export type PaymentMethod = 'cash' | 'pix' | 'transfer' | 'bank_slip' | 'card' | 'other'

export interface FinancialTransaction {
  id: string
  company_id: string
  property_id: string
  project_id?: string
  category_id?: string
  worker_id?: string
  daily_record_id?: string
  date: string
  transaction_type: TransactionType
  origin: TransactionOrigin
  payment_status: PaymentStatus
  amount_cents: number
  supplier_or_person?: string
  description: string
  payment_date?: string
  payment_method?: PaymentMethod
  notes?: string
  is_active: boolean
  created_by: string
  created: string
  updated: string
  expand?: {
    property_id?: Property
    project_id?: Project
    category_id?: ExpenseCategory
    worker_id?: Worker
    daily_record_id?: DailyWorkRecord
  }
}

export type FieldDiaryCostType =
  | 'labor'
  | 'fuel'
  | 'food'
  | 'transport'
  | 'materials'
  | 'equipment'
  | 'services'
  | 'other'

export const FIELD_DIARY_COST_LABELS: Record<FieldDiaryCostType, string> = {
  labor: 'Diárias (mão de obra)',
  fuel: 'Combustível',
  food: 'Alimentação',
  transport: 'Transporte',
  materials: 'Materiais',
  equipment: 'Equipamentos',
  services: 'Serviços',
  other: 'Outros',
}

export interface FieldDiaryEntryCost {
  id: string
  cost_type: FieldDiaryCostType
  description: string
  amount_cents: number
}

export interface FieldDiaryEntry {
  id: string
  company_id: string
  property_id: string
  project_id?: string
  crop_id?: string
  batch_code?: string
  date: string
  activities: string
  observations?: string
  weather?: string
  photos: string[]
  attachments: string[]
  financial_link_id?: string
  created_by: string
  created: string
  updated: string
  expand?: {
    property_id?: Property
    project_id?: Project
    crop_id?: Crop
    created_by?: User
  }
}

export interface AuditLog {
  id: string
  company_id: string
  action: string
  entity_name: string
  entity_id?: string
  details?: string
  created_by: string
  created: string
}
