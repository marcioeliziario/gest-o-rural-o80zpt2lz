import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  BookOpenText,
  CalendarDays,
  Camera,
  CloudSun,
  MapPin,
  Plus,
  Receipt,
  Sprout,
  Trash2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { getTodayISODate, formatCentsToBRL, parseBRLInputToCents } from '@/lib/money'
import { compressImage, revokePreviewUrls } from '@/lib/imageCompression'
import {
  listFieldDiaryEntries,
  createFieldDiaryEntry,
  deleteFieldDiaryEntry,
  createFieldDiaryLaborCost,
  createFieldDiaryExpense,
  listWorkers,
  listProperties,
  listProjects,
  listCrops,
} from '@/services/dataService'
import type { FieldDiaryEntry, Worker, Property, Project, Crop } from '@/types/database'
import { FieldDiaryPhotoGallery, FieldDiaryCosts } from '@/components/FieldDiaryPhotoGallery'

interface PendingPhoto {
  file: File
  previewUrl: string
}

const emptyForm = {
  propertyId: '',
  projectId: 'none',
  cropId: 'none',
  batchCode: '',
  date: getTodayISODate(),
  activities: '',
  observations: '',
  weather: '',
}

export default function FieldDiaryPage() {
  const { currentCompany } = useAuth()

  const [entries, setEntries] = useState<FieldDiaryEntry[]>([])
  const [workers, setWorkers] = useState<Worker[]>([])
  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [cropsList, setCropsList] = useState<Crop[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Filtros
  const [filterProperty, setFilterProperty] = useState('all')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')

  // Formulário
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([])
  const [compressing, setCompressing] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)

  // Custos vinculados à entrada (visualização)
  const [costsByLink, setCostsByLink] = useState<Record<string, number>>({})

  useEffect(() => {
    document.title = 'Diário de Campo | Gestão Rural'
  }, [])

  useEffect(() => {
    const load = async () => {
      if (!currentCompany?.id) return
      try {
        setLoading(true)
        const [pRes, wRes, projRes, cRes] = await Promise.all([
          listProperties(currentCompany.id),
          listWorkers(currentCompany.id),
          listProjects(currentCompany.id),
          listCrops(currentCompany.id),
        ])
        setProperties(pRes)
        setWorkers(wRes)
        setProjects(projRes)
        setCropsList(cRes)
      } catch (err) {
        console.error(err)
        toast.error('Erro ao carregar dados do diário de campo.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [currentCompany?.id])

  const loadEntries = async () => {
    if (!currentCompany?.id) return
    try {
      const data = await listFieldDiaryEntries(currentCompany.id, {
        propertyId: filterProperty !== 'all' ? filterProperty : undefined,
        fromDate: filterFrom || undefined,
        toDate: filterTo || undefined,
      })
      setEntries(data)

      // Custos por grupo financeiro (rastreáveis no Financeiro).
      // Uma única consulta: pega lançamentos com qualquer um dos links das entradas
      // (origin 'daily_record' OU 'field_diary' — mesma fonte, sem duplicidade).
      const linkIds = [...new Set(data.map((e) => e.financial_link_id).filter(Boolean))] as string[]
      if (linkIds.length > 0) {
        const { pb } = await import('@/lib/pocketbase/client')
        const costs: Record<string, number> = {}
        try {
          const filter = [
            `company_id = "${currentCompany.id}"`,
            'is_active = true',
            `financial_link_id ~ "${linkIds[0]}"`,
            linkIds.length > 1
              ? `(${linkIds.map((id) => `financial_link_id ~ "${id}"`).join(' || ')})`
              : '',
          ]
            .filter(Boolean)
            .join(' && ')
          const txs = await pb.collection('financial_transactions').getFullList<{
            financial_link_id?: string
            amount_cents: number
          }>({ filter })
          for (const t of txs) {
            if (!t.financial_link_id) continue
            costs[t.financial_link_id] = (costs[t.financial_link_id] ?? 0) + (t.amount_cents ?? 0)
          }
        } catch {
          /* custos são visualização — ignora falha */
        }
        setCostsByLink(costs)
      } else {
        setCostsByLink({})
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar entradas do diário.')
    }
  }

  useEffect(() => {
    loadEntries()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCompany?.id, filterProperty, filterFrom, filterTo])

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return
    setCompressing(true)
    try {
      const compressed: PendingPhoto[] = []
      for (const file of files) {
        const { file: compressedFile, previewUrl } = await compressImage(file)
        compressed.push({ file: compressedFile, previewUrl })
      }
      setPendingPhotos((prev) => [...prev, ...compressed].slice(0, 10))
    } catch (err) {
      console.error(err)
      toast.error('Erro ao comprimir imagens. Tente novamente.')
    } finally {
      setCompressing(false)
    }
  }

  const handleRemovePendingPhoto = (idx: number) => {
    setPendingPhotos((prev) => {
      const next = [...prev]
      const [removed] = next.splice(idx, 1)
      if (removed) revokePreviewUrls([removed.previewUrl])
      return next
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!form.propertyId) {
      toast.error('Selecione a propriedade.')
      return
    }
    if (!form.activities.trim()) {
      toast.error('Descreva as atividades executadas.')
      return
    }

    try {
      setSubmitting(true)
      const entry = await createFieldDiaryEntry(currentCompany.id, {
        property_id: form.propertyId,
        project_id: form.projectId !== 'none' ? form.projectId : undefined,
        crop_id: form.cropId !== 'none' ? form.cropId : undefined,
        batch_code: form.batchCode || undefined,
        date: form.date,
        activities: form.activities.trim(),
        observations: form.observations.trim() || undefined,
        weather: form.weather.trim() || undefined,
        photos: pendingPhotos.map((p) => p.file),
      })

      revokePreviewUrls(pendingPhotos.map((p) => p.previewUrl))
      setPendingPhotos([])
      setForm(emptyForm)
      setFormOpen(false)
      toast.success('Entrada do diário registrada com sucesso!')
      await loadEntries()
      void entry
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao registrar entrada do diário'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (entryId: string) => {
    if (!confirm('Excluir esta entrada do diário? As fotos também serão removidas.')) return
    try {
      await deleteFieldDiaryEntry(entryId)
      toast.success('Entrada excluída.')
      await loadEntries()
    } catch {
      toast.error('Erro ao excluir entrada.')
    }
  }

  const totalPhotos = useMemo(
    () => entries.reduce((sum, e) => sum + (e.photos?.length ?? 0), 0),
    [entries],
  )

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpenText className="h-6 w-6 text-cultivation" />
            Diário de Campo
          </h1>
          <p className="text-sm text-muted-foreground">
            Registro fotográfico e financeiro das atividades do campo, por data e propriedade.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)} className="bg-forest hover:bg-forest/90">
          <Plus className="h-4 w-4 mr-1.5" />
          Nova entrada
        </Button>
      </div>

      {/* Filtros */}
      <Card className="border-border shadow-sm">
        <CardContent className="py-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="filter-property" className="text-xs">
                Propriedade
              </Label>
              <Select value={filterProperty} onValueChange={setFilterProperty}>
                <SelectTrigger id="filter-property" aria-label="Filtrar por propriedade">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as propriedades</SelectItem>
                  {properties.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-from" className="text-xs">
                Período — de
              </Label>
              <Input
                id="filter-from"
                type="date"
                value={filterFrom}
                onChange={(e) => setFilterFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filter-to" className="text-xs">
                Período — até
              </Label>
              <Input
                id="filter-to"
                type="date"
                value={filterTo}
                onChange={(e) => setFilterTo(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contagem */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Badge variant="outline" className="text-xs">
          {entries.length} entrada{entries.length === 1 ? '' : 's'}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {totalPhotos} foto{totalPhotos === 1 ? '' : 's'}
        </Badge>
      </div>

      {/* Lista por data */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <Card className="border-dashed border-2 border-border">
          <CardContent className="py-12 text-center space-y-3">
            <BookOpenText className="h-10 w-10 mx-auto text-muted-foreground/50" />
            <div>
              <p className="font-medium">Nenhuma entrada no diário ainda</p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Registre o que foi feito no campo hoje: atividades, clima, fotos das áreas e os
                custos do dia. Você também pode registrar datas passadas (retroativo).
              </p>
            </div>
            <Button onClick={() => setFormOpen(true)} className="bg-forest hover:bg-forest/90">
              <Plus className="h-4 w-4 mr-1.5" />
              Registrar primeira entrada
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <Card key={entry.id} className="border-border shadow-sm overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <Badge
                      variant="outline"
                      className="bg-cultivation/10 text-cultivation border-cultivation/30"
                    >
                      <CalendarDays className="h-3 w-3 mr-1" />
                      {formatDateBR(entry.date)}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      <MapPin className="h-3 w-3 mr-1" />
                      {entry.expand?.property_id?.name ?? 'Propriedade'}
                    </Badge>
                    {entry.batch_code && (
                      <Badge variant="outline" className="text-xs">
                        Talhão: {entry.batch_code}
                      </Badge>
                    )}
                    {entry.expand?.crop_id && (
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-cultivation/10 text-cultivation border-cultivation/30"
                      >
                        <Sprout className="h-3 w-3 mr-1" />
                        {entry.expand.crop_id.name}
                      </Badge>
                    )}
                    {entry.expand?.project_id && (
                      <Badge variant="outline" className="text-[10px]">
                        Projeto: {entry.expand.project_id.name}
                      </Badge>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Excluir entrada"
                    onClick={() => handleDelete(entry.id)}
                    className="text-destructive h-7 w-7 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <CardTitle className="text-sm font-semibold whitespace-pre-wrap">
                  {entry.activities}
                </CardTitle>
                {entry.weather && (
                  <CardDescription className="text-xs flex items-center gap-1">
                    <CloudSun className="h-3 w-3" />
                    {entry.weather}
                  </CardDescription>
                )}
                {entry.observations && (
                  <CardDescription className="text-xs">{entry.observations}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <FieldDiaryPhotoGallery entry={entry} />
                <FieldDiaryCosts entry={entry} costs={costsByLink} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dialog do formulário */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova entrada no diário</DialogTitle>
            <DialogDescription>
              Registre as atividades do campo. Você pode usar uma data passada (retroativo).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="diary-date">
                  Data <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="diary-date"
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diary-property">
                  Propriedade <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.propertyId}
                  onValueChange={(v) => setForm({ ...form, propertyId: v })}
                  required
                >
                  <SelectTrigger id="diary-property" aria-label="Selecionar propriedade">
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="diary-project">Projeto (opcional)</Label>
                <Select
                  value={form.projectId}
                  onValueChange={(v) => setForm({ ...form, projectId: v })}
                >
                  <SelectTrigger id="diary-project">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} {p.status === 'completed' ? '(concluído)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diary-crop">Cultura (opcional)</Label>
                <Select value={form.cropId} onValueChange={(v) => setForm({ ...form, cropId: v })}>
                  <SelectTrigger id="diary-crop">
                    <SelectValue placeholder="Nenhuma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma</SelectItem>
                    {cropsList.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="diary-batch">Talhão (opcional — código/descrição)</Label>
              <Input
                id="diary-batch"
                value={form.batchCode}
                onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
                placeholder="Ex.: Talhão 3 — Cumaru"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="diary-activities">
                Atividades executadas <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="diary-activities"
                required
                rows={4}
                value={form.activities}
                onChange={(e) => setForm({ ...form, activities: e.target.value })}
                placeholder="Ex.: Limpeza de sub-bosque, roçada alrededor das mudas, aplicação de cal..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="diary-weather">Clima (opcional)</Label>
                <Input
                  id="diary-weather"
                  value={form.weather}
                  onChange={(e) => setForm({ ...form, weather: e.target.value })}
                  placeholder="Ex.: Sol com nuvens, 28°C"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="diary-observations">Observações (opcional)</Label>
                <Input
                  id="diary-observations"
                  value={form.observations}
                  onChange={(e) => setForm({ ...form, observations: e.target.value })}
                  placeholder="Anotações adicionais"
                />
              </div>
            </div>

            {/* Fotos */}
            <div className="space-y-2">
              <Label>Fotos do campo (até 10) — comprimidas automaticamente no celular</Label>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                className="sr-only"
                id="diary-photos"
                aria-label="Adicionar fotos do campo"
                onChange={handlePhotoPick}
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={compressing}
                >
                  <Camera className="h-4 w-4 mr-1.5" />
                  {compressing ? 'Comprimindo…' : 'Adicionar fotos'}
                </Button>
                {pendingPhotos.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {pendingPhotos.length} foto{pendingPhotos.length > 1 ? 's' : ''} pronta
                    {pendingPhotos.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {pendingPhotos.length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {pendingPhotos.map((p, idx) => (
                    <div key={p.previewUrl} className="relative aspect-square group">
                      <img
                        src={p.previewUrl}
                        alt={`Foto ${idx + 1} selecionada`}
                        width={160}
                        height={160}
                        className="h-full w-full rounded-md object-cover border border-border"
                      />
                      <button
                        type="button"
                        aria-label={`Remover foto ${idx + 1}`}
                        onClick={() => handleRemovePendingPhoto(idx)}
                        className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full p-0.5"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submitting || compressing}
                className="bg-forest hover:bg-forest/90"
              >
                {submitting ? 'Salvando…' : 'Salvar entrada'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Painel de custos do diário (apenas referência: abre fluxo financeiro dedicado) */}
      <FieldDiaryCostEntry
        properties={properties}
        workers={workers}
        projects={projects}
        onCreated={loadEntries}
      />
    </div>
  )
}

// Painel auxiliar para lançar custos a partir do diário (diárias, combustível etc.)
function FieldDiaryCostEntry({
  properties,
  workers,
  projects,
  onCreated,
}: {
  properties: Property[]
  workers: Worker[]
  projects: Project[]
  onCreated: () => Promise<void> | void
}) {
  const { currentCompany } = useAuth()
  const [open, setOpen] = useState(false)
  const [entryId, setEntryId] = useState('')
  const [entries, setEntries] = useState<FieldDiaryEntry[]>([])
  const [costType, setCostType] = useState<
    'labor' | 'fuel' | 'food' | 'transport' | 'materials' | 'other'
  >('labor')
  const [workerId, setWorkerId] = useState('')
  const [daysWorked, setDaysWorked] = useState('1')
  const [rateStr, setRateStr] = useState('70,00')
  const [amountStr, setAmountStr] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open || !currentCompany?.id) return
    listFieldDiaryEntries(currentCompany.id)
      .then(setEntries)
      .catch(() => setEntries([]))
    if (currentCompany.default_daily_rate_cents) {
      setRateStr((currentCompany.default_daily_rate_cents / 100).toFixed(2).replace('.', ','))
    }
  }, [open, currentCompany?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id || !entryId) return
    const entry = entries.find((e2) => e2.id === entryId)
    if (!entry) {
      toast.error('Selecione a entrada do diário.')
      return
    }

    try {
      setSubmitting(true)
      const linkId = entry.financial_link_id || `diary_${entry.id}`
      if (!entry.financial_link_id) {
        // Persiste o link na entrada para rastreabilidade futura.
        const { pb } = await import('@/lib/pocketbase/client')
        await pb.collection('field_diary_entries').update(entry.id, { financial_link_id: linkId })
      }

      if (costType === 'labor') {
        const worker = workers.find((w) => w.id === workerId)
        const days = parseFloat(daysWorked.replace(',', '.')) || 0
        const rate = parseBRLInputToCents(rateStr) || 0
        if (!workerId || days <= 0 || rate <= 0) {
          toast.error('Preencha trabalhador, diárias e valor da diária.')
          return
        }
        await createFieldDiaryLaborCost(currentCompany.id, {
          entryId: entry.id,
          financialLinkId: linkId,
          workerId,
          propertyId: entry.property_id,
          projectId: entry.project_id,
          date: entry.date,
          daysWorked: days,
          dailyRateCents: rate,
          activityDescription: description || entry.activities,
        })
      } else {
        const amount = parseBRLInputToCents(amountStr)
        if (!amountStr || amount <= 0) {
          toast.error('Informe o valor do gasto.')
          return
        }
        await createFieldDiaryExpense(currentCompany.id, {
          propertyId: entry.property_id,
          projectId: entry.project_id,
          costType,
          date: entry.date,
          amountCents: amount,
          description: description || entry.activities.slice(0, 60),
          paid: true,
        })
      }

      toast.success('Lançamento enviado ao Financeiro com origem do diário.')
      setOpen(false)
      setEntryId('')
      setDescription('')
      setAmountStr('')
      await onCreated()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao lançar custo do diário'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Card className="border-earth/30 bg-earth/5">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-earth">
              <Receipt className="h-4 w-4" />
              <CardTitle className="text-sm font-semibold">
                Lançar custo a partir do diário
              </CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="text-xs">
              Abrir
            </Button>
            {open && <span className="sr-only">Formulário de custo aberto</span>}
          </div>
          <CardDescription className="text-xs">
            Diárias reaproveitam o fluxo único de diárias; combustível, alimentação e transporte
            entram como lançamentos de origem "field_diary" no Financeiro.
          </CardDescription>
        </CardHeader>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Lançar custo do diário</DialogTitle>
            <DialogDescription>
              Escolha a entrada e o tipo de custo. Aparece uma única vez no Financeiro.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cost-entry">Entrada do diário</Label>
              <Select value={entryId} onValueChange={setEntryId} required>
                <SelectTrigger id="cost-entry" aria-label="Selecionar entrada">
                  <SelectValue placeholder="Selecione a entrada" />
                </SelectTrigger>
                <SelectContent>
                  {entries.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {formatDateBR(e.date)} — {e.activities.slice(0, 40)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cost-type">Tipo de custo</Label>
              <Select value={costType} onValueChange={(v) => setCostType(v as typeof costType)}>
                <SelectTrigger id="cost-type" aria-label="Selecionar tipo de custo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="labor">Diárias (mão de obra)</SelectItem>
                  <SelectItem value="fuel">Combustível</SelectItem>
                  <SelectItem value="food">Alimentação</SelectItem>
                  <SelectItem value="transport">Transporte</SelectItem>
                  <SelectItem value="materials">Materiais</SelectItem>
                  <SelectItem value="other">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {costType === 'labor' ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cost-worker">Trabalhador</Label>
                  <Select value={workerId} onValueChange={setWorkerId} required>
                    <SelectTrigger id="cost-worker" aria-label="Selecionar trabalhador">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {workers.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {w.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="cost-days">Diárias</Label>
                    <Input
                      id="cost-days"
                      inputMode="decimal"
                      value={daysWorked}
                      onChange={(e) => setDaysWorked(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cost-rate">Valor (R$)</Label>
                    <Input
                      id="cost-rate"
                      inputMode="decimal"
                      value={rateStr}
                      onChange={(e) => setRateStr(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="cost-amount">Valor (R$)</Label>
                <Input
                  id="cost-amount"
                  inputMode="decimal"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="0,00"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cost-desc">Descrição (opcional)</Label>
              <Input
                id="cost-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Lançando…' : 'Lançar no Financeiro'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
