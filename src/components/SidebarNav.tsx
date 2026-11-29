import React, { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardList,
  FolderGit2,
  MapPin,
  Sprout,
  Users2,
  DollarSign,
  Briefcase,
  Boxes,
  ShoppingCart,
  CalendarDays,
  FileSpreadsheet,
  Bot,
  Settings,
  ChevronDown,
  Sparkles,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface NavItem {
  title: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  status?: 'active' | 'planned'
  badge?: string
  children?: {
    title: string
    path: string
    status?: 'active' | 'planned'
  }[]
}

const NAV_ITEMS: NavItem[] = [
  {
    title: 'Painel Geral',
    path: '/',
    icon: LayoutDashboard,
    status: 'active',
  },
  {
    title: 'Diário de Campo',
    path: '/diario-campo',
    icon: ClipboardList,
    status: 'active',
    children: [{ title: 'Entradas & Fotos', path: '/diario-campo', status: 'active' }],
  },
  {
    title: 'Implantação & Obras',
    path: '/projetos',
    icon: FolderGit2,
    status: 'active',
  },
  {
    title: 'Propriedades',
    path: '/propriedades',
    icon: MapPin,
    status: 'active',
  },
  {
    title: 'Agricultura & Culturas',
    path: '/agricultura',
    icon: Sprout,
    status: 'active',
    children: [
      { title: 'Culturas cadastradas', path: '/agricultura', status: 'active' },
      { title: 'Talhões & Plantios', path: '/agricultura/talhoes', status: 'planned' },
      { title: 'Viveiros & Mudas', path: '/agricultura/mudas', status: 'planned' },
    ],
  },
  {
    title: 'Gestão de Pessoas',
    path: '/pessoas',
    icon: Users2,
    status: 'active',
    children: [
      { title: 'Trabalhadores', path: '/pessoas/trabalhadores', status: 'active' },
      { title: 'Registro de Diárias', path: '/pessoas/diarias', status: 'active' },
      { title: 'Lançamento Coletivo', path: '/pessoas/diarias-coletivas', status: 'active' },
    ],
  },
  {
    title: 'Financeiro',
    path: '/financeiro',
    icon: DollarSign,
    status: 'active',
    children: [
      { title: 'Visão Geral & Lançamentos', path: '/financeiro', status: 'active' },
      { title: 'Novo Lançamento', path: '/financeiro/novo', status: 'active' },
      { title: 'Categorias de Despesa', path: '/financeiro/categorias', status: 'active' },
    ],
  },
  {
    title: 'Gestão Operacional',
    path: '/gestao-operacional',
    icon: Briefcase,
    status: 'planned',
    badge: 'Em breve',
  },
  {
    title: 'Produção & Safras',
    path: '/producao',
    icon: Boxes,
    status: 'planned',
    badge: 'Em breve',
  },
  {
    title: 'Comercialização',
    path: '/comercializacao',
    icon: ShoppingCart,
    status: 'planned',
    badge: 'Em breve',
  },
  {
    title: 'Calendário Agrícola',
    path: '/calendario',
    icon: CalendarDays,
    status: 'planned',
    badge: 'Em breve',
  },
  {
    title: 'Relatórios',
    path: '/relatorios',
    icon: FileSpreadsheet,
    status: 'planned',
    badge: 'Em breve',
  },
  {
    title: 'Gestão Rural IA',
    path: '/gestao-rural-ia',
    icon: Bot,
    status: 'planned',
    badge: 'IA',
  },
  {
    title: 'Configurações',
    path: '/configuracoes',
    icon: Settings,
    status: 'active',
  },
]

export const SidebarNav: React.FC<{ onItemClick?: () => void }> = ({ onItemClick }) => {
  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    'Gestão de Pessoas': true,
    Financeiro: true,
  })

  const toggleSubmenu = (title: string) => {
    setOpenSubmenus((prev) => ({ ...prev, [title]: !prev[title] }))
  }

  return (
    <nav className="flex-1 space-y-1 px-2 py-3 overflow-y-auto" aria-label="Navegação Principal">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        const hasChildren = item.children && item.children.length > 0
        const isOpen = openSubmenus[item.title]

        if (hasChildren) {
          return (
            <div key={item.title} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleSubmenu(item.title)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg text-sand/85 hover:bg-sidebar-accent hover:text-sand transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-cultivation" />
                  <span>{item.title}</span>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-sand/60 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="pl-6 space-y-0.5 border-l border-sidebar-border/50 ml-4">
                  {item.children?.map((sub) => (
                    <NavLink
                      key={sub.path}
                      to={sub.path}
                      onClick={onItemClick}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md transition-colors ${
                          isActive
                            ? 'bg-cultivation text-white font-medium'
                            : 'text-sand/75 hover:text-sand hover:bg-sidebar-accent/60'
                        }`
                      }
                    >
                      <span className="truncate">{sub.title}</span>
                      {sub.status === 'planned' && (
                        <span className="text-[10px] text-amber-300 font-mono">Planejado</span>
                      )}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          )
        }

        return (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onItemClick}
            end={item.path === '/'}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-cultivation text-white font-semibold shadow-sm'
                  : 'text-sand/80 hover:bg-sidebar-accent hover:text-sand'
              }`
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Icon className="h-4 w-4 shrink-0 text-cultivation" />
              <span className="truncate">{item.title}</span>
            </div>
            {item.badge && (
              <Badge
                variant="outline"
                className={`text-[9px] px-1.5 py-0 border-cultivation/40 ${
                  item.badge === 'IA'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-sidebar-accent text-sand/70'
                }`}
              >
                {item.badge === 'IA' && <Sparkles className="h-2.5 w-2.5 mr-0.5" />}
                {item.badge}
              </Badge>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
