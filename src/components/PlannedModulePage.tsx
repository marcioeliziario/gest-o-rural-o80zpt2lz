import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { CalendarClock, ArrowLeft, Construction } from 'lucide-react'

interface PlannedModuleProps {
  title: string
  subtitle: string
  versionTarget?: string
  plannedFeatures: string[]
  contextNote: string
}

export const PlannedModulePage: React.FC<PlannedModuleProps> = ({
  title,
  subtitle,
  versionTarget = 'Versão 0.0.2 / Versões Futuras',
  plannedFeatures,
  contextNote,
}) => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" asChild>
          <Link to="/">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Voltar ao Painel
          </Link>
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <Badge
              variant="outline"
              className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
            >
              <Construction className="h-3 w-3 mr-1" />
              Módulo Planejado
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
      </div>

      <Card className="border-amber-500/20 bg-amber-500/5 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
            <CalendarClock className="h-5 w-5" />
            <CardTitle className="text-base font-semibold">
              Estado de Desenvolvimento: Planejado
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-muted-foreground">
            Alinhado com a governança da versão 0.0.1: este módulo possui navegação e arquitetura
            reservada, sem exibir dados fictícios ou simulações inacabadas.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed text-foreground/90">{contextNote}</p>

          <div className="pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Funcionalidades Especificadas para este Módulo ({versionTarget})
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {plannedFeatures.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs p-2.5 rounded-lg bg-card border border-border"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cultivation/20 text-cultivation font-bold text-[10px]">
                    {idx + 1}
                  </span>
                  <span className="text-muted-foreground">{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
