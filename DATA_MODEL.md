# Modelo de Dados — Gestão Rural (MJ Digital)

## 1. Visão Geral das Coleções PocketBase

Todas as coleções da plataforma possuem regras de isolamento no backend (Row-Level Security) atreladas à associação do usuário à respectiva empresa através da coleção `company_members`.

---

## 2. Coleções e Atributos

### `companies` (Empresas Rurais)

- `id` (string, PK)
- `name` (text, obrigatório) — Razão social / nome da empresa
- `trade_name` (text) — Nome fantasia
- `document` (text) — CNPJ ou CPF do produtor
- `email` (email) — Contato institucional
- `phone` (text) — Telefone
- `default_daily_rate_cents` (number, int) — Valor padrão configurável da diária (ex: 7000 = R$ 70,00)
- `created_by` (relation -> `users`) — Usuário criador
- `created`, `updated` (autodate)

### `company_members` (Associações Usuário-Empresa e Permissões)

- `id` (string, PK)
- `company_id` (relation -> `companies`, cascadeDelete)
- `user_id` (relation -> `users`, cascadeDelete)
- `role` (select: `owner`, `admin`, `manager`, `operator`, `consultant`)
- Índice único: `(company_id, user_id)`

### `properties` (Propriedades Rurais)

- `id` (string, PK)
- `company_id` (relation -> `companies`, cascadeDelete)
- `name` (text, obrigatório) — Nome do sítio/fazenda
- `location` (text) — Município, rota ou coordenadas
- `coordinates` (text) — Ponto geográfico GPS
- `total_area_ha` (number, float) — Área total em hectares
- `productive_area_ha` (number, float) — Área agricultável
- `preservation_area_ha` (number, float) — Área de preservação permanente / reserva legal
- `notes` (text) — Benfeitorias e histórico
- `is_active` (bool) — Flag para inativação segura
- `created_by` (relation -> `users`)

### `crops` (Culturas Agrícolas e Florestais)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `name` (text, obrigatório) — Ex: Cumaru, Açaí, Castanha-do-pará, Café, Cacau
- `scientific_name` (text)
- `cycle_type` (select: `perennial`, `annual`, `semi_perennial`, `intercropped`)
- `variety` (text) — Linhagem, clone ou fornecedor
- `notes` (text)
- `created_by` (relation -> `users`)

### `projects` (Projetos de Implantação e Obras)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `property_id` (relation -> `properties`)
- `crop_id` (relation -> `crops`, opcional)
- `name` (text, obrigatório) — Ex: Caixa d'água, Viveiro de mudas, Irrigação
- `project_type` (select: `construction`, `infrastructure`, `land_preparation`, `planting`, `irrigation`, `nursery`, `other`)
- `status` (select: `planned`, `in_progress`, `completed`, `paused`)
- `budget_cents` (number, int) — Orçamento previsto em centavos
- `responsible` (text) — Responsável técnico/mestre
- `start_date` (text, YYYY-MM-DD)
- `end_date` (text, YYYY-MM-DD)
- `notes` (text)
- `created_by` (relation -> `users`)

### `expense_categories` (Categorias Contábeis)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `name` (text) — Mão de obra, Combustíveis, Construção, Mudas, etc.
- `type` (select: `expense`, `investment`, `both`)
- `is_default` (bool)

### `workers` (Trabalhadores)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `name` (text, obrigatório)
- `worker_type` (select: `occasional`, `permanent`)
- `phone` (text)
- `document` (text, CPF)
- `custom_daily_rate_cents` (number, int) — Opcional; se nulo herda o padrão da empresa
- `is_active` (bool)
- `notes` (text)
- `created_by` (relation -> `users`)

### `daily_work_records` (Registro de Diárias de Campo)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `worker_id` (relation -> `workers`)
- `property_id` (relation -> `properties`)
- `project_id` (relation -> `projects`, opcional)
- `date` (text, YYYY-MM-DD)
- `days_worked` (number, float) — Ex: 0.5 (meia diária), 1, 1.5, 2
- `daily_rate_cents` (number, int) — Valor unitário pactuado
- `total_amount_cents` (number, int) — `days_worked * daily_rate_cents`
- `activity_description` (text)
- `batch_id` (text, opcional) — Agrupa registros do mesmo lote coletivo
- `created_by` (relation -> `users`)

### `financial_transactions` (Lançamentos Financeiros — Única Origem)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `property_id` (relation -> `properties`)
- `project_id` (relation -> `projects`, opcional)
- `category_id` (relation -> `expense_categories`, opcional)
- `worker_id` (relation -> `workers`, opcional)
- `daily_record_id` (relation -> `daily_work_records`, opcional) — Garante origem única e previne duplicidade
- `financial_link_id` (text, opcional) — Agrupa TODOS os lançamentos gerados por uma mesma entrada do Diário de Campo (`diary_<entry_id>`); diárias (origin `daily_record`) e demais custos (origin `field_diary`) compartilham o mesmo link
- `date` (text, YYYY-MM-DD)
- `transaction_type` (select: `operational_expense`, `investment`, `revenue`)
- `origin` (select: `manual`, `daily_record`, `field_diary`)
- `payment_status` (select: `pending`, `paid`)
- `amount_cents` (number, int) — Valor estrito em centavos inteiros
- `supplier_or_person` (text)
- `description` (text)
- `payment_date` (text)
- `payment_method` (select: `cash`, `pix`, `transfer`, `bank_slip`, `card`, `other`)
- `is_active` (bool) — Inativação segura
- `created_by` (relation -> `users`)

### `field_diary_entries` (Diário de Campo com Fotos)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `property_id` (relation -> `properties`)
- `project_id` (relation -> `projects`, opcional)
- `crop_id` (relation -> `crops`, opcional)
- `batch_code` (text, opcional) — Talhão como código/descrição livre (até a coleção `field_parcels` existir)
- `date` (text, YYYY-MM-DD) — Datas retroativas permitidas
- `activities` (text) — Descrição das atividades executadas
- `observations` (text, opcional)
- `weather` (text, opcional)
- `photos` (file, múltiplo, protected: true) — Acesso via file token (`PBGenerateFileToken`)
- `attachments` (file, múltiplo, protected: true)
- `financial_link_id` (text, opcional) — Grupo financeiro da entrada (`diary_<entry_id>`); diárias usam origin `daily_record`, demais custos usam origin `field_diary`, todos com o mesmo link — origem única, sem fonte financeira paralela
- `created_by` (relation -> `users`)
- _Regras:_ Isolamento por empresa via `@collection.company_members` (RLS das migrations 0003/0004)

### `audit_logs` (Trilha de Auditoria)

- `id` (string, PK)
- `company_id` (relation -> `companies`)
- `action` (text) — Ação realizada
- `entity_name` (text) — Nome da coleção afetada
- `entity_id` (text)
- `details` (text)
- `created_by` (relation -> `users`)
- _Regras:_ Criação permitida; atualização e deleção bloqueadas (`null`).
