import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import pb from '@/lib/pocketbase/client'

export const ProtectedRoute: React.FC = () => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-sand/30">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-forest border-t-transparent" />
          <p className="text-xs text-muted-foreground font-medium">Carregando Gestão Rural…</p>
        </div>
      </div>
    )
  }

  if (!user || !pb.authStore.isValid) {
    return <Navigate to="/auth" replace />
  }

  return <Outlet />
}
