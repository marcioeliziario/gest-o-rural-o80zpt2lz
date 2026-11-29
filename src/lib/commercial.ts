import pb from '@/lib/pocketbase/client'

/**
 * Fundação comercial — Gestão Rural (MJ Digital)
 *
 * Tipos e chamadas aos endpoints de licença / perfil de plataforma no
 * backend PocketBase (pb_hooks, /backend/v1/gr/*).
 *
 * Isolamento: o admin de plataforma usa SOMENTE estes endpoints comerciais;
 * nunca as coleções rurais (projetos, despesas, trabalhadores, diário).
 */

export type LicenseModality = 'lifetime_waiver' | 'trial' | 'standard' | 'enterprise'

export interface CompanyLicense {
  id: string
  company_id: string
  modality: LicenseModality
  start_date?: string
  expiry_date?: string
  notes?: string
  created: string
  updated: string
}

export interface LicenseStatus {
  company_id: string
  modality: string
  status: 'lifetime_waiver' | 'active' | 'expired' | 'none'
  expiry_date: string
  blocked: boolean
}

export interface PlatformAdminInfo {
  id: string
  email: string
  name: string
  is_platform_admin: boolean
}

export interface AdminLicenseSummary {
  total: number
  by_modality: Record<string, number>
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** Status de licença das empresas do usuário rural autenticado. */
export async function getLicenseStatus(): Promise<LicenseStatus[]> {
  const res: unknown = await pb.send('/backend/v1/gr/license-status', { method: 'GET' })
  if (!isRecord(res) || !Array.isArray(res.licenses)) {
    throw new Error('Resposta inesperada do endpoint de licenças')
  }
  return res.licenses as LicenseStatus[]
}

/** Identidade do administrador da plataforma autenticado (sem dados rurais). */
export async function getPlatformAdminInfo(): Promise<PlatformAdminInfo> {
  const res: unknown = await pb.send('/backend/v1/gr/platform-admin-info', {
    method: 'GET',
  })
  if (!isRecord(res) || typeof res.email !== 'string') {
    throw new Error('Resposta inesperada do endpoint do administrador')
  }
  return res as unknown as PlatformAdminInfo
}

/** Resumo comercial mínimo (contagem de licenças por modalidade). */
export async function getAdminLicenseSummary(): Promise<AdminLicenseSummary> {
  const res: unknown = await pb.send('/backend/v1/gr/admin-license-summary', {
    method: 'GET',
  })
  if (!isRecord(res) || typeof res.total !== 'number') {
    throw new Error('Resposta inesperada do endpoint de resumo comercial')
  }
  return res as unknown as AdminLicenseSummary
}

/** Rótulos amigáveis das modalidades de licença. */
export const LICENSE_MODALITY_LABELS: Record<LicenseModality, string> = {
  lifetime_waiver: 'Isenção vitalícia',
  trial: 'Teste',
  standard: 'Padrão',
  enterprise: 'Enterprise',
}

export const LICENSE_STATUS_LABELS: Record<LicenseStatus['status'], string> = {
  lifetime_waiver: 'Isenção vitalícia — operação liberada',
  active: 'Licença ativa',
  expired: 'Licença expirada',
  none: 'Sem licença registrada',
}
