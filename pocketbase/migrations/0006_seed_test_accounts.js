migrate(
  (app) => {
    // ============================================================
    // SEEDS IDEMPOTENTES — 2 contas de teste com permissões reais
    // 1. admin@gestaorural.test  — Administrador comercial MJ Digital
    // 2. usuario@gestaorural.test — Proprietário rural (isenção vitalícia)
    // Nenhum outro usuário permanente é criado aqui.
    // ============================================================

    const ADMIN_EMAIL = 'admin@gestaorural.test'
    const USER_EMAIL = 'usuario@gestaorural.test'
    const COMPANY_NAME = 'Empresa Teste Rural'

    const users = app.findCollectionByNameOrId('_pb_users_auth_')

    // ---- 1. Administrador da plataforma ----
    let admin
    try {
      admin = app.findAuthRecordByEmail('users', ADMIN_EMAIL)
      admin.set('is_platform_admin', true)
      admin.set('name', 'Administrador Comercial MJ Digital')
      app.save(admin)
    } catch (_) {
      admin = new Record(users)
      admin.setEmail(ADMIN_EMAIL)
      admin.setPassword('MjAdmin#2026GR')
      admin.setVerified(true)
      admin.set('name', 'Administrador Comercial MJ Digital')
      admin.set('is_platform_admin', true)
      app.save(admin)
    }

    // ---- 2. Proprietário rural com licença vitalícia ----
    let owner
    try {
      owner = app.findAuthRecordByEmail('users', USER_EMAIL)
      owner.set('name', 'Produtor Teste Rural')
      app.save(owner)
    } catch (_) {
      owner = new Record(users)
      owner.setEmail(USER_EMAIL)
      owner.setPassword('Produtor#2026GR')
      owner.setVerified(true)
      owner.set('name', 'Produtor Teste Rural')
      app.save(owner)
    }

    // ---- 3. Empresa rural de teste ----
    let company
    try {
      company = app.findFirstRecordByFilter('companies', `name = "${COMPANY_NAME}"`)
      company.set('created_by', owner.id)
      app.save(company)
    } catch (_) {
      company = new Record(app.findCollectionByNameOrId('companies'))
      company.set('name', COMPANY_NAME)
      company.set('trade_name', 'Empresa Teste Rural')
      company.set('created_by', owner.id)
      app.save(company)
    }

    // ---- 4. Membership: owner da empresa ----
    let membership
    try {
      membership = app.findFirstRecordByFilter(
        'company_members',
        `company_id = "${company.id}" && user_id = "${owner.id}"`,
      )
      membership.set('role', 'owner')
      app.save(membership)
    } catch (_) {
      membership = new Record(app.findCollectionByNameOrId('company_members'))
      membership.set('company_id', company.id)
      membership.set('user_id', owner.id)
      membership.set('role', 'owner')
      app.save(membership)
    }

    // ---- 5. Propriedade mínima para o isolamento ser testável ----
    let property
    try {
      property = app.findFirstRecordByFilter('properties', `company_id = "${company.id}"`)
    } catch (_) {
      property = new Record(app.findCollectionByNameOrId('properties'))
      property.set('company_id', company.id)
      property.set('name', 'Sede Empresa Teste Rural')
      property.set('location', 'Município de Teste, Estado de Teste')
      property.set('total_area_ha', 100)
      property.set('productive_area_ha', 60)
      property.set('preservation_area_ha', 20)
      property.set('is_active', true)
      property.set('created_by', owner.id)
      app.save(property)
    }

    // ---- 6. Licença de isenção vitalícia (sem cobranças fictícias) ----
    let lic
    try {
      lic = app.findFirstRecordByFilter('company_licenses', `company_id = "${company.id}"`)
      lic.set('modality', 'lifetime_waiver')
      lic.set('start_date', '2026-01-01 00:00:00.000Z')
      lic.set('notes', 'Isenção vitalícia — conta de teste do proprietário rural')
      lic.set('granted_by', admin.id)
      app.save(lic)
    } catch (_) {
      lic = new Record(app.findCollectionByNameOrId('company_licenses'))
      lic.set('company_id', company.id)
      lic.set('modality', 'lifetime_waiver')
      lic.set('start_date', '2026-01-01 00:00:00.000Z')
      lic.set('notes', 'Isenção vitalícia — conta de teste do proprietário rural')
      lic.set('granted_by', admin.id)
      app.save(lic)
    }
  },
  (app) => {
    // Revert: remove os registros de teste (não os usuários, que podem
    // ser reutilizados pelo usuário real).
    const emails = ['usuario@gestaorural.test']
    for (const email of emails) {
      try {
        const u = app.findAuthRecordByEmail('users', email)
        app.delete(u)
      } catch (_) {}
    }
    try {
      const admin = app.findAuthRecordByEmail('users', 'admin@gestaorural.test')
      app.delete(admin)
    } catch (_) {}
  },
)
