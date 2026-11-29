import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { BrandLogo } from '@/components/BrandLogo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function AuthPage() {
  const navigate = useNavigate()
  const { refreshCompanies } = useAuth()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Login form
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')

  // Register form
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!loginEmail || !loginPassword) {
      toast.error('Preencha e-mail e senha')
      return
    }

    try {
      setSubmitting(true)
      const auth = await pb.collection('users').authWithPassword(loginEmail.trim(), loginPassword)
      toast.success('Login realizado com sucesso!')
      // Administrador da plataforma é direcionado à área comercial /admin;
      // usuários rurais seguem para o app (/Layout rural).
      if (auth.record?.is_platform_admin === true) {
        navigate('/admin')
        return
      }
      await refreshCompanies()
      navigate('/')
    } catch (err: unknown) {
      console.error(err)
      toast.error('E-mail ou senha incorretos. Verifique suas credenciais.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!regEmail || !regPassword) {
      toast.error('Preencha os campos obrigatórios')
      return
    }
    if (regPassword !== regPasswordConfirm) {
      toast.error('As senhas digitadas não coincidem')
      return
    }
    if (regPassword.length < 8) {
      toast.error('A senha deve conter no mínimo 8 caracteres')
      return
    }

    try {
      setSubmitting(true)
      // 1. Create user
      await pb.collection('users').create({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        passwordConfirm: regPasswordConfirm,
      })

      // 2. Login
      await pb.collection('users').authWithPassword(regEmail.trim(), regPassword)
      toast.success('Conta criada com sucesso! Bem-vindo ao Gestão Rural.')
      await refreshCompanies()
      navigate('/')
    } catch (err: unknown) {
      console.error(err)
      const message = err instanceof Error ? err.message : 'Erro ao criar conta'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-sand/30 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo size="lg" />
          <p className="text-xs text-muted-foreground max-w-xs mt-1">
            Plataforma modular para administração de propriedades, investimentos e atividades
            rurais.
          </p>
        </div>

        <Card className="shadow-lg border-border">
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
            <CardHeader className="pb-3">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="register">Criar Conta</TabsTrigger>
              </TabsList>
            </CardHeader>

            <TabsContent value="login" className="m-0">
              <form onSubmit={handleLogin}>
                <CardContent className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">E-mail</Label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="username"
                      placeholder="produtor@fazenda.com.br"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="login-password">Senha</Label>
                    </div>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                        className="pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="flex flex-col gap-3 pt-2">
                  <Button
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Entrando…
                      </>
                    ) : (
                      'Entrar na Plataforma'
                    )}
                  </Button>
                  <p className="text-[11px] text-center text-muted-foreground">
                    Acesso exclusivo e seguro aos dados da sua propriedade rural.
                  </p>
                </CardFooter>
              </form>
            </TabsContent>

            <TabsContent value="register" className="m-0">
              <form onSubmit={handleRegister}>
                <CardContent className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="reg-name">Nome Completo</Label>
                    <Input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ex: Carlos Eduardo Silveira"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">E-mail</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      autoComplete="username"
                      placeholder="carlos@fazenda.com.br"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-pass">Senha (mínimo 8 caracteres)</Label>
                    <Input
                      id="reg-pass"
                      type="password"
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-pass-confirm">Confirmar Senha</Label>
                    <Input
                      id="reg-pass-confirm"
                      type="password"
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={regPasswordConfirm}
                      onChange={(e) => setRegPasswordConfirm(e.target.value)}
                      required
                    />
                  </div>
                </CardContent>

                <CardFooter className="flex flex-col gap-3 pt-2">
                  <Button
                    type="submit"
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Criando conta…
                      </>
                    ) : (
                      'Criar Conta de Produtor'
                    )}
                  </Button>
                </CardFooter>
              </form>
            </TabsContent>
          </Tabs>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Gestão Rural — Plataforma MJ Digital &bull; Versão 0.0.1
        </p>
      </div>
    </div>
  )
}
