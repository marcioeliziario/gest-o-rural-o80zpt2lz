import React, { useEffect, useState, useMemo } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  Receipt,
  PiggyBank,
  FolderGit2,
  MapPin,
  Sprout,
  Users2,
  AlertCircle,
  PlusCircle,
  ArrowRight,
  Clock,
  CheckCircle2,
  Calendar,
  Building2,
} from 'lucide-react'
import {
  listProperties,
  listProjects,
  listCrops,
  listWorkers,
  listFinancialTransactions,
  listDailyRecords,
} from '@/services/dataService'
import { formatCentsToBRL, formatDateBR } from '@/lib/money'
import {
  Property,
  Project,
  Crop,
  Worker,
  FinancialTransaction,
  DailyWorkRecord,
} from '@/types/database'

export default function Dashboard() {
  const { currentCompany, userCompanies, loading: authLoading } = useAuth()

  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [crops, setCrops] = useState<Crop[]>([])
  const [workers, setWorkers] = useState<Worker[]>([])
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([])
  const [dailyRecords, setDailyRecords] = useState<DailyWorkRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = 'Painel Geral | Gestão Rural'
  }, [])

  const loadData = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const [propsRes, projRes, cropsRes, workersRes, transRes, dailyRes] = await Promise.all([
        listProperties(currentCompany.id),
        listProjects(currentCompany.id),
        listCrops(currentCompany.id),
        listWorkers(currentCompany.id),
        listFinancialTransactions(currentCompany.id),
        listDailyRecords(currentCompany.id),
      ])

      setProperties(propsRes)
      setProjects(projRes)
      setCrops(cropsRes)
      setWorkers(workersRes)
      setTransactions(transRes)
      setDailyRecords(dailyRes)
    } catch (err) {
      console.error('Erro ao carregar dados do painel:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [currentCompany?.id])

  // CÁLCULOS ESTITOS COM DADOS REAIS
  const financialTotals = useMemo(() => {
    let investmentsCents = 0
    let operationalExpensesCents = 0
    let paidCents = 0
    let pendingToPayCents = 0
    let revenueCents = 0

    for (const t of transactions) {
      if (!t.is_active) continue

      if (t.transaction_type === 'investment') {
        investmentsCents += t.amount_cents
      } else if (t.transaction_type === 'operational_expense') {
        operationalExpensesCents += t.amount_cents
      } else if (t.transaction_type === 'revenue') {
        revenueCents += t.amount_cents
      }

      if (t.transaction_type !== 'revenue') {
        if (t.payment_status === 'paid') {
          paidCents += t.amount_cents
        } else {
          pendingToPayCents += t.amount_cents
        }
      }
    }

    return {
      investmentsCents,
      operationalExpensesCents,
      paidCents,
      pendingToPayCents,
      revenueCents,
    }
  }, [transactions])

  const projectsSummary = useMemo(() => {
    const inProgress = projects.filter((p) => p.status === 'in_progress')
    const completed = projects.filter((p) => p.status === 'completed')
    const planned = projects.filter((p) => p.status === 'planned')
    return { inProgress, completed, planned }
  }, [projects])

  // Investimento por projeto
  const projectCosts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const t of transactions) {
      if (t.project_id && t.is_active) {
        map[t.project_id] = (map[t.project_id] || 0) + t.amount_cents
      }
    }
    return map
  }, [transactions])

  if (authLoading || loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  // Se não houver empresa selecionada / cadastrada
  if (!currentCompany) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-cultivation/20 text-cultivation">
          <Building2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Nenhuma Empresa Rural Selecionada</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Para iniciar o controle do plantio à comercialização, selecione ou cadastre sua primeira
            empresa rural no menu lateral.
          </p>
        </div>
        <div className="pt-2">
          <p className="text-xs text-muted-foreground mb-4">
            A estrutura multiempresa isola com total segurança os dados de propriedades, despesas e
            trabalhadores.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Painel Geral
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
            {currentCompany.name} &bull; Acompanhamento de infraestrutura, implantação e despesas
            rurais
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/pessoas/diarias">
              <Users2 className="h-4 w-4 mr-1.5" />
              Lançar Diária
            </Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Link to="/financeiro/novo">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              Lançar Despesa
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards (Dados REAIS) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Investimentos Acumulados */}
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Investimentos (Implantação)
            </CardTitle>
            <div className="h-7 w-7 rounded-lg bg-cultivation/20 text-cultivation flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {formatCentsToBRL(financialTotals.investmentsCents)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Obras, infraestrutura e plantios acumulados
            </p>
          </CardContent>
        </Card>

        {/* Despesas Operacionais */}
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Despesas Operacionais
            </CardTitle>
            <div className="h-7 w-7 rounded-lg bg-earth/20 text-earth flex items-center justify-center">
              <Receipt className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {formatCentsToBRL(financialTotals.operationalExpensesCents)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Manutenções, insumos de uso imediato e rotina
            </p>
          </CardContent>
        </Card>

        {/* Contas a Pagar (Pendente) */}
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Valores a Pagar (Pendentes)
            </CardTitle>
            <div className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-600 flex items-center justify-center">
              <AlertCircle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {formatCentsToBRL(financialTotals.pendingToPayCents)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {transactions.filter((t) => t.payment_status === 'pending' && t.is_active).length}{' '}
              lançamentos aguardando quitação
            </p>
          </CardContent>
        </Card>

        {/* Valores Já Pagos */}
        <Card className="border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Valores Efetivamente Pagos
            </CardTitle>
            <div className="h-7 w-7 rounded-lg bg-forest/20 text-forest flex items-center justify-center">
              <PiggyBank className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight text-foreground">
              {formatCentsToBRL(financialTotals.paidCents)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Compromissos quitados via caixa / banco
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Receitas - Estado explicativo quando zero */}
      {financialTotals.revenueCents === 0 && (
        <div className="p-3.5 rounded-xl border border-cultivation/30 bg-cultivation/5 flex items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Sprout className="h-5 w-5 text-cultivation shrink-0" />
            <div>
              <span className="font-semibold text-foreground">
                Fase de Implantação e Pré-Produção:
              </span>{' '}
              <span className="text-muted-foreground">
                Receita acumulada de R$ 0,00. O sistema está preparado para acompanhar custos de
                implantação antes do início das colheitas comerciais.
              </span>
            </div>
          </div>
          <Badge
            variant="outline"
            className="shrink-0 text-[10px] border-cultivation/40 text-cultivation"
          >
            Do plantio à comercialização
          </Badge>
        </div>
      )}

      {/* Projetos de Implantação e Obras */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Projetos de Implantação</CardTitle>
              <CardDescription className="text-xs">
                Acompanhamento físico e financeiro (Orçamento previsto × Custo realizado)
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="text-xs">
              <Link to="/projetos">
                Ver todos
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <FolderGit2 className="h-8 w-8 mx-auto text-muted-foreground/50" />
                <p className="text-sm font-medium">Nenhum projeto de implantação cadastrado</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Cadastre obras como caixa d'água, viveiro, irrigação ou abertura de áreas para
                  vincular despesas e diárias.
                </p>
                <Button asChild size="sm" variant="outline">
                  <Link to="/projetos">Cadastrar Projeto</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {projects.slice(0, 5).map((proj) => {
                  const realized = projectCosts[proj.id] || 0
                  const budget = proj.budget_cents || 0
                  const percent =
                    budget > 0 ? Math.min(100, Math.round((realized / budget) * 100)) : null

                  return (
                    <div
                      key={proj.id}
                      className="p-3 rounded-lg border border-border/80 bg-card hover:bg-muted/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm truncate">{proj.name}</span>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1.5 py-0 ${
                              proj.status === 'in_progress'
                                ? 'bg-cultivation/20 text-cultivation'
                                : proj.status === 'completed'
                                  ? 'bg-forest/20 text-forest'
                                  : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {proj.status === 'in_progress'
                              ? 'Em execução'
                              : proj.status === 'completed'
                                ? 'Concluído'
                                : 'Planejado'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {proj.responsible
                            ? `Responsável: ${proj.responsible}`
                            : 'Sem responsável definido'}
                        </p>
                      </div>

                      <div className="flex items-center gap-6 text-right shrink-0">
                        <div>
                          <div className="text-xs text-muted-foreground">Realizado</div>
                          <div className="font-semibold text-sm text-foreground">
                            {formatCentsToBRL(realized)}
                          </div>
                        </div>
                        {budget > 0 && (
                          <div>
                            <div className="text-xs text-muted-foreground">Previsto</div>
                            <div className="text-xs font-medium text-muted-foreground">
                              {formatCentsToBRL(budget)}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resumo da Propriedade e Cadastros */}
        <div className="space-y-4">
          <Card className="border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Resumo Operacional</CardTitle>
              <CardDescription className="text-xs">
                Estrutura cadastrada nesta empresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 text-xs">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-cultivation" />
                  <span>Propriedades cadastradas</span>
                </div>
                <span className="font-bold text-sm">{properties.length}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 text-xs">
                <div className="flex items-center gap-2">
                  <Sprout className="h-4 w-4 text-cultivation" />
                  <span>Culturas cadastradas</span>
                </div>
                <span className="font-bold text-sm">{crops.length}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 text-xs">
                <div className="flex items-center gap-2">
                  <Users2 className="h-4 w-4 text-cultivation" />
                  <span>Trabalhadores cadastrados</span>
                </div>
                <span className="font-bold text-sm">{workers.length}</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 text-xs">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-cultivation" />
                  <span>Diárias registradas</span>
                </div>
                <span className="font-bold text-sm">{dailyRecords.length}</span>
              </div>
            </CardContent>
          </Card>

          {/* Atividades e Projetos Pendentes */}
          <Card className="border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                Atividades em Andamento
              </CardTitle>
            </CardHeader>
            <CardContent>
              {projectsSummary.inProgress.length === 0 ? (
                <p className="text-xs text-muted-foreground py-2">
                  Nenhum projeto em execução no momento.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {projectsSummary.inProgress.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between border-b border-border/60 pb-1.5 last:border-none"
                    >
                      <span className="truncate font-medium">{p.name}</span>
                      <span className="text-[11px] text-muted-foreground shrink-0 ml-2">
                        {p.start_date ? formatDateBR(p.start_date) : 'Iniciado'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Últimos Lançamentos Financeiros (com origem e rastreabilidade) */}
      <Card className="border-border shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold">
              Últimos Lançamentos Financeiros
            </CardTitle>
            <CardDescription className="text-xs">
              Histórico rastreável (despesas manuais e diárias geradas automaticamente)
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="text-xs">
            <Link to="/financeiro">
              Ver Financeiro Completo
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <Receipt className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <p className="text-sm font-medium">Nenhum lançamento financeiro registrado</p>
              <p className="text-xs text-muted-foreground">
                Lançamentos manuais ou registros de diárias aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {transactions.slice(0, 6).map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground truncate">
                        {t.description}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[9px] px-1 py-0 ${
                          t.origin === 'daily_record'
                            ? 'bg-cultivation/10 text-cultivation border-cultivation/30'
                            : t.origin === 'field_diary'
                              ? 'bg-earth/10 text-earth border-earth/30'
                              : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {t.origin === 'daily_record'
                          ? 'Origem: Diária'
                          : t.origin === 'field_diary'
                            ? 'Origem: Diário de Campo'
                            : 'Manual'}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={`text-[9px] px-1 py-0 ${
                          t.payment_status === 'paid'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {t.payment_status === 'paid' ? 'Pago' : 'A pagar'}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Data: {formatDateBR(t.date)}
                      {t.supplier_or_person ? ` • Beneficiário: ${t.supplier_or_person}` : ''}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-sm text-foreground">
                      {formatCentsToBRL(t.amount_cents)}
                    </span>
                    <div className="text-[10px] text-muted-foreground uppercase">
                      {t.transaction_type === 'investment'
                        ? 'Investimento'
                        : t.transaction_type === 'operational_expense'
                          ? 'Despesa Op.'
                          : 'Receita'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
