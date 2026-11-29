import React, { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ArrowLeft, DollarSign, ShieldCheck } from 'lucide-react'
import {
  listProperties,
  listProjects,
  listExpenseCategories,
  createManualFinancialTransaction,
} from '@/services/dataService'
import {
  Property,
  Project,
  ExpenseCategory,
  TransactionType,
  PaymentStatus,
  PaymentMethod,
} from '@/types/database'
import { formatCentsToBRL, getTodayISODate, parseBRLInputToCents } from '@/lib/money'
import { toast } from 'sonner'
import { Link, useNavigate } from 'react-router-dom'

export default function NewTransactionPage() {
  const { currentCompany } = useAuth()
  const navigate = useNavigate()

  const [properties, setProperties] = useState<Property[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Form
  const [propertyId, setPropertyId] = useState('')
  const [projectId, setProjectId] = useState<string>('none')
  const [categoryId, setCategoryId] = useState<string>('none')
  const [transactionType, setTransactionType] = useState<TransactionType>('operational_expense')
  const [date, setDate] = useState(getTodayISODate())
  const [amountStr, setAmountStr] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending')
  const [description, setDescription] = useState('')
  const [supplierOrPerson, setSupplierOrPerson] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix')
  const [notes, setNotes] = useState('')

  useEffect(() => {
    document.title = 'Novo Lançamento Financeiro | Gestão Rural'
  }, [])

  useEffect(() => {
    const loadData = async () => {
      if (!currentCompany?.id) return
      try {
        setLoading(true)
        const [pRes, projRes, cRes] = await Promise.all([
          listProperties(currentCompany.id),
          listProjects(currentCompany.id),
          listExpenseCategories(currentCompany.id),
        ])
        setProperties(pRes)
        setProjects(projRes)
        setCategories(cRes)

        if (pRes.length > 0) setPropertyId(pRes[0].id)
      } catch (err) {
        console.error(err)
        toast.error('Erro ao carregar dados auxiliares.')
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [currentCompany?.id])

  // Ajusta automaticamente para investimento quando um projeto é selecionado
  const handleProjectChange = (newProjId: string) => {
    setProjectId(newProjId)
    if (newProjId !== 'none') {
      setTransactionType('investment')
    } else {
      setTransactionType('operational_expense')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!description.trim()) {
      toast.error('Informe a descrição do lançamento.')
      return
    }
    if (!propertyId) {
      toast.error('Selecione a propriedade vinculada.')
      return
    }

    const amountCents = parseBRLInputToCents(amountStr)
    if (amountCents <= 0) {
      toast.error('Informe um valor financeiro válido maior que zero.')
      return
    }

    try {
      setSubmitting(true)
      await createManualFinancialTransaction(currentCompany.id, {
        property_id: propertyId,
        project_id: projectId !== 'none' ? projectId : undefined,
        category_id: categoryId !== 'none' ? categoryId : undefined,
        transaction_type: transactionType,
        date,
        amount_cents: amountCents,
        payment_status: paymentStatus,
        description: description.trim(),
        supplier_or_person: supplierOrPerson.trim() || undefined,
        payment_date: paymentStatus === 'paid' ? date : undefined,
        payment_method: paymentMethod,
        notes: notes.trim() || undefined,
      })

      toast.success('Lançamento financeiro registrado com sucesso!')
      navigate('/financeiro')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar lançamento'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" asChild>
          <Link to="/financeiro">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Voltar
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Novo Lançamento Financeiro</h1>
          <p className="text-sm text-muted-foreground">
            Lançamento manual de despesas operacionais ou investimentos de implantação.
          </p>
        </div>
      </div>

      <Card className="border-border shadow-sm">
        <form onSubmit={handleSubmit}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Dados da Transação</CardTitle>
            <CardDescription className="text-xs">
              Valores são armazenados em centavos inteiros garantindo integridade e precisão
              matemática.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <Label htmlFor="tx-desc">Descrição do Lançamento / Despesa *</Label>
              <Input
                id="tx-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Combustível gasolina motores (50L), Tubos de PVC para irrigação..."
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-amount">Valor (R$) *</Label>
                <Input
                  id="tx-amount"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder="Ex: 350,00"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-date">Data de Competência *</Label>
                <Input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-type">Classificação Contábil *</Label>
                <Select
                  value={transactionType}
                  onValueChange={(v) => setTransactionType(v as TransactionType)}
                >
                  <SelectTrigger id="tx-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operational_expense">
                      Despesa Operacional (Custeio)
                    </SelectItem>
                    <SelectItem value="investment">Investimento (Implantação / Obras)</SelectItem>
                    <SelectItem value="revenue">Receita</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-cat">Categoria</Label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger id="tx-cat">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Outros / Não categorizado</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-prop">Propriedade Rural *</Label>
                <Select value={propertyId} onValueChange={setPropertyId} required>
                  <SelectTrigger id="tx-prop">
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
                <Label htmlFor="tx-proj">Projeto Vinculado (Opcional)</Label>
                <Select value={projectId} onValueChange={handleProjectChange}>
                  <SelectTrigger id="tx-proj">
                    <SelectValue placeholder="Nenhum" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum (Despesa Geral da Fazenda)</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tx-supp">Fornecedor / Favorecido (Opcional)</Label>
                <Input
                  id="tx-supp"
                  value={supplierOrPerson}
                  onChange={(e) => setSupplierOrPerson(e.target.value)}
                  placeholder="Ex: Posto Alvorada, Casa dos Parafusos..."
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tx-status">Situação do Pagamento</Label>
                <Select
                  value={paymentStatus}
                  onValueChange={(v) => setPaymentStatus(v as PaymentStatus)}
                >
                  <SelectTrigger id="tx-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">A Pagar (Pendente)</SelectItem>
                    <SelectItem value="paid">Pago (Quitado)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {paymentStatus === 'paid' && (
              <div className="space-y-1.5">
                <Label htmlFor="tx-method">Forma de Pagamento</Label>
                <Select
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                >
                  <SelectTrigger id="tx-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pix">PIX</SelectItem>
                    <SelectItem value="cash">Dinheiro em espécie</SelectItem>
                    <SelectItem value="transfer">Transferência Bancária</SelectItem>
                    <SelectItem value="bank_slip">Boleto Bancário</SelectItem>
                    <SelectItem value="card">Cartão de Crédito / Débito</SelectItem>
                    <SelectItem value="other">Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="tx-notes">Observações / Comprovante</Label>
              <Textarea
                id="tx-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Número da nota fiscal, condições de entrega ou garantia."
                rows={2}
              />
            </div>
          </CardContent>

          <CardFooter className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" asChild>
              <Link to="/financeiro">Cancelar</Link>
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              {submitting ? 'Salvando…' : 'Salvar Lançamento'}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
