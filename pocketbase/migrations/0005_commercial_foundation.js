migrate(
  (app) => {
    // ============================================================
    // FUNDAÇÃO COMERCIAL MÍNIMA — Gestão Rural (MJ Digital)
    // 1. users.is_platform_admin (flag de perfil de plataforma)
    // 2. Coleção company_licenses (licenças por empresa)
    // ============================================================

    // ---- 1. Flag de administrador da plataforma no usuário ----
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (!users.fields.getByName('is_platform_admin')) {
      users.fields.add(new BoolField({ name: 'is_platform_admin' }))
    }
    // Um usuário autenticado pode editar o próprio perfil, mas NUNCA pode
    // alterar a própria flag de plataforma (nem criar/remover outras flags).
    users.updateRule = 'id = @request.auth.id && @request.body.is_platform_admin:changed = false'
    app.save(users)

    // ---- 2. Coleção de licenças por empresa ----
    // NÃO deve existir uma regra genérica "admin vê tudo": as regras abaixo
    // liberam leitura apenas a membros da própria empresa; escrita é
    // exclusivamente do administrador da plataforma (via backend/hook).
    const companies = app.findCollectionByNameOrId('companies')
    let licenses
    try {
      licenses = app.findCollectionByNameOrId('company_licenses')
    } catch (_) {
      licenses = null
    }
    if (!licenses) {
      licenses = new Collection({
        name: 'company_licenses',
        type: 'base',
        // Membros da própria empresa leem a licença (para exibir status)
        listRule:
          "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
        viewRule:
          "@request.auth.id != '' && @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id",
        // Nenhum usuário rural cria/altera a própria licença — só o backend
        // (hook) e superusuário do PocketBase.
        createRule: null,
        updateRule: null,
        deleteRule: null,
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
            // modalidade da licença — inclui isenção vitalícia
            name: 'modality',
            type: 'select',
            required: true,
            values: ['lifetime_waiver', 'trial', 'standard', 'enterprise'],
            maxSelect: 1,
          },
          { name: 'start_date', type: 'date' },
          { name: 'expiry_date', type: 'date' },
          { name: 'notes', type: 'text' },
          // Histórico mínimo: quem concedeu e quando
          {
            name: 'granted_by',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_company_licenses_company ON company_licenses (company_id)',
          'CREATE INDEX idx_company_licenses_granted_by ON company_licenses (granted_by)',
        ],
      })
      app.save(licenses)
    }
  },
  (app) => {
    try {
      const licenses = app.findCollectionByNameOrId('company_licenses')
      app.delete(licenses)
    } catch (_) {}
    try {
      const users = app.findCollectionByNameOrId('_pb_users_auth_')
      if (users.fields.getByName('is_platform_admin')) {
        users.fields.removeByName('is_platform_admin')
      }
      app.save(users)
    } catch (_) {}
  },
)
