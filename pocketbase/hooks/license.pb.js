/**
 * pb_hooks — Fundação Comercial Gestão Rural (MJ Digital)
 *
 * Validação centralizada de licença:
 *  - Empresas com licença vitalícia (lifetime_waiver) ou não expirada:
 *    operação liberada.
 *  - Licença expirada: bloqueio da escrita em coleções operacionais.
 *
 * Isolamento comercial:
 *  - Endpoints /backend/v1/gr/* para consulta de status de licença e
 *    identidade do administrador da plataforma (sem expor dados rurais).
 *  - O admin de plataforma NUNCA recebe dados rurais por estes endpoints.
 */

const LICENSE_GRACE_DAYS = 7

function findLicenseByCompany(companyId) {
  const records = $app.findRecordsByFilter(
    'company_licenses',
    `company_id = "${companyId}"`,
    '-created',
    1,
    0,
  )
  return records.length > 0 ? records[0] : null
}

function evaluateLicense(license) {
  if (!license) {
    return { status: 'none', modality: '', expiryDate: '', blocked: false }
  }
  const modality = license.getString('modality')
  if (modality === 'lifetime_waiver') {
    return { status: 'lifetime_waiver', modality: modality, expiryDate: '', blocked: false }
  }
  const expiry = license.getString('expiry_date')
  if (!expiry) {
    return { status: 'active', modality: modality, expiryDate: '', blocked: false }
  }
  const expiryMs = new Date(expiry).getTime()
  const nowMs = new Date().getTime()
  const graceMs = LICENSE_GRACE_DAYS * 24 * 60 * 60 * 1000
  if (expiryMs + graceMs < nowMs) {
    return { status: 'expired', modality: modality, expiryDate: expiry, blocked: true }
  }
  return { status: 'active', modality: modality, expiryDate: expiry, blocked: false }
}

function assertLicenseActive(companyId) {
  if (!companyId) return
  const evaluation = evaluateLicense(findLicenseByCompany(companyId))
  if (evaluation.blocked) {
    throw new ForbiddenError(
      'Licença da empresa expirada. Renove a licença junto ao suporte MJ Digital.',
    )
  }
}

// Bloqueia escrita em coleções operacionais quando a licença está expirada
// (exceto isenção vitalícia, que nunca bloqueia).
const OPERATIONAL_COLLECTIONS = [
  'properties',
  'crops',
  'projects',
  'workers',
  'daily_work_records',
  'financial_transactions',
  'field_diary_entries',
  'expense_categories',
]

for (const collectionName of OPERATIONAL_COLLECTIONS) {
  $app.onRecordCreate(collectionName).add(function (e) {
    assertLicenseActive(e.record.getString('company_id'))
    e.next()
  })
  $app.onRecordUpdate(collectionName).add(function (e) {
    assertLicenseActive(e.record.getString('company_id'))
    e.next()
  })
}

// Camada extra: novos usuários públicos nunca nascem como admin de plataforma.
$app.onRecordCreate('users').add(function (e) {
  if (e.record.getBool('is_platform_admin')) {
    e.record.set('is_platform_admin', false)
  }
  e.next()
})

// Camada extra: nenhum caminho de API comum eleva um usuário a admin de
// plataforma (a regra de update da coleção users já bloqueia; isto reforça).
$app.onRecordUpdate('users').add(function (e) {
  if (e.record.getBool('is_platform_admin') && !e.record.original().getBool('is_platform_admin')) {
    throw new ForbiddenError(
      'Somente o backend pode conceder o perfil de administrador da plataforma.',
    )
  }
  e.next()
})

// ---------------------------------------------------------------------------
// Rotas /backend/v1/gr/*
// ---------------------------------------------------------------------------

routerAdd(
  'GET',
  '/backend/v1/gr/license-status',
  $apis.requireAuth().handler(function (e) {
    const auth = e.auth
    if (!auth || auth.getBool('is_platform_admin')) {
      throw new ForbiddenError('Endpoint exclusivo de usuários rurais.')
    }
    const memberships = $app.findRecordsByFilter(
      'company_members',
      `user_id = "${auth.id}"`,
      '-created',
      50,
      0,
    )
    const result = []
    for (const m of memberships) {
      const companyId = m.getString('company_id')
      const evaluation = evaluateLicense(findLicenseByCompany(companyId))
      result.push({
        company_id: companyId,
        modality: evaluation.modality,
        status: evaluation.status,
        expiry_date: evaluation.expiryDate,
        blocked: evaluation.blocked,
      })
    }
    return e.json(200, { licenses: result })
  }),
)

// Identidade do administrador da plataforma (sem dados rurais).
routerAdd(
  'GET',
  '/backend/v1/gr/platform-admin-info',
  $apis.requireAuth().handler(function (e) {
    const auth = e.auth
    if (!auth || !auth.getBool('is_platform_admin')) {
      throw new ForbiddenError('Endpoint exclusivo do administrador da plataforma.')
    }
    return e.json(200, {
      id: auth.id,
      email: auth.email(),
      name: auth.getString('name'),
      is_platform_admin: true,
    })
  }),
)

// Resumo comercial mínimo do admin (contagem de licenças por modalidade) —
// agrega apenas a coleção comercial, nunca as coleções rurais.
routerAdd(
  'GET',
  '/backend/v1/gr/admin-license-summary',
  $apis.requireAuth().handler(function (e) {
    const auth = e.auth
    if (!auth || !auth.getBool('is_platform_admin')) {
      throw new ForbiddenError('Endpoint exclusivo do administrador da plataforma.')
    }
    const licenses = $app.findRecordsByFilter('company_licenses', '', '-created', 200, 0)
    const byModality = {}
    for (const lic of licenses) {
      const mod = lic.getString('modality')
      byModality[mod] = (byModality[mod] || 0) + 1
    }
    return e.json(200, { total: licenses.length, by_modality: byModality })
  }),
)
