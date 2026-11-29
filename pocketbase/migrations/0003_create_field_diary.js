migrate(
  (app) => {
    const companies = app.findCollectionByNameOrId('companies')

    // 1. field_diary_entries — Diário de Campo (fotos privadas por empresa)
    // Idempotente: se já existir (replay/ambiente preparado), apenas garante as regras.
    let fieldDiary
    try {
      fieldDiary = app.findCollectionByNameOrId('field_diary_entries')
    } catch (_) {
      fieldDiary = null
    }

    if (!fieldDiary) {
      fieldDiary = new Collection({
        name: 'field_diary_entries',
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
            collectionId: app.findCollectionByNameOrId('properties').id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          {
            name: 'project_id',
            type: 'relation',
            collectionId: app.findCollectionByNameOrId('projects').id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          {
            name: 'crop_id',
            type: 'relation',
            collectionId: app.findCollectionByNameOrId('crops').id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          // Talhões ainda não existem como coleção — campo preparado, não obrigatório.
          // Usuário digita um código/descrição livre de talhão; quando a coleção
          // `field_parcels` for criada, este campo deve migrar para relation.
          { name: 'batch_code', type: 'text' },
          { name: 'date', type: 'text', required: true }, // ISO YYYY-MM-DD (permite retroativos)
          { name: 'activities', type: 'text', required: true },
          { name: 'observations', type: 'text' },
          { name: 'weather', type: 'text' }, // ex.: "Chuva à tarde, 24°C"
          {
            // Fotografias do celular — PRIVADAS (protected): só acessíveis com file token
            // de usuário autorizado pela viewRule desta coleção (mesma empresa).
            name: 'photos',
            type: 'file',
            maxSelect: 10,
            maxSize: 8388608, // 8 MB (após compressão no navegador ~300 KB/foto)
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
            thumbs: ['600x600', '1200x1200'],
            protected: true,
          },
          {
            // Anexos/comprovantes (PDF, imagens de notas) — também privados
            name: 'attachments',
            type: 'file',
            maxSelect: 5,
            maxSize: 15728640, // 15 MB
            mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
            protected: true,
          },
          // Agrupa os lançamentos financeiros gerados por esta entrada do diário
          // (diárias, combustível, alimentação, transporte, materiais) — os registros
          // de diária apontam para o mesmo link, garantindo origem única.
          { name: 'financial_link_id', type: 'text' },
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
          'CREATE INDEX idx_field_diary_company ON field_diary_entries (company_id)',
          'CREATE INDEX idx_field_diary_date ON field_diary_entries (date)',
          'CREATE INDEX idx_field_diary_property ON field_diary_entries (property_id)',
          'CREATE INDEX idx_field_diary_project ON field_diary_entries (project_id)',
          'CREATE INDEX idx_field_diary_link ON field_diary_entries (financial_link_id)',
        ],
      })
      app.save(fieldDiary)
    }

    // 2. daily_work_records.financial_link_id — liga diárias criadas pelo diário de campo
    // ao mesmo grupo financeiro da entrada, sem duplicar a fonte de dados financeiros.
    const dailyWork = app.findCollectionByNameOrId('daily_work_records')
    let hasLink = false
    for (const f of dailyWork.fields) {
      if (f.name === 'financial_link_id') {
        hasLink = true
        break
      }
    }
    if (!hasLink) {
      dailyWork.fields.add(
        new Field({
          name: 'financial_link_id',
          type: 'text',
        }),
      )
      app.save(dailyWork)
    }
  },
  (app) => {
    // Down: reverter é seguro — nenhuma fonte de dados financeira é criada aqui.
    try {
      const dailyWork = app.findCollectionByNameOrId('daily_work_records')
      const field = dailyWork.fields.getByName('financial_link_id')
      if (field) {
        dailyWork.fields.removeById(field.id)
        app.save(dailyWork)
      }
    } catch (_) {}
    try {
      const col = app.findCollectionByNameOrId('field_diary_entries')
      app.delete(col)
    } catch (_) {}
  },
)
