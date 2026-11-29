import { useEffect, useState, useCallback } from 'react'
import { pb } from '@/lib/pocketbase/client'
import { formatDateBR, formatCentsToBRL } from '@/lib/money'
import type { FieldDiaryEntry } from '@/types/database'

/**
 * Galeria de fotos de uma entrada do diário — arquivos PRIVADOS.
 * Cada URL precisa de um file token (PBGenerateFileToken), renovado a cada 4 min.
 */

interface Props {
  entry: FieldDiaryEntry
}

export function FieldDiaryPhotoGallery({ entry }: Props) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [zoomed, setZoomed] = useState<string | null>(null)

  const loadUrls = useCallback(async () => {
    const next: Record<string, string> = {}
    for (const filename of entry.photos) {
      try {
        const token = await pb.files.getToken()
        next[filename] = pb.files.getURL(entry, filename, {
          token,
          thumb: '600x600',
        })
      } catch {
        /* ignora — usuário sem permissão verá placeholder vazio */
      }
    }
    setUrls(next)
  }, [entry])

  useEffect(() => {
    loadUrls()
    // Renova o token periodicamente enquanto o componente estiver visível.
    const interval = setInterval(loadUrls, 4 * 60 * 1000)
    return () => clearInterval(interval)
  }, [loadUrls])

  if (entry.photos.length === 0) return null

  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-2">
        {entry.photos.length} foto{entry.photos.length > 1 ? 's' : ''}
      </p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {entry.photos.map((filename, idx) => (
          <button
            key={filename}
            type="button"
            aria-label={`Ampliar foto ${idx + 1} de ${formatDateBR(entry.date)}`}
            className="aspect-square rounded-md overflow-hidden border border-border bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            onClick={() => setZoomed(urls[filename] ?? null)}
          >
            {urls[filename] ? (
              <img
                src={urls[filename]}
                alt={`Foto do diário de ${formatDateBR(entry.date)}`}
                width={600}
                height={600}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full animate-pulse bg-muted" />
            )}
          </button>
        ))}
      </div>

      {/* Visualização ampliada */}
      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 motion-safe:animate-in motion-safe:fade-in-0"
          onClick={() => setZoomed(null)}
          onKeyDown={(e) => e.key === 'Escape' && setZoomed(null)}
          tabIndex={-1}
        >
          <img
            src={zoomed}
            alt={`Foto ampliada do diário de ${formatDateBR(entry.date)}`}
            className="max-h-[90dvh] max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            aria-label="Fechar foto ampliada"
            className="absolute top-4 right-4 rounded-full bg-white/90 px-3 py-1.5 text-sm font-medium text-black"
            onClick={() => setZoomed(null)}
          >
            Fechar
          </button>
        </div>
      )}
    </div>
  )
}

export function FieldDiaryCosts({ entry, costs }: Props & { costs: Record<string, number> }) {
  const linkId = entry.financial_link_id
  if (!linkId) return null
  const total = costs[linkId] ?? 0
  if (total <= 0) return null

  return (
    <p className="text-xs text-muted-foreground">
      Custos lançados no Financeiro:{' '}
      <span className="font-semibold text-foreground">{formatCentsToBRL(total)}</span>
    </p>
  )
}
