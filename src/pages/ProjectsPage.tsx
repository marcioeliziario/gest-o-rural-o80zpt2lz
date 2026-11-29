import React, { useEffect, useState, useMemo } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  FolderGit2,
  Plus,
  Calendar,
  CheckCircle2,
  Clock,
  TrendingUp,
  AlertCircle,
  Building,
} from 'lucide-react'
import {
  listProjects,
  createProject,
  updateProject,
  listProperties,
  listCrops,
  listFinancialTransactions,
} from '@/services/dataService'
import {
  Project,
  Property,
  Crop,
  ProjectType,
  ProjectStatus,
  FinancialTransaction,
} from '@/types/database'
import { formatCentsToBRL, formatDateBR, parseBRLInputToCents } from '@/lib/money'
import { toast } from 'sonner'

export default function ProjectsPage() {
  const { currentCompany, permissions } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [crops, setCrops] = useState<Crop[]>([])
  const [transactions, setTransactions] = useState<FinancialTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [propertyId, setPropertyId] = useState('')
  const [cropId, setCropId] = useState<string>('none')
  const [projectType, setProjectType] = useState<ProjectType>('infrastructure')
  const [status, setStatus] = useState<ProjectStatus>('in_progress')
  const [budgetStr, setBudgetStr] = useState('')
  const [responsible, setResponsible] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    document.title = 'Implantação & Obras | Gestão Rural'
  }, [])

  const loadData = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const [projRes, propsRes, cropsRes, transRes] = await Promise.all([
        listProjects(currentCompany.id),
        listProperties(currentCompany.id),
        listCrops(currentCompany.id),
        listFinancialTransactions(currentCompany.id),
      ])
      setProjects(projRes)
      setProperties(propsRes)
      setCrops(cropsRes)
      setTransactions(transRes)

      if (propsRes.length > 0 && !propertyId) {
        setPropertyId(propsRes[0].id)
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar projetos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [currentCompany?.id])

  // Custo realizado acumulado por projeto
  const projectCosts = useMemo(() => {
    const map: Record<string, { totalCents: number; paidCents: number; pendingCents: number }> = {}
    for (const t of transactions) {
      if (t.project_id && t.is_active) {
        if (!map[t.project_id]) {
          map[t.project_id] = { totalCents: 0, paidCents: 0, pendingCents: 0 }
        }
        map[t.project_id].totalCents += t.amount_cents
        if (t.payment_status === 'paid') {
          map[t.project_id].paidCents += t.amount_cents
        } else {
          map[t.project_id].pendingCents += t.amount_cents
        }
      }
    }
    return map
  }, [transactions])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!name.trim()) {
      toast.error('Informe o nome do projeto/obra.')
      return
    }
    if (!propertyId) {
      toast.error('Selecione a propriedade rural vinculada.')
      return
    }

    try {
      setSubmitting(true)
      const budgetCents = parseBRLInputToCents(budgetStr)

      await createProject(currentCompany.id, {
        name: name.trim(),
        property_id: propertyId,
        crop_id: cropId !== 'none' ? cropId : undefined,
        project_type: projectType,
        status: status,
        budget_cents: budgetCents > 0 ? budgetCents : undefined,
        responsible: responsible.trim() || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        notes: notes.trim() || undefined,
      })

      toast.success(`Projeto "${name}" cadastrado com sucesso!`)
      setModalOpen(false)
      setName('')
      setBudgetStr('')
      setResponsible('')
      setStartDate('')
      setEndDate('')
      setNotes('')
      await loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cadastrar projeto'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStatus = async (projectId: string, newStatus: ProjectStatus) => {
    try {
      await updateProject(projectId, { status: newStatus })
      toast.success('Status do projeto atualizado com sucesso!')
      await loadData()
    } catch (err) {
      toast.error('Erro ao atualizar status do projeto.')
    }
  }

  const typeLabels: Record<ProjectType, string> = {
    construction: 'Obra / Construção',
    infrastructure: 'Infraestrutura',
    land_preparation: 'Abertura & Preparo de Área',
    planting: 'Plantio',
    irrigation: 'Sistema de Irrigação',
    nursery: 'Viveiro de Mudas',
    other: 'Outro',
  }

  const statusLabels: Record<ProjectStatus, string> = {
    planned: 'Planejado',
    in_progress: 'Em execução',
    completed: 'Concluído',
    paused: 'Pausado',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Implantação & Obras</h1>
          <p className="text-sm text-muted-foreground">
            Acompanhamento físico-financeiro de infraestrutura, preparo e plantios (Orçamento
            previsto × Custo realizado).
          </p>
        </div>
        {permissions.canCreateEntity && (
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Novo Projeto / Obra
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <FolderGit2 className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhum projeto de implantação cadastrado</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Cadastre os projetos da fazenda (ex.: Caixa d'água, Viveiro de mudas, Sistema de
            irrigação ou Abertura de áreas) para concentrar os custos e diárias de mão de obra.
          </p>
          {permissions.canCreateEntity && (
            <Button onClick={() => setModalOpen(true)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Cadastrar Primeiro Projeto
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {projects.map((proj) => {
            const costs = projectCosts[proj.id] || { totalCents: 0, paidCents: 0, pendingCents: 0 }
            const budget = proj.budget_cents || 0
            const percent = budget > 0 ? Math.round((costs.totalCents / budget) * 100) : null
            const propertyName =
              properties.find((p) => p.id === proj.property_id)?.name || 'Propriedade'

            return (
              <Card key={proj.id} className="border-border shadow-sm flex flex-col justify-between">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base font-bold text-foreground truncate">
                          {proj.name}
                        </CardTitle>
                      </div>
                      <CardDescription className="text-xs flex items-center gap-2 text-muted-foreground">
                        <span>{typeLabels[proj.project_type]}</span>
                        <span>&bull;</span>
                        <span className="truncate">{propertyName}</span>
                      </CardDescription>
                    </div>

                    <Badge
                      variant="secondary"
                      className={`text-xs px-2 py-0.5 shrink-0 ${
                        proj.status === 'in_progress'
                          ? 'bg-cultivation/20 text-cultivation'
                          : proj.status === 'completed'
                            ? 'bg-forest/20 text-forest'
                            : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {statusLabels[proj.status]}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 text-xs">
                  {/* Comparativo Orçado x Realizado */}
                  <div className="p-3 rounded-lg bg-sand/30 dark:bg-card/50 border border-border/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Investimento Realizado:</span>
                      <span className="font-bold text-sm text-foreground">
                        {formatCentsToBRL(costs.totalCents)}
                      </span>
                    </div>

                    {budget > 0 && (
                      <>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground">Orçamento Previsto:</span>
                          <span className="font-medium">{formatCentsToBRL(budget)}</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-border rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              percent && percent > 100 ? 'bg-destructive' : 'bg-cultivation'
                            }`}
                            style={{ width: `${Math.min(100, percent || 0)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>{percent}% executado financeiramente</span>
                          {percent && percent > 100 && (
                            <span className="text-destructive font-semibold">
                              Estourou orçamento em {formatCentsToBRL(costs.totalCents - budget)}
                            </span>
                          )}
                        </div>
                      </>
                    )}

                    <div className="pt-1.5 border-t border-border/50 flex justify-between text-[10px] text-muted-foreground">
                      <span>Valores pagos: {formatCentsToBRL(costs.paidCents)}</span>
                      <span>A pagar: {formatCentsToBRL(costs.pendingCents)}</span>
                    </div>
                  </div>

                  {/* Informações adicionais */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                    <div>
                      <span className="font-medium text-foreground">Responsável:</span>{' '}
                      {proj.responsible || 'Não informado'}
                    </div>
                    <div>
                      <span className="font-medium text-foreground">Início:</span>{' '}
                      {formatDateBR(proj.start_date)}
                    </div>
                  </div>

                  {proj.notes && (
                    <p className="text-[11px] text-muted-foreground italic bg-muted/40 p-2 rounded">
                      "{proj.notes}"
                    </p>
                  )}

                  {/* Ações de status (Permite registros retroativos em projetos concluídos) */}
                  {permissions.canUpdateEntity && (
                    <div className="pt-2 flex items-center justify-end gap-2 border-t border-border/50">
                      {proj.status !== 'completed' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-7"
                          onClick={() => handleUpdateStatus(proj.id, 'completed')}
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1 text-cultivation" />
                          Marcar como Concluído
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 text-muted-foreground"
                          onClick={() => handleUpdateStatus(proj.id, 'in_progress')}
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          Reabrir para Execução
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Novo Projeto */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Novo Projeto de Implantação / Obra</DialogTitle>
              <DialogDescription>
                Cadastre etapas de obras, infraestrutura ou abertura de área para acompanhamento de
                custos.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="proj-name">Nome do Projeto ou Obra *</Label>
                <Input
                  id="proj-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Construção de caixa d'água ou Viveiro de mudas"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="proj-prop">Propriedade Rural *</Label>
                  <Select value={propertyId} onValueChange={setPropertyId} required>
                    <SelectTrigger id="proj-prop">
                      <SelectValue placeholder="Selecione a propriedade" />
                    </SelectTrigger>
                    <SelectContent>
                      {properties.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-type">Tipo de Projeto *</Label>
                  <Select
                    value={projectType}
                    onValueChange={(v) => setProjectType(v as ProjectType)}
                  >
                    <SelectTrigger id="proj-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="construction">Obra / Construção</SelectItem>
                      <SelectItem value="infrastructure">Infraestrutura</SelectItem>
                      <SelectItem value="land_preparation">Abertura e Preparo de Área</SelectItem>
                      <SelectItem value="planting">Plantio</SelectItem>
                      <SelectItem value="irrigation">Sistema de Irrigação</SelectItem>
                      <SelectItem value="nursery">Viveiro de Mudas</SelectItem>
                      <SelectItem value="other">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="proj-status">Status Inicial</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as ProjectStatus)}>
                    <SelectTrigger id="proj-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="planned">Planejado</SelectItem>
                      <SelectItem value="in_progress">Em execução</SelectItem>
                      <SelectItem value="completed">Concluído</SelectItem>
                      <SelectItem value="paused">Pausado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-crop">Cultura Vinculada (Opcional)</Label>
                  <Select value={cropId} onValueChange={setCropId}>
                    <SelectTrigger id="proj-crop">
                      <SelectValue placeholder="Nenhuma" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhuma</SelectItem>
                      {crops.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="proj-budget">Orçamento Previsto (R$)</Label>
                  <Input
                    id="proj-budget"
                    value={budgetStr}
                    onChange={(e) => setBudgetStr(e.target.value)}
                    placeholder="Ex: 15.000,00"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-resp">Responsável pela Execução</Label>
                  <Input
                    id="proj-resp"
                    value={responsible}
                    onChange={(e) => setResponsible(e.target.value)}
                    placeholder="Ex: Mestre de obras / Gerente"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="proj-start">Data de Início</Label>
                  <Input
                    id="proj-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="proj-end">Previsão / Conclusão</Label>
                  <Input
                    id="proj-end"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-notes">Observações</Label>
                <Textarea
                  id="proj-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Escopo da obra, especificações de materiais ou contratos."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando…' : 'Salvar Projeto'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
