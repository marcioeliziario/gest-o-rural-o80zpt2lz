import React, { useEffect, useState, useMemo } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Users2, ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react'
import {
  listWorkers,
  listProperties,
  listProjects,
  createDailyRecordWithFinancial,
} from '@/services/dataService'
import { Worker, Property, Project } from '@/types/database'
import { formatCentsToBRL, getTodayISODate, parseBRLInputToCents } from '@/lib/money'
import { toast } from 'sonner'
import { Link, useNavigate } from 'react-router-dom'

export default function CollectiveDailyRecordsPage() {
  const { currentCompany } = useAuth()
  const navigate = useNavigate()

  const [workers, setWorkers] = useState<Worker[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Selection
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([])
  const [propertyId, setPropertyId] = useState('')
  const [projectId, setProjectId] = useState<string>('none')
  const [date, setDate] = useState(getTodayISODate())
  const [daysWorked, setDaysWorked] = useState('1')
  const [defaultRateStr, setDefaultRateStr] = useState('70,00')
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'paid'>('pending')
  const [activityDescription, setActivityDescription] = useState('')

  useEffect(() => {
    document.title = 'Lançamento Coletivo de Diárias | Gestão Rural'
  }, [])

  useEffect(() => {
    const loadData = async () => {
      if (!currentCompany?.id) return
      try {
        setLoading(true)
        const [wRes, pRes, projRes] = await Promise.all([
          listWorkers(currentCompany.id),
          listProperties(currentCompany.id),
          listProjects(currentCompany.id),
        ])
        setWorkers(wRes)
        setProperties(pRes)
        setProjects(projRes)

        if (pRes.length > 0) setPropertyId(pRes[0].id)
        if (currentCompany.default_daily_rate_cents) {
          setDefaultRateStr(
            (currentCompany.default_daily_rate_cents / 100).toFixed(2).replace('.', ','),
          )
        }
      } catch (err) {
        console.error(err)
        toast.error('Erro ao carregar dados para diárias coletivas.')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [currentCompany?.id])

  const handleToggleWorker = (workerId: string) => {
    setSelectedWorkerIds((prev) =>
      prev.includes(workerId) ? prev.filter((id) => id !== workerId) : [...prev, workerId],
    )
  }

  const handleSelectAllWorkers = () => {
    if (selectedWorkerIds.length === workers.length) {
      setSelectedWorkerIds([])
    } else {
      setSelectedWorkerIds(workers.map((w) => w.id))
    }
  }

  const totalCalculated = useMemo(() => {
    const d = parseFloat(daysWorked.replace(',', '.')) || 0
    const rate = parseBRLInputToCents(defaultRateStr) || 0
    const count = selectedWorkerIds.length
    const perWorker = Math.round(d * rate)
    return {
      count,
      perWorker,
      totalBatch: perWorker * count,
    }
  }, [selectedWorkerIds.length, daysWorked, defaultRateStr])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (selectedWorkerIds.length === 0) {
      toast.error('Selecione pelo menos um trabalhador para o lote coletivo.')
      return
    }
    if (!propertyId) {
      toast.error('Selecione a propriedade rural.')
      return
    }

    const dWorked = parseFloat(daysWorked.replace(',', '.'))
    if (!dWorked || dWorked <= 0) {
      toast.error('Informe a quantidade de diárias válida (ex: 1 ou 0.5).')
      return
    }

    const rateCents = parseBRLInputToCents(defaultRateStr)
    if (rateCents <= 0) {
      toast.error('Informe o valor da diária.')
      return
    }

    try {
      setSubmitting(true)
      const batchId = `batch_${Date.now()}`

      // Create each record sequentially with its own unique financial integration
      for (const wId of selectedWorkerIds) {
        // If worker has custom daily rate, use it, otherwise use batch default
        const worker = workers.find((item) => item.id === wId)
        const finalRate = worker?.custom_daily_rate_cents ?? rateCents

        await createDailyRecordWithFinancial(currentCompany.id, {
          worker_id: wId,
          property_id: propertyId,
          project_id: projectId !== 'none' ? projectId : undefined,
          date: date,
          days_worked: dWorked,
          daily_rate_cents: finalRate,
          activity_description: activityDescription.trim() || undefined,
          batch_id: batchId,
          payment_status: paymentStatus,
        })
      }

      toast.success(
        `Lote de ${selectedWorkerIds.length} diárias registrado com sucesso! Total financeiro de ${formatCentsToBRL(
          totalCalculated.totalBatch,
        )} gerado.`,
      )
      navigate('/pessoas/diarias')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao processar lote de diárias'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/pessoas/diarias">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Voltar
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lançamento Coletivo de Diárias</h1>
          <p className="text-sm text-muted-foreground">
            Lançamento em lote para equipes e frentes de serviço com cálculo e integração financeira
            automática.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Coluna 1 & 2: Seleção de Trabalhadores */}
          <Card className="md:col-span-2 border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">Trabalhadores na Equipe</CardTitle>
                  <CardDescription className="text-xs">
                    Marque os trabalhadores presentes no dia trabalhado ({selectedWorkerIds.length}{' '}
                    de {workers.length} selecionados)
                  </CardDescription>
                </div>
                {workers.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleSelectAllWorkers}
                    className="text-xs h-7 text-cultivation"
                  >
                    {selectedWorkerIds.length === workers.length
                      ? 'Desmarcar todos'
                      : 'Selecionar todos'}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-10 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : workers.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  Nenhum trabalhador cadastrado. Cadastre trabalhadores primeiro na aba Pessoas.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                  {workers.map((w) => {
                    const isSelected = selectedWorkerIds.includes(w.id)
                    return (
                      <div
                        key={w.id}
                        className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs transition-colors ${
                          isSelected
                            ? 'bg-cultivation/10 border-cultivation/50 font-medium'
                            : 'bg-card border-border hover:bg-muted/40'
                        }`}
                      >
                        <Checkbox
                          id={`worker-${w.id}`}
                          checked={isSelected}
                          onCheckedChange={() => handleToggleWorker(w.id)}
                          aria-label={`Selecionar ${w.name}`}
                        />
                        <label htmlFor={`worker-${w.id}`} className="min-w-0 flex-1 cursor-pointer">
                          <p className="truncate text-foreground font-medium">{w.name}</p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {w.worker_type === 'occasional' ? 'Diarista' : 'Fixo'} &bull;{' '}
                            {formatCentsToBRL(
                              w.custom_daily_rate_cents ??
                                (currentCompany?.default_daily_rate_cents || 7000),
                            )}
                          </p>
                        </label>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Coluna 3: Configuração da Frente de Trabalho */}
          <Card className="border-border shadow-sm flex flex-col justify-between">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Parâmetros da Diária</CardTitle>
              <CardDescription className="text-xs">
                Aplicado a todos os selecionados
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="col-date">Data do Trabalho *</Label>
                <Input
                  id="col-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="col-prop">Propriedade *</Label>
                <Select value={propertyId} onValueChange={setPropertyId} required>
                  <SelectTrigger id="col-prop">
                    <SelectValue placeholder="Selecione" />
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
                <Label htmlFor="col-proj">Projeto / Obra (Opcional)</Label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger id="col-proj">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum (Operacional)</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="col-days">Diárias / Pessoa</Label>
                  <Input
                    id="col-days"
                    value={daysWorked}
                    onChange={(e) => setDaysWorked(e.target.value)}
                    placeholder="1"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="col-rate">Valor Base (R$)</Label>
                  <Input
                    id="col-rate"
                    value={defaultRateStr}
                    onChange={(e) => setDefaultRateStr(e.target.value)}
                    placeholder="70,00"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="col-status">Situação do Pagamento</Label>
                <Select
                  value={paymentStatus}
                  onValueChange={(v) => setPaymentStatus(v as 'pending' | 'paid')}
                >
                  <SelectTrigger id="col-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">A Pagar (Pendente)</SelectItem>
                    <SelectItem value="paid">Já Pago (Hoje)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="col-act">Descrição da Atividade</Label>
                <Textarea
                  id="col-act"
                  value={activityDescription}
                  onChange={(e) => setActivityDescription(e.target.value)}
                  placeholder="Ex: Mutirão de plantio de café, limpeza de aceiro, roçagem."
                  rows={2}
                />
              </div>

              {/* Totalizador do Lote */}
              <div className="p-3 rounded-lg bg-sand/40 border border-border space-y-1 pt-2">
                <div className="flex justify-between text-muted-foreground text-[11px]">
                  <span>Trabalhadores:</span>
                  <span className="font-semibold text-foreground">{totalCalculated.count}</span>
                </div>
                <div className="flex justify-between text-muted-foreground text-[11px]">
                  <span>Custo por trabalhador:</span>
                  <span>{formatCentsToBRL(totalCalculated.perWorker)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-foreground pt-1 border-t border-border/60">
                  <span>Total do Lote:</span>
                  <span className="text-cultivation">
                    {formatCentsToBRL(totalCalculated.totalBatch)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Button type="button" variant="outline" asChild>
            <Link to="/pessoas/diarias">Cancelar</Link>
          </Button>
          <Button
            type="submit"
            disabled={submitting || selectedWorkerIds.length === 0}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            {submitting
              ? 'Processando Lote…'
              : `Salvar e Gerar ${selectedWorkerIds.length} Diárias`}
          </Button>
        </div>
      </form>
    </div>
  )
}
