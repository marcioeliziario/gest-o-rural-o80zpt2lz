import React, { useState } from 'react'
import { Building2, Check, ChevronsUpDown, Plus, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createCompany } from '@/services/dataService'
import { toast } from 'sonner'
import { parseBRLInputToCents } from '@/lib/money'
import { ROLE_LABELS } from '@/lib/permissions'
import { UserRole } from '@/types/database'

export const CompanySelector: React.FC = () => {
  const {
    currentCompany,
    userCompanies,
    currentMembership,
    setCurrentCompanyId,
    refreshCompanies,
  } = useAuth()
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [tradeName, setTradeName] = useState('')
  const [document, setDocument] = useState('')
  const [dailyRate, setDailyRate] = useState('70,00')
  const [submitting, setSubmitting] = useState(false)

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Informe o nome da empresa ou propriedade principal.')
      return
    }

    try {
      setSubmitting(true)
      const cents = parseBRLInputToCents(dailyRate) || 7000
      const res = await createCompany({
        name: name.trim(),
        trade_name: tradeName.trim() || undefined,
        document: document.trim() || undefined,
        default_daily_rate_cents: cents,
      })

      toast.success(`Empresa "${res.company.name}" criada com sucesso!`)
      await refreshCompanies()
      setCurrentCompanyId(res.company.id)
      setModalOpen(false)
      setName('')
      setTradeName('')
      setDocument('')
      setDailyRate('70,00')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao criar empresa'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  const roleText = currentMembership?.role
    ? ROLE_LABELS[currentMembership.role as UserRole]
    : 'Membro'

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-between px-3 py-2 h-auto text-left hover:bg-sidebar-accent text-sidebar-foreground border border-sidebar-border"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cultivation/20 text-cultivation">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold leading-tight text-sand">
                  {currentCompany?.name || 'Nenhuma empresa'}
                </p>
                <p className="truncate text-[10px] text-sand/60">{roleText}</p>
              </div>
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-sand/50 ml-1" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel className="text-xs">Empresas e Negócios</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {userCompanies.length === 0 ? (
            <div className="p-2 text-xs text-muted-foreground flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              Nenhuma empresa vinculada.
            </div>
          ) : (
            userCompanies.map((comp) => {
              const isSelected = comp.id === currentCompany?.id
              return (
                <DropdownMenuItem
                  key={comp.id}
                  onClick={() => setCurrentCompanyId(comp.id)}
                  className="flex items-center justify-between cursor-pointer"
                >
                  <span className="truncate text-sm">{comp.name}</span>
                  {isSelected && <Check className="h-4 w-4 text-cultivation shrink-0" />}
                </DropdownMenuItem>
              )
            })
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setModalOpen(true)}
            className="cursor-pointer text-cultivation font-medium flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>Cadastrar nova empresa</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog for creating company */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreateCompany}>
            <DialogHeader>
              <DialogTitle>Nova Empresa Rural</DialogTitle>
              <DialogDescription>
                Crie um novo ambiente para administrar suas propriedades rurais, projetos e
                finanças.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Razão Social / Nome da Empresa *</Label>
                <Input
                  id="company-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Fazenda Santa Maria Agropecuária"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-trade">Nome Fantasia (Opcional)</Label>
                <Input
                  id="company-trade"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  placeholder="Ex: Fazenda Santa Maria"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-doc">CNPJ / CPF do Produtor (Opcional)</Label>
                <Input
                  id="company-doc"
                  value={document}
                  onChange={(e) => setDocument(e.target.value)}
                  placeholder="00.000.000/0000-00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="company-rate">Valor Padrão da Diária (R$)</Label>
                <Input
                  id="company-rate"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  placeholder="70,00"
                />
                <p className="text-[11px] text-muted-foreground">
                  Referência inicial configurável (R$ 70,00 padrão, editável a qualquer momento nas
                  configurações).
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Criando…' : 'Criar Empresa'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
