import React, { createContext, useContext, useEffect, useState, useMemo } from 'react'
import pb from '@/lib/pocketbase/client'
import { Company, CompanyMember, User, UserRole } from '@/types/database'
import { listUserCompanies } from '@/services/dataService'
import { getRolePermissions, PermissionMatrix } from '@/lib/permissions'

interface AuthContextType {
  user: User | null
  loading: boolean
  currentCompany: Company | null
  currentMembership: CompanyMember | null
  userCompanies: Company[]
  permissions: PermissionMatrix
  setCurrentCompanyId: (companyId: string) => void
  refreshCompanies: () => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const ACTIVE_COMPANY_KEY = 'gestao_rural_active_company_id'

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>((pb.authStore.record as unknown as User) || null)
  const [loading, setLoading] = useState(true)
  const [userCompanies, setUserCompanies] = useState<Company[]>([])
  const [memberships, setMemberships] = useState<CompanyMember[]>([])
  const [currentCompanyId, setCurrentCompanyIdState] = useState<string | null>(() => {
    return localStorage.getItem(ACTIVE_COMPANY_KEY)
  })

  // Listen to PocketBase auth changes
  useEffect(() => {
    const unsub = pb.authStore.onChange(() => {
      const record = pb.authStore.record as unknown as User | null
      setUser(record)
      if (!pb.authStore.isValid) {
        setUserCompanies([])
        setMemberships([])
        setCurrentCompanyIdState(null)
        localStorage.removeItem(ACTIVE_COMPANY_KEY)
      }
    })
    return () => {
      unsub()
    }
  }, [])

  const fetchCompanies = async () => {
    if (!pb.authStore.isValid) {
      setUserCompanies([])
      setMemberships([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const res = await listUserCompanies()
      setUserCompanies(res.companies)
      setMemberships(res.memberships)

      // Ensure active company
      if (res.companies.length > 0) {
        const savedId = localStorage.getItem(ACTIVE_COMPANY_KEY)
        const match = res.companies.find((c) => c.id === savedId)
        if (match) {
          setCurrentCompanyIdState(match.id)
        } else {
          setCurrentCompanyIdState(res.companies[0].id)
          localStorage.setItem(ACTIVE_COMPANY_KEY, res.companies[0].id)
        }
      } else {
        setCurrentCompanyIdState(null)
        localStorage.removeItem(ACTIVE_COMPANY_KEY)
      }
    } catch (err) {
      console.error('Erro ao buscar empresas:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCompanies()
  }, [user?.id])

  const setCurrentCompanyId = (id: string) => {
    setCurrentCompanyIdState(id)
    localStorage.setItem(ACTIVE_COMPANY_KEY, id)
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
    setUserCompanies([])
    setMemberships([])
    setCurrentCompanyIdState(null)
    localStorage.removeItem(ACTIVE_COMPANY_KEY)
  }

  const currentCompany = useMemo(() => {
    return userCompanies.find((c) => c.id === currentCompanyId) || null
  }, [userCompanies, currentCompanyId])

  const currentMembership = useMemo(() => {
    if (!currentCompany) return null
    return memberships.find((m) => m.company_id === currentCompany.id) || null
  }, [memberships, currentCompany])

  const permissions = useMemo(() => {
    return getRolePermissions(currentMembership?.role as UserRole)
  }, [currentMembership?.role])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        currentCompany,
        currentMembership,
        userCompanies,
        permissions,
        setCurrentCompanyId,
        refreshCompanies: fetchCompanies,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider')
  return ctx
}
