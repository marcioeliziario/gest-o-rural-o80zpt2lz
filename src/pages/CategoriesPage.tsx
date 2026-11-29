import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { ArrowLeft, Plus, Tags, CheckCircle2 } from 'lucide-react'
import { listExpenseCategories, createExpenseCategory } from '@/services/dataService'
import { ExpenseCategory } from '@/types/database'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'

export default function CategoriesPage() {
  const { currentCompany, permissions } = useAuth()
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [type, setType] = useState<'expense' | 'investment' | 'both'>('expense')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    document.title = 'Categorias de Despesas | Gestão Rural'
  }, [])

  const loadCategories = async () => {
    if (!currentCompany?.id) return
    try {
      setLoading(true)
      const res = await listExpenseCategories(currentCompany.id)
      setCategories(res)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar categorias.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [currentCompany?.id])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!name.trim()) {
      toast.error('Informe o nome da categoria.')
      return
    }

    try {
      setSubmitting(true)
      await createExpenseCategory(currentCompany.id, name.trim(), type)
      toast.success(`Categoria "${name}" criada com sucesso!`)
      setModalOpen(false)
      setName('')
      await loadCategories()
    } catch (err) {
      toast.error('Erro ao criar categoria.')
    } finally {
      setSubmitting(false)
    }
  }

  const typeLabels = {
    expense: 'Despesa Operacional',
    investment: 'Investimento de Implantação',
    both: 'Ambos (Despesa / Investimento)',
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link to="/financeiro">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Voltar
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Categorias de Despesa</h1>
            <p className="text-sm text-muted-foreground">
              Classificação das contas e gastos rurais configuradas por empresa.
            </p>
          </div>
        </div>
        {permissions.canCreateEntity && (
          <Button
            onClick={() => setModalOpen(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Nova Categoria
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((cat) => (
          <Card key={cat.id} className="border-border shadow-sm">
            <CardContent className="p-3.5 flex items-center justify-between text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                  <Tags className="h-3.5 w-3.5 text-cultivation" />
                  {cat.name}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {cat.type ? typeLabels[cat.type] : 'Geral'}
                </div>
              </div>
              {cat.is_default && (
                <Badge variant="outline" className="text-[9px] bg-sand/30">
                  Padrão
                </Badge>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Nova Categoria</DialogTitle>
              <DialogDescription>
                Crie categorias específicas conforme as necessidades agronômicas e operacionais.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Nome da Categoria *</Label>
                <Input
                  id="cat-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Análise de Solo, Fretes Especiais..."
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-type">Tipo</Label>
                <Select value={type} onValueChange={(v) => setType(v as any)}>
                  <SelectTrigger id="cat-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expense">Despesa Operacional</SelectItem>
                    <SelectItem value="investment">Investimento de Implantação</SelectItem>
                    <SelectItem value="both">Ambos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Salvando…' : 'Salvar Categoria'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
