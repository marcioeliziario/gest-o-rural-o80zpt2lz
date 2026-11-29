import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, ClipboardList, DollarSign, PlusCircle, Menu } from 'lucide-react'

interface MobileBottomNavProps {
  onOpenMenu: () => void
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMenu }) => {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border px-2 py-1.5 flex items-center justify-around shadow-lg"
      aria-label="Navegação Rápida Mobile"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-medium transition-colors ${
            isActive ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
          }`
        }
      >
        <LayoutDashboard className="h-5 w-5 mb-0.5" />
        <span>Painel</span>
      </NavLink>

      <NavLink
        to="/diario-campo"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-medium transition-colors ${
            isActive ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
          }`
        }
      >
        <ClipboardList className="h-5 w-5 mb-0.5" />
        <span>Diário</span>
      </NavLink>

      {/* Quick launch / central action button */}
      <NavLink
        to="/financeiro/novo"
        className="flex flex-col items-center justify-center -mt-4 bg-primary text-primary-foreground p-2 rounded-full shadow-md hover:bg-primary/90 transition-transform active:scale-95"
        aria-label="Lançar Despesa Rápida"
      >
        <PlusCircle className="h-6 w-6" />
      </NavLink>

      <NavLink
        to="/financeiro"
        className={({ isActive }) =>
          `flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-medium transition-colors ${
            isActive ? 'text-primary font-bold' : 'text-muted-foreground hover:text-foreground'
          }`
        }
      >
        <DollarSign className="h-5 w-5 mb-0.5" />
        <span>Financeiro</span>
      </NavLink>

      <button
        type="button"
        onClick={onOpenMenu}
        className="flex flex-col items-center justify-center py-1 px-2 rounded-lg text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Abrir Menu Completo"
      >
        <Menu className="h-5 w-5 mb-0.5" />
        <span>Menu</span>
      </button>
    </nav>
  )
}
