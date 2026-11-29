migrate(
  (app) => {
    // financial_link_id em financial_transactions — agrupa todos os lançamentos
    // gerados por uma mesma entrada do diário de campo (diárias, combustível,
    // alimentação, transporte, materiais) para rastreabilidade e para o total
    // exibido no diário. Idempotente: só adiciona se ainda não existir.
    const fin = app.findCollectionByNameOrId('financial_transactions')
    let hasLink = false
    for (const f of fin.fields) {
      if (f.name === 'financial_link_id') {
        hasLink = true
        break
      }
    }
    if (!hasLink) {
      fin.fields.add(
        new Field({
          name: 'financial_link_id',
          type: 'text',
        }),
      )
      app.save(fin)
    }
  },
  (app) => {
    try {
      const fin = app.findCollectionByNameOrId('financial_transactions')
      const field = fin.fields.getByName('financial_link_id')
      if (field) {
        fin.fields.removeById(field.id)
        app.save(fin)
      }
    } catch (_) {}
  },
)
