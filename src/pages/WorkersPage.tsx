import React, { useEffect, useState } from 'react'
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
import { Users2, Plus, Phone, FileText, CheckCircle2, UserCheck } from 'lucide-react'
import { listWorkers, createWorker } from '@/services/dataService'
import { Worker, WorkerType } from '@/types/database'
import { formatCentsToBRL, parseBRLInputToCents } from '@/lib/money'
import { applyMask, CPF_MASK, formatPhoneBR } from '@/lib/masks'
import { toast } from 'sonner'

export default function WorkersPage() {
  const { currentCompany, permissions } = useAuth()
  const [workers, setWorkers] = useState<Worker[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [workerType, setWorkerType] = useState<WorkerType>('occasional')
  const [phone, setPhone] = useState('')
  const [workerDoc, setWorkerDoc] = useState('')
  const [customRateStr, setCustomRateStr] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    window.document.title = 'Trabalhadores | Gestão Rural'
  }, [])

  const loadWorkers = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const res = await listWorkers(currentCompany.id)
      setWorkers(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao listar trabalhadores.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadWorkers()
  }, [currentCompany?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!name.trim()) {
      toast.error('Informe o nome do trabalhador.')
      return
    }

    try {
      setSubmitting(true)
      const customRateCents = customRateStr ? parseBRLInputToCents(customRateStr) : undefined

      await createWorker(currentCompany.id, {
        name: name.trim(),
        worker_type: workerType,
        phone: phone.trim() || undefined,
        document: workerDoc.trim() || undefined,
        custom_daily_rate_cents: customRateCents,
        is_active: true,
        notes: notes.trim() || undefined,
      })

      toast.success(`Trabalhador "${name}" cadastrado com sucesso!`)
      setModalOpen(false)
      setName('')
      setPhone('')
      setWorkerDoc('')
      setCustomRateStr('')
      setNotes('')
      await loadWorkers()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cadastrar trabalhador'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const defaultCompanyDailyCents = currentCompany?.default_daily_rate_cents || 7000

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestão de Pessoas & Trabalhadores</h1>
          <p className="text-sm text-muted-foreground">
            Cadastro de trabalhadores fixos e eventuais com valor de diária padrão configurável
            (referência atual: {formatCentsToBRL(defaultCompanyDailyCents)}).
          </p>
        </div>
        {permissions.canCreateEntity && (
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Novo Trabalhador
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : workers.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <Users2 className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhum trabalhador cadastrado</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Cadastre os trabalhadores eventuais (diaristas) ou fixos para realizar lançamentos
            individuais e coletivos de diárias.
          </p>
          {permissions.canCreateEntity && (
            <Button onClick={() => setModalOpen(true)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Cadastrar Trabalhador
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workers.map((w) => {
            const dailyRate = w.custom_daily_rate_cents ?? defaultCompanyDailyCents

            return (
              <Card key={w.id} className="border-border shadow-sm flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-semibold flex items-center gap-1.5">
                        <UserCheck className="h-4 w-4 text-cultivation" />
                        {w.name}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {w.worker_type === 'occasional' ? 'Diarista Eventual' : 'Trabalhador Fixo'}
                      </CardDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className="text-[10px] bg-cultivation/10 text-cultivation border-cultivation/30"
                    >
                      {w.worker_type === 'occasional' ? 'Eventual' : 'Fixo'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-muted/40 flex items-center justify-between">
                    <span className="text-muted-foreground">Diária de Referência:</span>
                    <span className="font-bold text-sm text-foreground">
                      {formatCentsToBRL(dailyRate)}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-muted-foreground">
                    {w.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="h-3 w-3 text-muted-foreground" />
                        <span>{w.phone}</span>
                      </div>
                    )}
                    {w.document && (
                      <div className="flex items-center gap-1.5">
                        <FileText className="h-3 w-3 text-muted-foreground" />
                        <span>CPF: {w.document}</span>
                      </div>
                    )}
                  </div>

                  {w.notes && (
                    <p className="text-[11px] text-muted-foreground italic line-clamp-2">
                      {w.notes}
                    </p>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Modal Novo Trabalhador */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Novo Trabalhador</DialogTitle>
              <DialogDescription>
                Cadastre os dados de contato e remuneração de referência.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="w-name">Nome Completo *</Label>
                <Input
                  id="w-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: João da Silva"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="w-type">Vínculo</Label>
                  <Select value={workerType} onValueChange={(v) => setWorkerType(v as WorkerType)}>
                    <SelectTrigger id="w-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="occasional">Eventual (Diarista)</SelectItem>
                      <SelectItem value="permanent">Fixo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="w-rate">Diária Específica (R$)</Label>
                  <Input
                    id="w-rate"
                    value={customRateStr}
                    onChange={(e) => setCustomRateStr(e.target.value)}
                    placeholder={`Padrão: ${formatCentsToBRL(defaultCompanyDailyCents)}`}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Se vazio, usa a da empresa ({formatCentsToBRL(defaultCompanyDailyCents)}).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="w-phone">Telefone / WhatsApp</Label>
                  <Input
                    id="w-phone"
                    value={phone}
                    onChange={(e) => setPhone(formatPhoneBR(e.target.value))}
                    placeholder="(00) 00000-0000"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="w-doc">CPF</Label>
                  <Input
                    id="w-doc"
                    value={workerDoc}
                    onChange={(e) => setWorkerDoc(applyMask(e.target.value, CPF_MASK))}
                    placeholder="000.000.000-00"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="w-notes">Observações e Especialidades</Label>
                <Textarea
                  id="w-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Operador de motosserra, plantio de mudas, carpinteiro."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando…' : 'Salvar Trabalhador'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
