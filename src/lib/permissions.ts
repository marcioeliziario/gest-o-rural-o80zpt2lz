import { UserRole } from '@/types/database'

export interface PermissionMatrix {
  canManageCompany: boolean
  canManageMembers: boolean
  canCreateEntity: boolean
  canUpdateEntity: boolean
  canDeleteEntity: boolean
  canViewReports: boolean
  isReadOnly: boolean
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  manager: 'Gerente',
  operator: 'Operador',
  consultant: 'Consultor',
}

export function getRolePermissions(role?: UserRole): PermissionMatrix {
  switch (role) {
    case 'owner':
      return {
        canManageCompany: true,
        canManageMembers: true,
        canCreateEntity: true,
        canUpdateEntity: true,
        canDeleteEntity: true,
        canViewReports: true,
        isReadOnly: false,
      }
    case 'admin':
      return {
        canManageCompany: true,
        canManageMembers: true,
        canCreateEntity: true,
        canUpdateEntity: true,
        canDeleteEntity: true,
        canViewReports: true,
        isReadOnly: false,
      }
    case 'manager':
      return {
        canManageCompany: false,
        canManageMembers: false,
        canCreateEntity: true,
        canUpdateEntity: true,
        canDeleteEntity: false,
        canViewReports: true,
        isReadOnly: false,
      }
    case 'operator':
      return {
        canManageCompany: false,
        canManageMembers: false,
        canCreateEntity: true,
        canUpdateEntity: true,
        canDeleteEntity: false,
        canViewReports: false,
        isReadOnly: false,
      }
    case 'consultant':
    default:
      return {
        canManageCompany: false,
        canManageMembers: false,
        canCreateEntity: false,
        canUpdateEntity: false,
        canDeleteEntity: false,
        canViewReports: true,
        isReadOnly: true,
      }
  }
}
