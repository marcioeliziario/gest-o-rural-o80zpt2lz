migrate(
  (app) => {
    const companies = app.findCollectionByNameOrId('companies')

    // 1. properties
    const properties = new Collection({
      name: 'properties',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'location', type: 'text' }, // Municipality / State / Access route
        { name: 'coordinates', type: 'text' }, // Lat, Long or text description
        { name: 'total_area_ha', type: 'number', min: 0 },
        { name: 'productive_area_ha', type: 'number', min: 0 },
        { name: 'preservation_area_ha', type: 'number', min: 0 },
        { name: 'notes', type: 'text' },
        { name: 'is_active', type: 'bool' },
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_properties_company ON properties (company_id)',
        'CREATE INDEX idx_properties_created_by ON properties (created_by)',
      ],
    })
    app.save(properties)

    // 2. crops (culturas)
    const crops = new Collection({
      name: 'crops',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true }, // e.g. Cumaru, Castanha-do-pará, Açaí, Café, Cacau
        { name: 'scientific_name', type: 'text' },
        {
          name: 'cycle_type',
          type: 'select',
          values: ['perennial', 'annual', 'semi_perennial', 'intercropped'],
          maxSelect: 1,
        },
        { name: 'variety', type: 'text' },
        { name: 'notes', type: 'text' },
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_crops_company ON crops (company_id)'],
    })
    app.save(crops)

    // 3. projects (projetos de implantação)
    const projects = new Collection({
      name: 'projects',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'property_id',
          type: 'relation',
          required: true,
          collectionId: properties.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'crop_id',
          type: 'relation',
          collectionId: crops.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        {
          name: 'project_type',
          type: 'select',
          required: true,
          values: [
            'construction',
            'infrastructure',
            'land_preparation',
            'planting',
            'irrigation',
            'nursery',
            'other',
          ],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['planned', 'in_progress', 'completed', 'paused'],
          maxSelect: 1,
        },
        { name: 'budget_cents', type: 'number', min: 0, onlyInt: true }, // Orçamento previsto em centavos
        { name: 'responsible', type: 'text' },
        { name: 'start_date', type: 'text' }, // ISO YYYY-MM-DD
        { name: 'end_date', type: 'text' }, // ISO YYYY-MM-DD
        { name: 'notes', type: 'text' },
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_projects_company ON projects (company_id)',
        'CREATE INDEX idx_projects_property ON projects (property_id)',
        'CREATE INDEX idx_projects_status ON projects (status)',
      ],
    })
    app.save(projects)

    // 4. expense_categories (categorias de despesas/investimentos)
    const expenseCategories = new Collection({
      name: 'expense_categories',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        { name: 'type', type: 'select', values: ['expense', 'investment', 'both'], maxSelect: 1 },
        { name: 'is_default', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_exp_cat_company ON expense_categories (company_id)'],
    })
    app.save(expenseCategories)

    // 5. workers (trabalhadores)
    const workers = new Collection({
      name: 'workers',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'name', type: 'text', required: true },
        {
          name: 'worker_type',
          type: 'select',
          required: true,
          values: ['occasional', 'permanent'],
          maxSelect: 1,
        }, // eventual ou fixo
        { name: 'phone', type: 'text' },
        { name: 'document', type: 'text' }, // CPF
        { name: 'custom_daily_rate_cents', type: 'number', min: 0, onlyInt: true }, // se vazio, usa o da empresa (R$ 70,00 default)
        { name: 'is_active', type: 'bool' },
        { name: 'notes', type: 'text' },
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_workers_company ON workers (company_id)'],
    })
    app.save(workers)

    // 6. daily_work_records (registros de diárias)
    const dailyWorkRecords = new Collection({
      name: 'daily_work_records',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'worker_id',
          type: 'relation',
          required: true,
          collectionId: workers.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'property_id',
          type: 'relation',
          required: true,
          collectionId: properties.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'project_id',
          type: 'relation',
          collectionId: projects.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'date', type: 'text', required: true }, // ISO YYYY-MM-DD
        { name: 'days_worked', type: 'number', required: true, min: 0.5 }, // 0.5, 1, 1.5, 2 etc.
        { name: 'daily_rate_cents', type: 'number', required: false, min: 0, onlyInt: true }, // valor unitário em centavos
        { name: 'total_amount_cents', type: 'number', required: false, min: 0, onlyInt: true }, // days_worked * daily_rate_cents
        { name: 'activity_description', type: 'text' },
        { name: 'batch_id', type: 'text' }, // Para registros coletivos lançados juntos
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_daily_work_company ON daily_work_records (company_id)',
        'CREATE INDEX idx_daily_work_worker ON daily_work_records (worker_id)',
        'CREATE INDEX idx_daily_work_project ON daily_work_records (project_id)',
        'CREATE INDEX idx_daily_work_date ON daily_work_records (date)',
      ],
    })
    app.save(dailyWorkRecords)

    // 7. financial_transactions (lançamentos financeiros)
    const financialTransactions = new Collection({
      name: 'financial_transactions',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
      createRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      updateRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?!= 'consultant'",
      deleteRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'property_id',
          type: 'relation',
          required: true,
          collectionId: properties.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'project_id',
          type: 'relation',
          collectionId: projects.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'category_id',
          type: 'relation',
          collectionId: expenseCategories.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'worker_id',
          type: 'relation',
          collectionId: workers.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'daily_record_id',
          type: 'relation',
          collectionId: dailyWorkRecords.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'date', type: 'text', required: true }, // ISO YYYY-MM-DD
        {
          name: 'transaction_type',
          type: 'select',
          required: true,
          values: ['operational_expense', 'investment', 'revenue'],
          maxSelect: 1,
        },
        {
          name: 'origin',
          type: 'select',
          required: true,
          values: ['manual', 'daily_record', 'field_diary'],
          maxSelect: 1,
        },
        {
          name: 'payment_status',
          type: 'select',
          required: true,
          values: ['pending', 'paid'],
          maxSelect: 1,
        },
        { name: 'amount_cents', type: 'number', required: false, min: 0, onlyInt: true }, // centavos
        { name: 'supplier_or_person', type: 'text' }, // Fornecedor ou nome da pessoa
        { name: 'description', type: 'text', required: true },
        { name: 'payment_date', type: 'text' },
        {
          name: 'payment_method',
          type: 'select',
          values: ['cash', 'pix', 'transfer', 'bank_slip', 'card', 'other'],
          maxSelect: 1,
        },
        { name: 'notes', type: 'text' },
        { name: 'is_active', type: 'bool' }, // Para inativação segura em vez de exclusão física destrutiva
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_fin_company ON financial_transactions (company_id)',
        'CREATE INDEX idx_fin_property ON financial_transactions (property_id)',
        'CREATE INDEX idx_fin_project ON financial_transactions (project_id)',
        'CREATE INDEX idx_fin_category ON financial_transactions (category_id)',
        'CREATE INDEX idx_fin_daily ON financial_transactions (daily_record_id)',
        'CREATE INDEX idx_fin_type_status ON financial_transactions (transaction_type, payment_status)',
      ],
    })
    app.save(financialTransactions)

    // 8. audit_logs (auditoria de operações críticas)
    const auditLogs = new Collection({
      name: 'audit_logs',
      type: 'base',
      listRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      viewRule:
        "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')",
      createRule: "@request.auth.id != ''",
      updateRule: null, // auditoria não pode ser alterada
      deleteRule: null, // auditoria não pode ser deletada
      fields: [
        {
          name: 'company_id',
          type: 'relation',
          required: true,
          collectionId: companies.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'action', type: 'text', required: true }, // e.g. "create_daily_record", "delete_transaction", "update_member"
        { name: 'entity_name', type: 'text', required: true },
        { name: 'entity_id', type: 'text' },
        { name: 'details', type: 'text' },
        {
          name: 'created_by',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_audit_company ON audit_logs (company_id)',
        'CREATE INDEX idx_audit_action ON audit_logs (action)',
      ],
    })
    app.save(auditLogs)
  },
  (app) => {
    const toDelete = [
      'audit_logs',
      'financial_transactions',
      'daily_work_records',
      'workers',
      'expense_categories',
      'projects',
      'crops',
      'properties',
    ]
    for (const name of toDelete) {
      try {
        const col = app.findCollectionByNameOrId(name)
        app.delete(col)
      } catch (_) {}
    }
  },
)
