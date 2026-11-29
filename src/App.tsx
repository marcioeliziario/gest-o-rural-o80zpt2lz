import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider } from '@/context/AuthContext'
import Layout from '@/components/Layout'
import { ProtectedRoute } from '@/components/ProtectedRoute'

// Pages
import AuthPage from '@/pages/AuthPage'
import Dashboard from '@/pages/Dashboard'
import PropertiesPage from '@/pages/PropertiesPage'
import CropsPage from '@/pages/CropsPage'
import ProjectsPage from '@/pages/ProjectsPage'
import WorkersPage from '@/pages/WorkersPage'
import DailyRecordsPage from '@/pages/DailyRecordsPage'
import CollectiveDailyRecordsPage from '@/pages/CollectiveDailyRecordsPage'
import FinancePage from '@/pages/FinancePage'
import NewTransactionPage from '@/pages/NewTransactionPage'
import CategoriesPage from '@/pages/CategoriesPage'
import SettingsPage from '@/pages/SettingsPage'
import NotFound from '@/pages/NotFound'

import FieldDiaryPage from '@/pages/FieldDiaryPage'
import PlatformAdminPage from '@/pages/PlatformAdminPage'

// Planned module pages
import {
  FieldParcelsPage,
  NurseryPage,
  OperationsPage,
  ProductionPage,
  CommercializationPage,
  CalendarPage,
  ReportsPage,
  GestaoRuralAiPage,
} from '@/pages/PlannedPages'

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public route */}
            <Route path="/auth" element={<AuthPage />} />

            {/* Área do administrador da plataforma (perfil comercial separado) */}
            <Route path="/admin" element={<PlatformAdminPage />} />

            {/* Protected routes within Layout */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/propriedades" element={<PropertiesPage />} />
                <Route path="/agricultura" element={<CropsPage />} />
                <Route path="/agricultura/talhoes" element={<FieldParcelsPage />} />
                <Route path="/agricultura/mudas" element={<NurseryPage />} />
                <Route path="/projetos" element={<ProjectsPage />} />
                <Route path="/pessoas" element={<Navigate to="/pessoas/trabalhadores" replace />} />
                <Route path="/pessoas/trabalhadores" element={<WorkersPage />} />
                <Route path="/pessoas/diarias" element={<DailyRecordsPage />} />
                <Route path="/pessoas/diarias-coletivas" element={<CollectiveDailyRecordsPage />} />
                <Route path="/financeiro" element={<FinancePage />} />
                <Route path="/financeiro/novo" element={<NewTransactionPage />} />
                <Route path="/financeiro/categorias" element={<CategoriesPage />} />
                <Route path="/configuracoes" element={<SettingsPage />} />

                {/* Módulos entregues */}
                <Route path="/diario-campo" element={<FieldDiaryPage />} />
                {/* Planned modules */}
                <Route path="/gestao-operacional" element={<OperationsPage />} />
                <Route path="/producao" element={<ProductionPage />} />
                <Route path="/comercializacao" element={<CommercializationPage />} />
                <Route path="/calendario" element={<CalendarPage />} />
                <Route path="/relatorios" element={<ReportsPage />} />
                <Route path="/gestao-rural-ia" element={<GestaoRuralAiPage />} />
              </Route>
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </ThemeProvider>
  )
}
