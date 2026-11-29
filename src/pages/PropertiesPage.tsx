import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MapPin, Plus, TreePine, Layers, FileText, AlertTriangle } from 'lucide-react'
import { listProperties, createProperty, updateProperty } from '@/services/dataService'
import { Property } from '@/types/database'
import { toast } from 'sonner'

export default function PropertiesPage() {
  const { currentCompany, permissions } = useAuth()
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [coordinates, setCoordinates] = useState('')
  const [totalArea, setTotalArea] = useState('')
  const [productiveArea, setProductiveArea] = useState('')
  const [preservationArea, setPreservationArea] = useState('')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    document.title = 'Propriedades Rurais | Gestão Rural'
  }, [])

  const loadProperties = async () => {
    if (!currentCompany?.id) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      const res = await listProperties(currentCompany.id)
      setProperties(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao listar propriedades.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProperties()
  }, [currentCompany?.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!name.trim()) {
      toast.error('Informe o nome da propriedade.')
      return
    }

    try {
      setSubmitting(true)
      await createProperty(currentCompany.id, {
        name: name.trim(),
        location: location.trim() || undefined,
        coordinates: coordinates.trim() || undefined,
        total_area_ha: totalArea ? parseFloat(totalArea) : undefined,
        productive_area_ha: productiveArea ? parseFloat(productiveArea) : undefined,
        preservation_area_ha: preservationArea ? parseFloat(preservationArea) : undefined,
        notes: notes.trim() || undefined,
        is_active: true,
      })

      toast.success('Propriedade cadastrada com sucesso!')
      setModalOpen(false)
      setName('')
      setLocation('')
      setCoordinates('')
      setTotalArea('')
      setProductiveArea('')
      setPreservationArea('')
      setNotes('')
      await loadProperties()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cadastrar propriedade'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Propriedades Rurais</h1>
          <p className="text-sm text-muted-foreground">
            Cadastro e mapeamento das áreas, matrículas e limites territoriais da empresa.
          </p>
        </div>
        {permissions.canCreateEntity && (
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Nova Propriedade
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />
          ))}
        </div>
      ) : properties.length === 0 ? (
        <Card className="border-dashed p-8 text-center space-y-3">
          <MapPin className="h-10 w-10 mx-auto text-muted-foreground/50" />
          <h2 className="text-base font-semibold">Nenhuma propriedade cadastrada</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Cadastre as fazendas, sítios ou glebas administradas por esta empresa rural para
            associar projetos e talhões.
          </p>
          {permissions.canCreateEntity && (
            <Button onClick={() => setModalOpen(true)} variant="outline" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Cadastrar Propriedade
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {properties.map((prop) => (
            <Card key={prop.id} className="border-border shadow-sm flex flex-col justify-between">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <CardTitle className="text-base font-semibold text-foreground">
                      {prop.name}
                    </CardTitle>
                    {prop.location && (
                      <CardDescription className="text-xs flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-cultivation shrink-0" />
                        <span className="truncate">{prop.location}</span>
                      </CardDescription>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] bg-cultivation/10 text-cultivation border-cultivation/30"
                  >
                    Ativa
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2 py-2 border-y border-border/60 text-center">
                  <div>
                    <div className="text-[10px] text-muted-foreground">Área Total</div>
                    <div className="font-semibold text-sm">{prop.total_area_ha ?? '-'} ha</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Produtiva</div>
                    <div className="font-semibold text-sm text-cultivation">
                      {prop.productive_area_ha ?? '-'} ha
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-muted-foreground">Preservação</div>
                    <div className="font-semibold text-sm text-forest">
                      {prop.preservation_area_ha ?? '-'} ha
                    </div>
                  </div>
                </div>

                {prop.coordinates && (
                  <div className="text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">Coordenadas:</span>{' '}
                    {prop.coordinates}
                  </div>
                )}
                {prop.notes && (
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{prop.notes}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Nova Propriedade */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>Nova Propriedade Rural</DialogTitle>
              <DialogDescription>
                Informe os dados cadastrais da gleba, sítio ou fazenda.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="prop-name">Nome da Propriedade *</Label>
                <Input
                  id="prop-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Sítio Três Palmeiras"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-loc">Localização / Município / Rota de Acesso</Label>
                <Input
                  id="prop-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ex: Tomé-Açu - PA, km 18 vicinal leste"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-coords">Coordenadas Geográficas (Texto / GPS)</Label>
                <Input
                  id="prop-coords"
                  value={coordinates}
                  onChange={(e) => setCoordinates(e.target.value)}
                  placeholder="Ex: -2.4178, -48.1534"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prop-total">Área Total (ha)</Label>
                  <Input
                    id="prop-total"
                    type="number"
                    step="0.01"
                    min="0"
                    value={totalArea}
                    onChange={(e) => setTotalArea(e.target.value)}
                    placeholder="Ex: 50.0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-prod">Área Produtiva (ha)</Label>
                  <Input
                    id="prop-prod"
                    type="number"
                    step="0.01"
                    min="0"
                    value={productiveArea}
                    onChange={(e) => setProductiveArea(e.target.value)}
                    placeholder="Ex: 35.0"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prop-pres">Preservação (ha)</Label>
                  <Input
                    id="prop-pres"
                    type="number"
                    step="0.01"
                    min="0"
                    value={preservationArea}
                    onChange={(e) => setPreservationArea(e.target.value)}
                    placeholder="Ex: 15.0"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prop-notes">Observações e Infraestrutura Existente</Label>
                <Textarea
                  id="prop-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Informações sobre documentação, topografia, fontes de água ou acessos."
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando…' : 'Salvar Propriedade'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
