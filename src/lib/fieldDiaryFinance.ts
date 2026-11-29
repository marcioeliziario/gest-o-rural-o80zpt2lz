/**
 * Utilitário do Diário de Campo: grupo financeiro (financial_link_id).
 *
 * Cada entrada do diário tem UM grupo financeiro (`diary_<id>`). Todos os
 * lançamentos gerados por ela — diárias (origin 'daily_record', via
 * createDailyRecordWithFinancial) e demais custos (origin 'field_diary') —
 * recebem o MESMO financial_link_id. Assim o Financeiro/Painel mostra cada
 * custo uma única vez, sem fonte de dados paralela.
 */
import pb from '@/lib/pocketbase/client'
import type { FieldDiaryEntry } from '@/types/database'

export function buildFinancialLinkId(entryId: string): string {
  return `diary_${entryId}`
}

/**
 * Garante que a entrada tenha financial_link_id persistido (entradas antigas
 * podem ter sido criadas antes deste campo ser populado). Idempotente.
 */
export async function ensureFinancialLink(
  entry: Pick<FieldDiaryEntry, 'id' | 'financial_link_id'>,
): Promise<string> {
  if (entry.financial_link_id) return entry.financial_link_id
  const linkId = buildFinancialLinkId(entry.id)
  await pb.collection('field_diary_entries').update(entry.id, { financial_link_id: linkId })
  return linkId
}

/**
 * Total de custos já lançados no Financeiro para cada entrada (por link).
 * Uma única consulta, sem duplicar fontes: soma os lançamentos ativos
 * de qualquer origem (daily_record ou field_diary) de cada grupo.
 */
export async function loadCostsByLink(
  companyId: string,
  entries: FieldDiaryEntry[],
): Promise<Record<string, number>> {
  const linkIds = [...new Set(entries.map((e) => e.financial_link_id).filter(Boolean))] as string[]
  if (linkIds.length === 0) return {}

  const filter = [
    `company_id = "${companyId}"`,
    'is_active = true',
    `(${linkIds.map((id) => `financial_link_id = "${id}"`).join(' || ')})`,
  ].join(' && ')

  try {
    const txs = await pb.collection('financial_transactions').getFullList<{
      financial_link_id?: string
      amount_cents: number
    }>({ filter })
    const costs: Record<string, number> = {}
    for (const t of txs) {
      if (!t.financial_link_id) continue
      costs[t.financial_link_id] = (costs[t.financial_link_id] ?? 0) + (t.amount_cents ?? 0)
    }
    return costs
  } catch {
    // Custos por entrada são visualização — falha não bloqueia a listagem.
    return {}
  }
}
