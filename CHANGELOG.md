# Changelog — Gestão Rural (MJ Digital)

Todas as alterações notáveis deste projeto serão documentadas neste arquivo.

O formato é baseado no [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [0.0.6] - 2026-11-29

### Corrigido

- **Build:** Corrigido o import do cliente PocketBase no `FieldDiaryPhotoGallery` (o módulo exporta `pb` como default), que quebrava o build da versão 0.0.5.
- **Vínculo financeiro dos custos do diário:** gastos registrados a partir de uma entrada (combustível, alimentação, transporte, materiais, equipamentos, serviços e outros) agora recebem o `financial_link_id` da entrada, aparecendo agrupados no Financeiro sem duplicidade.
- **Tipos de custo:** adicionados os tipos `equipment` (Equipamentos) e `services` (Serviços) ao formulário de custos do diário.

### Alterado

- **Diário de Campo (0.0.6):** entrada criada já com seu grupo financeiro (`diary_<id>`) na criação; visualização de custos por entrada extraída para `src/lib/fieldDiaryFinance.ts`.
- **Financeiro & Painel:** lançamentos com `origin = 'field_diary'` exibem o selo "Origem: Diário de Campo" (além de "Origem: Diária" e "Manual").
- **Navegação:** menu lateral agora abre o submenu "Entradas & Fotos" do Diário de Campo (módulo entregue), mantendo a navegação inferior mobile apontando para a página real.

## [0.0.1] - 2025-05-18

### Adicionado

- **Fundação & UI:** Criação da estrutura base React + TypeScript + Tailwind com suporte aos modos Claro e Escuro (`next-themes`).
- **Identidade Visual:** Paleta oficial (#245C38, #7D9B59, #987454, #F5F3EB), logotipo vetorial SVG estilizado (sulcos de terra, haste e folhas em broto) e favicon temático.
- **PWA:** Web App Manifest (`manifest.json`), ícones para instalação e Service Worker básico para cache de ativos estáticos.
- **Autenticação & Multi-tenancy:**
  - Login, registro de novos usuários e proteção de rotas com `ProtectedRoute`.
  - Sistema de empresas e tabela de memberships (`company_members`).
  - Matriz de perfis de acesso: Proprietário, Administrador, Gerente, Operador e Consultor.
  - Seletor dinâmico de empresa ativa no cabeçalho/barra lateral.
- **Banco de Dados & RLS (PocketBase):**
  - Migrações `0001_create_companies_and_members.js` e `0002_create_core_entities.js`.
  - Regras de Row-Level Security no PocketBase garantindo isolamento estrito entre empresas.
  - Coleção `audit_logs` com gravação inviolável para operações críticas.
- **Propriedades Rurais:**
  - Cadastro de fazendas, sítios e glebas com áreas totais, produtivas e de preservação.
- **Culturas Agrícolas:**
  - Cadastro de culturas com suporte a perenes, anuais e consórcios agroflorestais.
  - Sugestões agroflorestais rápidas: Cumaru, Castanha-do-pará, Açaí, Café e Cacau.
- **Projetos de Implantação & Obras:**
  - Cadastro de obras com orçamento previsto e acompanhamento em tempo real do custo realizado.
  - Suporte a lançamentos retroativos em projetos concluídos.
- **Gestão de Pessoas & Diárias:**
  - Cadastro de trabalhadores fixos e eventuais (diaristas).
  - Parâmetro configurável por empresa para valor padrão de diária (default R$ 70,00).
  - Lançamento individual e lançamento coletivo em lote para frentes de serviço.
- **Integração Financeira com Origem Única:**
  - Geração automática e atômica de transações financeiras vinculadas às diárias (`origin = 'daily_record'`).
  - Impossibilidade de lançamentos manuais duplicados.
  - Valores em centavos inteiros (`amount_cents`) eliminando erros de arredondamento.
- **Painel Gerencial:**
  - Métricas e KPIs exclusivamente baseados em dados reais cadastrados (sem dados demonstrativos fictícios).
  - Estado explicativo específico para fase de pré-produção com R$ 0,00 em receitas.
- **Módulos Planejados:**
  - Telas e rotas informativas demarcadas explicitamente como "Em breve / Planejado" para Diário de Campo, Talhões, Viveiro, Operacional, Produção, Comercialização, Calendário, Relatórios e Gestão Rural IA.
- **Documentação Abrangente:** README, ARCHITECTURE, DATA_MODEL, SECURITY, TESTING, DEPLOYMENT, ROADMAP e CHANGELOG.
