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
  Settings,
  Building2,
  Users2,
  Shield,
  DollarSign,
  UserCheck,
  UserPlus,
  Trash2,
} from 'lucide-react'
import {
  updateCompany,
  listCompanyMembers,
  addCompanyMember,
  updateMemberRole,
  removeMember,
} from '@/services/dataService'
import { formatCentsToBRL, parseBRLInputToCents } from '@/lib/money'
import { ROLE_LABELS } from '@/lib/permissions'
import { UserRole, CompanyMember } from '@/types/database'
import { toast } from 'sonner'
import {
  getLicenseStatus,
  LicenseStatus,
  LICENSE_STATUS_LABELS,
  LICENSE_MODALITY_LABELS,
} from '@/lib/commercial'
import { KeyRound } from 'lucide-react'

function useCompanyLicense(companyId?: string) {
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  useEffect(() => {
    let cancelled = false
    getLicenseStatus()
      .then((all) => {
        if (!cancelled) {
          const found = all.find((l) => l.company_id === companyId) || null
          setLicense(found)
        }
      })
      .catch(() => {
        if (!cancelled) setLicense(null)
      })
    return () => {
      cancelled = true
    }
  }, [companyId])
  return license
}

export default function SettingsPage() {
  const { user, currentCompany, currentMembership, permissions, refreshCompanies } = useAuth()
  const companyLicense = useCompanyLicense(currentCompany?.id)

  // Company settings
  const [compName, setCompName] = useState('')
  const [tradeName, setTradeName] = useState('')
  const [compDocument, setCompDocument] = useState('')
  const [dailyRateStr, setDailyRateStr] = useState('70,00')
  const [savingCompany, setSavingCompany] = useState(false)

  // Members management
  const [members, setMembers] = useState<CompanyMember[]>([])
  const [loadingMembers, setLoadingMembers] = useState(false)
  const [inviteModalOpen, setInviteModalOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<UserRole>('operator')
  const [inviting, setInviting] = useState(false)

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Configurações | Gestão Rural'
    }
  }, [])

  useEffect(() => {
    if (currentCompany) {
      setCompName(currentCompany.name || '')
      setTradeName(currentCompany.trade_name || '')
      setCompDocument(currentCompany.document || '')
      if (currentCompany.default_daily_rate_cents) {
        setDailyRateStr(
          (currentCompany.default_daily_rate_cents / 100).toFixed(2).replace('.', ','),
        )
      }
    }
  }, [currentCompany])

  const loadMembers = async () => {
    if (!currentCompany?.id) return
    try {
      setLoadingMembers(true)
      const res = await listCompanyMembers(currentCompany.id)
      setMembers(res)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingMembers(false)
    }
  }

  useEffect(() => {
    loadMembers()
  }, [currentCompany?.id])

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!permissions.canManageCompany) {
      toast.error('Apenas Administradores e Proprietários podem alterar configurações da empresa.')
      return
    }

    try {
      setSavingCompany(true)
      const rateCents = parseBRLInputToCents(dailyRateStr) || 7000
      await updateCompany(currentCompany.id, {
        name: compName.trim(),
        trade_name: tradeName.trim() || undefined,
        document: compDocument.trim() || undefined,
        default_daily_rate_cents: rateCents,
      })

      toast.success('Configurações da empresa salvas com sucesso!')
      await refreshCompanies()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar'
      toast.error(msg)
    } finally {
      setSavingCompany(false)
    }
  }

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentCompany?.id) return
    if (!permissions.canManageMembers) {
      toast.error('Sem permissão para adicionar usuários.')
      return
    }

    try {
      setInviting(true)
      await addCompanyMember(currentCompany.id, inviteEmail.trim(), inviteRole)
      toast.success(`Usuário ${inviteEmail} adicionado com a função ${ROLE_LABELS[inviteRole]}!`)
      setInviteModalOpen(false)
      setInviteEmail('')
      await loadMembers()
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro ao adicionar membro. Verifique se o e-mail já possui conta cadastrada.'
      toast.error(msg)
    } finally {
      setInviting(false)
    }
  }

  const handleRoleChange = async (memberId: string, newRole: UserRole) => {
    try {
      await updateMemberRole(memberId, newRole)
      toast.success('Perfil de acesso atualizado!')
      await loadMembers()
    } catch (err) {
      toast.error('Erro ao atualizar perfil do membro.')
    }
  }

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Tem certeza que deseja remover este usuário da empresa?')) return
    try {
      await removeMember(memberId)
      toast.success('Usuário removido da empresa.')
      await loadMembers()
    } catch (err) {
      toast.error('Erro ao remover usuário.')
    }
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações & Governança</h1>
        <p className="text-sm text-muted-foreground">
          Gestão da empresa rural, valor de referência de diárias e controle de usuários e
          permissões.
        </p>
      </div>

      {/* Status da licença comercial (leitura — escrita exclusiva do backend) */}
      {companyLicense && (
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-cultivation" aria-hidden="true" />
              <CardTitle className="text-base font-semibold">Licença da Empresa</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Gerida exclusivamente pela equipe comercial MJ Digital — não pode ser alterada por
              aqui.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs space-y-1">
            <p className="flex items-center gap-2">
              <span className="font-medium">Situação:</span>
              <Badge
                variant={companyLicense.blocked ? 'destructive' : 'secondary'}
                className={companyLicense.blocked ? '' : 'bg-forest/10 text-forest'}
              >
                {LICENSE_STATUS_LABELS[companyLicense.status]}
              </Badge>
            </p>
            <p>
              <span className="font-medium">Modalidade:</span>{' '}
              {LICENSE_MODALITY_LABELS[
                companyLicense.modality as keyof typeof LICENSE_MODALITY_LABELS
              ] || companyLicense.modality}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Dados da Empresa & Diária Padrão */}
      <Card className="border-border shadow-sm">
        <form onSubmit={handleSaveCompany}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-cultivation" />
              <CardTitle className="text-base font-semibold">Parâmetros da Empresa Rural</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configurações aplicáveis a todas as propriedades vinculadas a esta empresa.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="set-name">Razão Social / Nome Oficial</Label>
                <Input
                  id="set-name"
                  value={compName}
                  onChange={(e) => setCompName(e.target.value)}
                  disabled={!permissions.canManageCompany}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-trade">Nome Fantasia</Label>
                <Input
                  id="set-trade"
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  disabled={!permissions.canManageCompany}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="set-doc">CNPJ / CPF</Label>
                <Input
                  id="set-doc"
                  value={compDocument}
                  onChange={(e) => setCompDocument(e.target.value)}
                  disabled={!permissions.canManageCompany}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-rate">Valor Padrão da Diária (R$)</Label>
                <Input
                  id="set-rate"
                  value={dailyRateStr}
                  onChange={(e) => setDailyRateStr(e.target.value)}
                  disabled={!permissions.canManageCompany}
                  required
                />
                <p className="text-[10px] text-muted-foreground">
                  Referência configurável para novos registros (R$ 70,00 inicial). Pode ser editada
                  a qualquer momento.
                </p>
              </div>
            </div>
          </CardContent>

          {permissions.canManageCompany && (
            <CardFooter className="flex justify-end border-t border-border/60 pt-3">
              <Button
                type="submit"
                disabled={savingCompany}
                className="bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {savingCompany ? 'Salvando…' : 'Salvar Parâmetros'}
              </Button>
            </CardFooter>
          )}
        </form>
      </Card>

      {/* Gestão de Membros e Perfis de Acesso */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Users2 className="h-5 w-5 text-cultivation" />
              <CardTitle className="text-base font-semibold">Membros e Níveis de Acesso</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Controle de permissões baseado em funções (Proprietário, Administrador, Gerente,
              Operador, Consultor).
            </CardDescription>
          </div>
          {permissions.canManageMembers && (
            <Button size="sm" onClick={() => setInviteModalOpen(true)} className="text-xs">
              <UserPlus className="h-3.5 w-3.5 mr-1.5" />
              Adicionar Usuário
            </Button>
          )}
        </CardHeader>

        <CardContent>
          {loadingMembers ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-12 bg-muted animate-pulse rounded" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-border text-xs">
              {members.map((m) => {
                const isCurrentUser = m.user_id === user?.id
                const isOwner = m.role === 'owner'
                const displayUser = m.expand?.user_id

                return (
                  <div
                    key={m.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground truncate">
                          {displayUser?.name || displayUser?.email || m.user_id}
                        </span>
                        {isCurrentUser && (
                          <Badge variant="outline" className="text-[10px]">
                            Você
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {displayUser?.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {permissions.canManageMembers && !isOwner && !isCurrentUser ? (
                        <Select
                          value={m.role}
                          onValueChange={(newRole) => handleRoleChange(m.id, newRole as UserRole)}
                        >
                          <SelectTrigger className="text-xs h-8 w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="owner">Proprietário</SelectItem>
                            <SelectItem value="admin">Administrador</SelectItem>
                            <SelectItem value="manager">Gerente</SelectItem>
                            <SelectItem value="operator">Operador</SelectItem>
                            <SelectItem value="consultant">Consultor (Leitura)</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="secondary" className="text-xs">
                          {ROLE_LABELS[m.role]}
                        </Badge>
                      )}

                      {permissions.canManageMembers && !isOwner && !isCurrentUser && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveMember(m.id)}
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          aria-label="Remover membro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Matriz de Perfis Informativa */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield className="h-4 w-4 text-cultivation" />
            Matriz de Permissões da Versão 0.0.1
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <ul className="list-disc pl-4 space-y-1">
            <li>
              <strong>Proprietário (Owner):</strong> Acesso total, exclusão segura e gestão completa
              de membros e pagamentos.
            </li>
            <li>
              <strong>Administrador:</strong> Gestão operacional, finanças, diárias e configuração
              de parâmetros.
            </li>
            <li>
              <strong>Gerente:</strong> Criação e edição de diárias, trabalhadores, projetos e
              despesas operacionais.
            </li>
            <li>
              <strong>Operador:</strong> Lança diárias e despesas no campo; não pode excluir nem
              inativar lançamentos.
            </li>
            <li>
              <strong>Consultor:</strong> Acesso estritamente somente leitura para auditoria e
              acompanhamento físico-financeiro.
            </li>
          </ul>
        </CardContent>
      </Card>

      {/* Modal Adicionar Usuário */}
      <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleInviteMember}>
            <DialogHeader>
              <DialogTitle>Vincular Usuário à Empresa</DialogTitle>
              <DialogDescription>
                Informe o e-mail cadastrado na plataforma e o perfil de acesso.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-3 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="inv-email">E-mail do Usuário *</Label>
                <Input
                  id="inv-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="usuario@fazenda.com.br"
                  required
                />
                <p className="text-[10px] text-muted-foreground">
                  O usuário deve criar previamente uma conta de acesso na tela inicial.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-role">Perfil de Acesso</Label>
                <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as UserRole)}>
                  <SelectTrigger id="inv-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Administrador</SelectItem>
                    <SelectItem value="manager">Gerente</SelectItem>
                    <SelectItem value="operator">Operador</SelectItem>
                    <SelectItem value="consultant">Consultor (Apenas Leitura)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setInviteModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={inviting}>
                {inviting ? 'Vinculando…' : 'Vincular Membro'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
