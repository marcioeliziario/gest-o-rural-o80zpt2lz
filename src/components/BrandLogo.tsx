import React from 'react'

interface LogoProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  lightText?: boolean
}

export const BrandLogo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  lightText = false,
}) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  }

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* SVG Emblem */}
      <div
        className={`${iconSizes[size]} shrink-0 rounded-xl bg-forest p-1 shadow-sm flex items-center justify-center border border-cultivation/40`}
      >
        <svg
          viewBox="0 0 64 64"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Earth furrows */}
          <path
            d="M 12 50 C 24 43, 40 43, 52 50"
            stroke="#987454"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M 16 55 C 26 49, 38 49, 48 55"
            stroke="#987454"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.6"
          />
          {/* Central Stem */}
          <path d="M 32 46 L 32 18" stroke="#F5F3EB" strokeWidth="3.5" strokeLinecap="round" />
          {/* Leaves */}
          <path d="M 32 34 C 21 32, 16 23, 19 15 C 27 15, 31 24, 32 34 Z" fill="#7D9B59" />
          <path d="M 32 25 C 43 23, 48 14, 45 6 C 37 6, 33 16, 32 25 Z" fill="#A5C678" />
          {/* Node */}
          <circle cx="32" cy="18" r="2.5" fill="#F5F3EB" />
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-semibold tracking-tight ${
                lightText ? 'text-sand' : 'text-foreground'
              } ${size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base'}`}
            >
              Gestão Rural
            </span>
            <span className="rounded bg-cultivation/20 px-1 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cultivation">
              MJ Digital
            </span>
          </div>
          <span
            className={`text-[11px] font-medium tracking-normal mt-0.5 ${
              lightText ? 'text-sand/70' : 'text-muted-foreground'
            }`}
          >
            Do plantio à comercialização
          </span>
        </div>
      )}
    </div>
  )
}
