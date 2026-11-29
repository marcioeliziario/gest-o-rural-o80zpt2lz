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
import { Sprout, Plus, Sparkles, Leaf, Info } from 'lucide-react'
import { listCrops, createCrop, INITIAL_CROPS_SUGGESTIONS } from '@/services/dataService'
import { Crop, CropCycle } from '@/types/database'
import { toast } from 'sonner'

export default function CropsPage() {
  const { currentCompany, permissions } = useAuth()
  const [crops, setCrops] = useState<Crop[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [scientificName, setScientificName] = useState('')
  const [cycleType, setCycleType] = useState<CropCycle>('perennial')
  const [variety, setVariety] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    document.title = 'Agricultura & Culturas | Gestão Rural'
  }, [])

  const loadCrops = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const res = await listCrops(currentCompany.id)
      setCrops(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar culturas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCrops()
  }, [currentCompany?.id])

  const handleSelectSuggested = (cropName: string) => {
    setName(cropName)
    setCycleType('perennial')
    setModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!name.trim()) {
      toast.error('Informe o nome da cultura.')
      return
    }

    try {
      setSubmitting(true)
      await createCrop(currentCompany.id, {
        name: name.trim(),
        scientific_name: scientificName.trim() || undefined,
        cycle_type: cycleType,
        variety: variety.trim() || undefined,
        notes: notes.trim() || undefined,
      })

      toast.success(`Cultura "${name}" cadastrada com sucesso!`)
      setModalOpen(false)
      setName('')
      setScientificName('')
      setVariety('')
      setNotes('')
      await loadCrops()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cadastrar cultura'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const cycleLabels: Record<CropCycle, string> = {
    perennial: 'Perene',
    annual: 'Anual',
    semi_perennial: 'Semiperene',
    intercropped: 'Consorciada',
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agricultura & Culturas</h1>
          <p className="text-sm text-muted-foreground">
            Culturas perenes, anuais e consorciadas monitoradas na propriedade.
          </p>
        </div>
        {permissions.canCreateEntity && (
          <Button
            onClick={() => {
              setName('')
              setModalOpen(true)
            }}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Nova Cultura
          </Button>
        )}
      </div>

      {/* Sugestões Rápidas (Cumaru, Castanha, Açaí, Café, Cacau) */}
      <Card className="border-cultivation/30 bg-cultivation/5">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2 text-cultivation">
            <Sparkles className="h-4 w-4" />
            <CardTitle className="text-sm font-semibold">
              Sugestões Iniciais de Culturas Agroflorestais e Perenes
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Culturas identificadas no projeto inicial. Clique para cadastrar rapidamente:
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {INITIAL_CROPS_SUGGESTIONS.map((sug) => {
              const alreadyExists = crops.some(
                (c) => c.name.toLowerCase() === sug.name.toLowerCase(),
              )
              return (
                <Button
                  key={sug.name}
                  variant={alreadyExists ? 'outline' : 'secondary'}
                  size="sm"
                  disabled={alreadyExists || !permissions.canCreateEntity}
                  onClick={() => handleSelectSuggested(sug.name)}
                  className="text-xs h-7"
                >
                  <Leaf className="h-3 w-3 mr-1 text-cultivation" />
                  {sug.name}
                  {alreadyExists && (
                    <span className="ml-1 text-[10px] text-muted-foreground">(Adicionada)</span>
                  )}
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : crops.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <Sprout className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhuma cultura cadastrada</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Cadastre as culturas produzidas pela fazenda (como Cumaru, Açaí, Café, Cacau ou
            Castanha-do-pará) para associar a talhões e projetos.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {crops.map((c) => (
            <Card key={c.id} className="border-border shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base font-semibold">{c.name}</CardTitle>
                    {c.scientific_name && (
                      <p className="text-xs italic text-muted-foreground">{c.scientific_name}</p>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-cultivation/10 text-cultivation border-cultivation/30"
                  >
                    {c.cycle_type ? cycleLabels[c.cycle_type] : 'Perene'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {c.variety && (
                  <div>
                    <span className="font-medium text-foreground">Variedade/Clone:</span>{' '}
                    <span className="text-muted-foreground">{c.variety}</span>
                  </div>
                )}
                {c.notes && (
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{c.notes}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Nova Cultura */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Cadastrar Cultura</DialogTitle>
              <DialogDescription>
                Adicione qualquer cultura agrícola (perene, anual ou consorciada).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="crop-name">Nome da Cultura *</Label>
                <Input
                  id="crop-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Cumaru ou Café Conilon"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crop-cycle">Ciclo Produtivo</Label>
                <Select value={cycleType} onValueChange={(v) => setCycleType(v as CropCycle)}>
                  <SelectTrigger id="crop-cycle">
                    <SelectValue placeholder="Selecione o ciclo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="perennial">Perene (árvores, café, cacau, açaí)</SelectItem>
                    <SelectItem value="annual">Anual (milho, feijão, hortaliças)</SelectItem>
                    <SelectItem value="semi_perennial">Semiperene (cana, banana)</SelectItem>
                    <SelectItem value="intercropped">Consorciada / Agroflorestal (SAF)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crop-variety">Variedade ou Origem das Mudas</Label>
                <Input
                  id="crop-variety"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  placeholder="Ex: Mudas selecionadas / BRS Pará"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crop-sci">Nome Científico (Opcional)</Label>
                <Input
                  id="crop-sci"
                  value={scientificName}
                  onChange={(e) => setScientificName(e.target.value)}
                  placeholder="Ex: Dipteryx odorata"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="crop-notes">Observações</Label>
                <Textarea
                  id="crop-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Detalhes de espaçamento, solo ou época ideal de plantio."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando…' : 'Salvar Cultura'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
