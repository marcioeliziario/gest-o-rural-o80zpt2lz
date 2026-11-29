import React, { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { BrandLogo } from '@/components/BrandLogo'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ShieldCheck, ShieldAlert, LogOut, Loader2, Ban } from 'lucide-react'
import {
  getPlatformAdminInfo,
  getAdminLicenseSummary,
  PlatformAdminInfo,
  AdminLicenseSummary,
} from '@/lib/commercial'

/**
 * Área do administrador da plataforma (Gestão Rural — MJ Digital).
 *
 * Perfil SEPARADO dos perfis rurais: quem entra aqui é o administrador
 * comercial da plataforma. Ele NÃO tem acesso a dados rurais (projetos,
 * despesas, trabalhadores, diário de campo) — o backend bloqueia essas
 * coleções para ele via regras de API do PocketBase.
 *
 * Esta rodada entrega a fundação mínima: identidade do admin + aviso de que
 * a gestão comercial completa (planos, cobranças, cupons) vem adiante.
 */
export default function PlatformAdminPage() {
  const { user, logout } = useAuth()
  const [adminInfo, setAdminInfo] = useState<PlatformAdminInfo | null>(null)
  const [summary, setSummary] = useState<AdminLicenseSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        setLoading(true)
        const info = await getPlatformAdminInfo()
        const sum = await getAdminLicenseSummary().catch(() => null)
        if (!cancelled) {
          setAdminInfo(info)
          setSummary(sum)
          setLoadError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Erro ao carregar dados comerciais')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  // Usuários rurais (ou anônimos) NÃO acessam /admin — o backend também
  // bloqueia os endpoints comerciais para eles.
  if (!user || !pb.authStore.isValid) {
    return <Navigate to="/auth" replace />
  }
  if (user.is_platform_admin !== true) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 dark:bg-slate-950">
      <header className="border-b bg-white dark:bg-slate-900 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-forest" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">Administração da Plataforma</p>
              <p className="text-xs text-muted-foreground">Gestão Rural &bull; MJ Digital</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="text-destructive">
            <LogOut className="h-4 w-4 mr-1" aria-hidden="true" />
            Sair
          </Button>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-8" tabIndex={-1}>
        <div className="max-w-5xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Painel Comercial</h1>
            <p className="text-sm text-muted-foreground">
              Área do administrador da plataforma — perfis comerciais são separados dos perfis
              rurais.
            </p>
          </div>

          {loading ? (
            <Card>
              <CardContent className="py-12 flex flex-col items-center gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-forest" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">Carregando dados comerciais…</p>
              </CardContent>
            </Card>
          ) : loadError ? (
            <Card className="border-destructive/40">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive text-base">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                  Não foi possível carregar os dados comerciais
                </CardTitle>
                <CardDescription>{loadError}</CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Identidade do Administrador</CardTitle>
                  <CardDescription>
                    Sessão validada no backend via perfil de plataforma (não é superusuário do
                    PocketBase).
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p>
                    <span className="font-medium">Nome:</span> {adminInfo?.name || user.name || '—'}
                  </p>
                  <p>
                    <span className="font-medium">E-mail:</span> {adminInfo?.email || user.email}
                  </p>
                  <p className="flex items-center gap-2 pt-1">
                    <span className="font-medium">Perfil:</span>
                    <Badge variant="secondary" className="bg-forest/10 text-forest">
                      Administrador da Plataforma
                    </Badge>
                  </p>
                </CardContent>
              </Card>

              {summary && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Resumo de Licenças</CardTitle>
                    <CardDescription>
                      Visão agregada apenas da coleção comercial de licenças.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm">
                    <p>
                      Total de licenças registradas: <strong>{summary.total}</strong>
                    </p>
                    <ul className="mt-2 space-y-1">
                      {Object.entries(summary.by_modality).map(([modality, count]) => (
                        <li key={modality} className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-[10px]">
                            {modality}
                          </Badge>
                          <span>{count} empresa(s)</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              <Card className="border-dashed">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Ban className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    Gestão comercial completa — em breve
                  </CardTitle>
                  <CardDescription>
                    Planos, cobranças, cupons, renovação e revogação de licenças serão entregues em
                    uma próxima rodada do adendo comercial SaaS. Esta tela é a fundação mínima
                    necessária para as contas de teste.
                  </CardDescription>
                </CardHeader>
              </Card>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
