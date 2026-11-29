import React, { useState, useEffect, useRef } from 'react'
import { Outlet, useLocation, Link } from 'react-router-dom'
import { BrandLogo } from './BrandLogo'
import { CompanySelector } from './CompanySelector'
import { SidebarNav } from './SidebarNav'
import { MobileBottomNav } from './MobileBottomNav'
import { ThemeToggle } from './ThemeToggle'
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { LogOut, User as UserIcon, Shield, Menu } from 'lucide-react'
import { ROLE_LABELS } from '@/lib/permissions'
import { UserRole } from '@/types/database'

export default function Layout() {
  const { user, currentMembership, logout } = useAuth()
  const { pathname } = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  const roleLabel = currentMembership?.role
    ? ROLE_LABELS[currentMembership.role as UserRole]
    : 'Usuário'

  return (
    <div className="min-h-dvh flex bg-background text-foreground antialiased">
      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo principal
      </a>

      {/* Desktop Sidebar (Persistent) */}
      <aside className="hidden md:flex md:w-64 lg:w-72 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0 select-none">
        {/* Brand header */}
        <div className="p-4 border-b border-sidebar-border flex items-center justify-between">
          <Link to="/" aria-label="Ir para a página inicial">
            <BrandLogo size="md" lightText={true} />
          </Link>
          <ThemeToggle />
        </div>

        {/* Company switcher */}
        <div className="p-3 border-b border-sidebar-border">
          <CompanySelector />
        </div>

        {/* Navigation */}
        <SidebarNav />

        {/* User profile footer */}
        <div className="p-3 border-t border-sidebar-border bg-sidebar/50">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="w-full justify-start gap-2.5 px-2 py-1.5 h-auto hover:bg-sidebar-accent text-sidebar-foreground"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cultivation text-white text-xs font-bold">
                  {user?.name?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="text-left min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-sand">
                    {user?.name || user?.email}
                  </p>
                  <p className="truncate text-[10px] text-sand/60">{roleLabel}</p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="text-xs">
                <div className="font-semibold">{user?.name || 'Meu Perfil'}</div>
                <div className="text-[11px] text-muted-foreground truncate">{user?.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/configuracoes" className="cursor-pointer">
                  <UserIcon className="h-4 w-4 mr-2" />
                  Perfil & Configurações
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={logout} className="text-destructive cursor-pointer">
                <LogOut className="h-4 w-4 mr-2" />
                Sair da Plataforma
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Mobile Drawer (Sheet) */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent
          side="left"
          className="p-0 w-80 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border"
        >
          <SheetHeader className="p-4 border-b border-sidebar-border text-left flex flex-row items-center justify-between">
            <SheetTitle className="sr-only">Menu de Navegação</SheetTitle>
            <BrandLogo size="md" lightText={true} />
            <ThemeToggle />
          </SheetHeader>
          <div className="p-3 border-b border-sidebar-border">
            <CompanySelector />
          </div>
          <SidebarNav onItemClick={() => setMobileMenuOpen(false)} />
          <div className="p-3 border-t border-sidebar-border bg-sidebar/50 flex items-center justify-between">
            <div className="text-xs text-sand/80 truncate">{user?.name || user?.email}</div>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-xs text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4 mr-1" />
              Sair
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-sidebar text-sidebar-foreground border-b border-sidebar-border sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu lateral"
              className="text-sand"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <BrandLogo size="sm" lightText={true} />
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>

        {/* Main View */}
        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 md:pb-8 focus:outline-none"
        >
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <MobileBottomNav onOpenMenu={() => setMobileMenuOpen(true)} />
      </div>
    </div>
  )
}
