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
  CalendarDays,
  Plus,
  Users2,
  Receipt,
  CheckCircle2,
  Clock,
  ShieldCheck,
  FolderGit2,
} from 'lucide-react'
import {
  listDailyRecords,
  createDailyRecordWithFinancial,
  listWorkers,
  listProperties,
  listProjects,
} from '@/services/dataService'
import { DailyWorkRecord, Worker, Property, Project } from '@/types/database'
import { formatCentsToBRL, formatDateBR, getTodayISODate, parseBRLInputToCents } from '@/lib/money'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

export default function DailyRecordsPage() {
  const { currentCompany, permissions } = useAuth()
  const [records, setRecords] = useState<DailyWorkRecord[]>([])
  const [workers, setWorkers] = useState<Worker[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form fields
  const [workerId, setWorkerId] = useState('')
  const [propertyId, setPropertyId] = useState('')
  const [projectId, setProjectId] = useState<string>('none')
  const [date, setDate] = useState(getTodayISODate())
  const [daysWorked, setDaysWorked] = useState('1') // 0.5, 1, 1.5 etc
  const [dailyRateStr, setDailyRateStr] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'paid'>('pending')
  const [activityDescription, setActivityDescription] = useState('')

  useEffect(() => {
    document.title = 'Registro de Diárias | Gestão Rural'
  }, [])

  const loadData = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const [recRes, wRes, pRes, projRes] = await Promise.all([
        listDailyRecords(currentCompany.id),
        listWorkers(currentCompany.id),
        listProperties(currentCompany.id),
        listProjects(currentCompany.id),
      ])
      setRecords(recRes)
      setWorkers(wRes)
      setProperties(pRes)
      setProjects(projRes)

      if (pRes.length > 0 && !propertyId) {
        setPropertyId(pRes[0].id)
      }
      if (wRes.length > 0 && !workerId) {
        setWorkerId(wRes[0].id)
        const defRate =
          wRes[0].custom_daily_rate_cents ?? (currentCompany.default_daily_rate_cents || 7000)
        setDailyRateStr((defRate / 100).toFixed(2).replace('.', ','))
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar diárias.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [currentCompany?.id])

  const handleWorkerChange = (newWorkerId: string) => {
    setWorkerId(newWorkerId)
    const w = workers.find((item) => item.id === newWorkerId)
    const rateCents =
      w?.custom_daily_rate_cents ?? (currentCompany?.default_daily_rate_cents || 7000)
    setDailyRateStr((rateCents / 100).toFixed(2).replace('.', ','))
  }

  const computedTotalCents = useMemo(() => {
    const d = parseFloat(daysWorked.replace(',', '.')) || 0
    const rate = parseBRLInputToCents(dailyRateStr) || 0
    return Math.round(d * rate)
  }, [daysWorked, dailyRateStr])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!workerId) {
      toast.error('Selecione o trabalhador.')
      return
    }
    if (!propertyId) {
      toast.error('Selecione a propriedade rural.')
      return
    }

    const dWorked = parseFloat(daysWorked.replace(',', '.'))
    if (!dWorked || dWorked <= 0) {
      toast.error(
        'Informe a quantidade de diárias válida (ex: 0.5 para meia diária, 1 para diária inteira).',
      )
      return
    }

    const rateCents = parseBRLInputToCents(dailyRateStr)
    if (rateCents <= 0) {
      toast.error('Informe o valor da diária.')
      return
    }

    try {
      setSubmitting(true)
      const res = await createDailyRecordWithFinancial(currentCompany.id, {
        worker_id: workerId,
        property_id: propertyId,
        project_id: projectId !== 'none' ? projectId : undefined,
        date: date,
        days_worked: dWorked,
        daily_rate_cents: rateCents,
        activity_description: activityDescription.trim() || undefined,
        payment_status: paymentStatus,
      })

      toast.success(
        `Diária registrada com sucesso! Lançamento financeiro de ${formatCentsToBRL(
          res.transaction.amount_cents,
        )} gerado automaticamente.`,
      )

      setModalOpen(false)
      setActivityDescription('')
      await loadData()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao registrar diária'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Registro de Diárias</h1>
          <p className="text-sm text-muted-foreground">
            Lançamento individual com integração financeira imediata e única origem de dados (sem
            duplicidades).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/pessoas/diarias-coletivas">
              <Users2 className="h-4 w-4 mr-1.5 text-cultivation" />
              Lançamento Coletivo
            </Link>
          </Button>
          {permissions.canCreateEntity && (
            <Button
              onClick={() => setModalOpen(true)}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Lançar Diária Individual
            </Button>
          )}
        </div>
      </div>

      {/* Regra de Ouro / Governança Financeira */}
      <div className="p-3.5 rounded-xl border border-cultivation/30 bg-cultivation/5 flex items-start gap-3 text-xs">
        <ShieldCheck className="h-5 w-5 text-cultivation shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-semibold text-foreground">Única Origem de Dados Financeiros</div>
          <p className="text-muted-foreground leading-relaxed">
            Ao salvar um registro de diária, o lançamento financeiro correspondente é criado
            automaticamente no módulo Financeiro com status de origem "Origem: Diária" e vínculo
            estrito. Isso impede duplicidade contábil e alimenta simultaneamente o custo do projeto
            e o painel geral.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : records.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <CalendarDays className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhuma diária registrada</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Lance as diárias trabalhadas para calcular os custos com pessoal e atualizar os
            investimentos por projeto.
          </p>
          {permissions.canCreateEntity && (
            <Button onClick={() => setModalOpen(true)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Registrar Primeira Diária
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const worker = workers.find((w) => w.id === rec.worker_id)
            const property = properties.find((p) => p.id === rec.property_id)
            const project = projects.find((p) => p.id === rec.project_id)

            return (
              <Card key={rec.id} className="border-border shadow-sm">
                <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground truncate">
                        {worker?.name || 'Trabalhador'}
                      </span>
                      <Badge variant="outline" className="text-[10px] bg-sand/50 border-border">
                        {rec.days_worked === 0.5
                          ? 'Meia diária (0.5)'
                          : `${rec.days_worked} diária(s)`}
                      </Badge>
                      {project && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-cultivation/10 text-cultivation"
                        >
                          <FolderGit2 className="h-3 w-3 mr-1" />
                          {project.name}
                        </Badge>
                      )}
                    </div>

                    <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                      <span>Data: {formatDateBR(rec.date)}</span>
                      <span>Propriedade: {property?.name || 'Não informada'}</span>
                      <span>Valor diária: {formatCentsToBRL(rec.daily_rate_cents)}</span>
                    </div>

                    {rec.activity_description && (
                      <p className="text-[11px] text-foreground/80 italic mt-0.5">
                        "{rec.activity_description}"
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs text-muted-foreground">Total Calculado</div>
                    <div className="font-bold text-base text-foreground">
                      {formatCentsToBRL(rec.total_amount_cents)}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Lançamento Individual */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Lançar Diária de Trabalho</DialogTitle>
              <DialogDescription>
                Registra a mão de obra e gera automaticamente o compromisso no Financeiro.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="daily-worker">Trabalhador *</Label>
                <Select value={workerId} onValueChange={handleWorkerChange} required>
                  <SelectTrigger id="daily-worker">
                    <SelectValue placeholder="Selecione o trabalhador" />
                  </SelectTrigger>
                  <SelectContent>
                    {workers.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name} ({w.worker_type === 'occasional' ? 'Diarista' : 'Fixo'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="daily-prop">Propriedade *</Label>
                  <Select value={propertyId} onValueChange={setPropertyId} required>
                    <SelectTrigger id="daily-prop">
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
                  <Label htmlFor="daily-proj">Projeto / Obra (Opcional)</Label>
                  <Select value={projectId} onValueChange={setProjectId}>
                    <SelectTrigger id="daily-proj">
                      <SelectValue placeholder="Nenhum" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum (Despesa Operacional)</SelectItem>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="daily-date">Data *</Label>
                  <Input
                    id="daily-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="daily-days">Qtd. Diárias *</Label>
                  <Input
                    id="daily-days"
                    value={daysWorked}
                    onChange={(e) => setDaysWorked(e.target.value)}
                    placeholder="1 ou 0.5"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="daily-rate">Valor Diária (R$)</Label>
                  <Input
                    id="daily-rate"
                    value={dailyRateStr}
                    onChange={(e) => setDailyRateStr(e.target.value)}
                    placeholder="70,00"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="daily-status">Situação do Pagamento</Label>
                <Select
                  value={paymentStatus}
                  onValueChange={(v) => setPaymentStatus(v as 'pending' | 'paid')}
                >
                  <SelectTrigger id="daily-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">A Pagar (Pendente)</SelectItem>
                    <SelectItem value="paid">Já Pago (Quitado hoje)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="daily-activity">Atividade Executada / Observações</Label>
                <Textarea
                  id="daily-activity"
                  value={activityDescription}
                  onChange={(e) => setActivityDescription(e.target.value)}
                  placeholder="Ex: Roçagem, adubação de covas, montagem de tela do viveiro."
                  rows={2}
                />
              </div>

              {/* Total preview */}
              <div className="p-2.5 rounded-lg bg-sand/40 border border-border flex items-center justify-between">
                <span className="text-muted-foreground">Valor Total do Lançamento:</span>
                <span className="font-bold text-sm text-foreground">
                  {formatCentsToBRL(computedTotalCents)}
                </span>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Registrando…' : 'Registrar Diária & Finanças'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
