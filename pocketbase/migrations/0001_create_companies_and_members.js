migrate(
  (app) => {
    // Step 1: create companies with open rules first (so company_members can be created)
    const companies = new Collection({
      name: 'companies',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'trade_name', type: 'text' },
        { name: 'document', type: 'text' },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
        { name: 'default_daily_rate_cents', type: 'number', min: 0, onlyInt: true },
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
      indexes: ['CREATE INDEX idx_companies_created_by ON companies (created_by)'],
    })
    app.save(companies)

    // Step 2: create company_members now that companies exists
    const companyMembers = new Collection({
      name: 'company_members',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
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
          name: 'user_id',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'role',
          type: 'select',
          required: true,
          values: ['owner', 'admin', 'manager', 'operator', 'consultant'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_company_members_pair ON company_members (company_id, user_id)',
        'CREATE INDEX idx_company_members_user ON company_members (user_id)',
        'CREATE INDEX idx_company_members_company ON company_members (company_id)',
      ],
    })
    app.save(companyMembers)

    // Step 3: Now both exist, set strict multi-tenant access rules on companies and company_members
    companies.listRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= id"
    companies.viewRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= id"
    companies.updateRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')"
    companies.deleteRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= id && @collection.company_members.role ?= 'owner'"
    app.save(companies)

    companyMembers.listRule =
      "@request.auth.id != '' && (user_id = @request.auth.id || @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id)"
    companyMembers.viewRule =
      "@request.auth.id != '' && (user_id = @request.auth.id || @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id)"
    companyMembers.updateRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && (@collection.company_members.role ?= 'owner' || @collection.company_members.role ?= 'admin')"
    companyMembers.deleteRule =
      "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id && @collection.company_members.role ?= 'owner'"
    app.save(companyMembers)
  },
  (app) => {
    try {
      const cm = app.findCollectionByNameOrId('company_members')
      app.delete(cm)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('companies')
      app.delete(c)
    } catch (_) {}
  },
)
