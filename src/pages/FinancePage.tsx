import React, { useEffect, useState, useMemo } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DollarSign,
  Plus,
  Receipt,
  CheckCircle2,
  Clock,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  FolderGit2,
} from 'lucide-react'
import {
  listFinancialTransactions,
  markTransactionPaid,
  inactivateFinancialTransaction,
} from '@/services/dataService'
import { FinancialTransaction, TransactionType, PaymentStatus } from '@/types/database'
import { formatCentsToBRL, formatDateBR } from '@/lib/money'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

export default function FinancePage() {
  const { currentCompany, permissions } = useAuth()
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid'>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    document.title = 'Financeiro | Gestão Rural'
  }, [])

  const loadTransactions = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const res = await listFinancialTransactions(currentCompany.id)
      setTransactions(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar lançamentos financeiros.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTransactions()
  }, [currentCompany?.id])

  const handleMarkPaid = async (tId: string) => {
    try {
      await markTransactionPaid(tId)
      toast.success('Lançamento marcado como pago!')
      await loadTransactions()
    } catch (err) {
      toast.error('Erro ao marcar como pago.')
    }
  }

  const handleInactivate = async (tId: string) => {
    if (
      !confirm(
        'Deseja inativar este lançamento com segurança? O histórico financeiro será preservado.',
      )
    ) {
      return
    }
    try {
      await inactivateFinancialTransaction(tId, 'Inativação manual pelo usuário')
      toast.success('Lançamento inativado com sucesso.')
      await loadTransactions()
    } catch (err) {
      toast.error('Erro ao inativar lançamento.')
    }
  }

  // Filtragem
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (statusFilter !== 'all' && t.payment_status !== statusFilter) return false
      if (typeFilter !== 'all' && t.transaction_type !== typeFilter) return false
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchDesc = t.description?.toLowerCase().includes(q)
        const matchSupp = t.supplier_or_person?.toLowerCase().includes(q)
        if (!matchDesc && !matchSupp) return false
      }
      return true
    })
  }, [transactions, statusFilter, typeFilter, searchQuery])

  // Totais
  const summary = useMemo(() => {
    let investments = 0
    let expenses = 0
    let paid = 0
    let pending = 0

    for (const t of transactions) {
      if (!t.is_active) continue
      if (t.transaction_type === 'investment') investments += t.amount_cents
      if (t.transaction_type === 'operational_expense') expenses += t.amount_cents

      if (t.payment_status === 'paid') paid += t.amount_cents
      else pending += t.amount_cents
    }

    return { investments, expenses, paid, pending }
  }, [transactions])

  const typeNames: Record<TransactionType, string> = {
    investment: 'Investimento (Implantação)',
    operational_expense: 'Despesa Operacional',
    revenue: 'Receita',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Financeiro & Contas</h1>
          <p className="text-sm text-muted-foreground">
            Gestão integrada de despesas operacionais, investimentos de implantação e diárias.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/financeiro/categorias">Categorias</Link>
          </Button>
          {permissions.canCreateEntity && (
            <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
              <Link to="/financeiro/novo">
                <Plus className="h-4 w-4 mr-1.5" />
                Novo Lançamento
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Cards de Resumo Financeiro */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Investimento (Implantação)</CardDescription>
            <CardTitle className="text-xl font-bold text-foreground">
              {formatCentsToBRL(summary.investments)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Obras, abertura de área e infraestrutura
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Despesas Operacionais</CardDescription>
            <CardTitle className="text-xl font-bold text-foreground">
              {formatCentsToBRL(summary.expenses)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Combustível, alimentação, manutenção
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Contas a Pagar (Pendente)</CardDescription>
            <CardTitle className="text-xl font-bold text-amber-600 dark:text-amber-400">
              {formatCentsToBRL(summary.pending)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Compromissos aguardando quitação
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Já Quitado</CardDescription>
            <CardTitle className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {formatCentsToBRL(summary.paid)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Pagamentos realizados e baixados
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Busca */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-3 sm:p-4 flex flex-col md:flex-row items-center gap-3">
          <div className="w-full md:w-64">
            <Input
              placeholder="Buscar por descrição ou favorecido…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs h-9"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <SelectTrigger className="text-xs h-9 w-36">
                <SelectValue placeholder="Situação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas situações</SelectItem>
                <SelectItem value="pending">A Pagar</SelectItem>
                <SelectItem value="paid">Pagos</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="text-xs h-9 w-44">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="investment">Investimento</SelectItem>
                <SelectItem value="operational_expense">Despesa Operacional</SelectItem>
                <SelectItem value="revenue">Receita</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Transações com Auditoria e Origem */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <Receipt className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhum lançamento financeiro encontrado</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Cadastre notas fiscais, recibos de combustível, materiais ou registre diárias para
            compor o fluxo financeiro.
          </p>
          {permissions.canCreateEntity && (
            <Button asChild variant="outline" size="sm">
              <Link to="/financeiro/novo">
                <Plus className="h-4 w-4 mr-1" />
                Novo Lançamento
              </Link>
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => {
            const isDaily = t.origin === 'daily_record'
            const isFieldDiary = t.origin === 'field_diary'
            const isPaid = t.payment_status === 'paid'

            return (
              <Card
                key={t.id}
                className="border-border shadow-sm hover:bg-muted/20 transition-colors"
              >
                <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-foreground text-sm truncate">
                        {t.description}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[9px] px-1.5 py-0 ${
                          isDaily
                            ? 'bg-cultivation/10 text-cultivation border-cultivation/40'
                            : isFieldDiary
                              ? 'bg-earth/10 text-earth border-earth/40'
                              : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {isDaily
                          ? 'Origem: Diária'
                          : isFieldDiary
                            ? 'Origem: Diário de Campo'
                            : 'Manual'}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={`text-[9px] px-1.5 py-0 ${
                          isPaid
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isPaid ? 'Pago' : 'A Pagar'}
                      </Badge>
                      {t.transaction_type === 'investment' && (
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 text-cultivation border-cultivation/30"
                        >
                          Investimento
                        </Badge>
                      )}
                    </div>

                    <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                      <span>Data: {formatDateBR(t.date)}</span>
                      {t.supplier_or_person && <span>Favorecido: {t.supplier_or_person}</span>}
                      {t.payment_date && (
                        <span>Data Pagamento: {formatDateBR(t.payment_date)}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-none pt-2 sm:pt-0">
                    <div className="text-right">
                      <div className="font-bold text-base text-foreground">
                        {formatCentsToBRL(t.amount_cents)}
                      </div>
                      <div className="text-[10px] text-muted-foreground uppercase">
                        {typeNames[t.transaction_type]}
                      </div>
                    </div>

                    {/* Ações */}
                    <div className="flex items-center gap-1.5">
                      {!isPaid && permissions.canUpdateEntity && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-7 border-cultivation/40 text-cultivation hover:bg-cultivation/10"
                          onClick={() => handleMarkPaid(t.id)}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Dar Baixa (Pagar)
                        </Button>
                      )}
                      {permissions.canDeleteEntity && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleInactivate(t.id)}
                          title="Inativação segura (preserva histórico)"
                        >
                          Inativar
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
