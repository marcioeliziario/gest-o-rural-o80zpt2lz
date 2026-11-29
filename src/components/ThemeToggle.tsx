import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'

export function ThemeToggle() {
  const { resolvedTheme, systemTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const next = isDark ? 'light' : 'dark'

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
      className="text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent"
      onClick={() => setTheme(next === systemTheme ? 'system' : next)}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  )
}
