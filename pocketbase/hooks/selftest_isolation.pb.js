/**
 * pb_hooks — verificação de isolamento (EFÊMERA, remover após evidência).
 * Faz chamadas HTTP REAIS à API pública do PocketBase usando tokens de auth
 * dos usuários de teste e registra os códigos HTTP resultantes.
 */
routerAdd('GET', '/backend/v1/gr/selftest-isolation', function (e) {
  const BASE = 'https://gestao-rural-ff57f.shrd01.internal.goskip.dev'
  const results = {}

  const callApi = function (method, path, token, body) {
    const options = {
      url: BASE + path,
      method: method,
      headers: { Authorization: token },
    }
    if (body) {
      options.body = body
    }
    const res = $http.send(options)
    const status =
      res.statusCode !== undefined
        ? res.statusCode
        : res.status_code !== undefined
          ? res.status_code
          : res.status !== undefined
            ? res.status
            : JSON.stringify(res).slice(0, 120)
    return status
  }

  let admin
  let user
  try {
    admin = $app.findAuthRecordByEmail('users', 'admin@gestaorural.test')
  } catch (_) {
    return e.json(200, { error: 'admin não encontrado' })
  }
  try {
    user = $app.findAuthRecordByEmail('users', 'usuario@gestaorural.test')
  } catch (_) {
    return e.json(200, { error: 'usuário rural não encontrado' })
  }

  const adminToken = admin.newAuthToken()
  const userToken = user.newAuthToken()

  // 1) Admin comercial tentando LER coleções rurais (deve dar 4xx)
  const ruralCollections = [
    'projects',
    'workers',
    'daily_work_records',
    'financial_transactions',
    'field_diary_entries',
    'properties',
    'crops',
    'expense_categories',
  ]
  for (const c of ruralCollections) {
    results['admin_list_' + c] = callApi('GET', '/api/collections/' + c + '/records', adminToken)
  }

  // 2) Admin comercial tentando ler empresas e licenças (deve ser bloqueado)
  results['admin_list_companies'] = callApi('GET', '/api/collections/companies/records', adminToken)
  results['admin_list_company_licenses'] = callApi(
    'GET',
    '/api/collections/company_licenses/records',
    adminToken,
  )

  // 3) Usuário rural tentando ALTERAR a própria licença (deve falhar)
  let lic
  try {
    lic = $app.findFirstRecordByFilter('company_licenses', '')
  } catch (_) {
    lic = null
  }
  if (lic) {
    results['user_patch_license'] = callApi(
      'PATCH',
      '/api/collections/company_licenses/records/' + lic.id,
      userToken,
      { modality: 'standard' },
    )
  }

  // 4) Usuário rural tentando se promover a admin de plataforma (deve falhar)
  results['user_promote_self'] = callApi(
    'PATCH',
    '/api/collections/users/records/' + user.id,
    userToken,
    { is_platform_admin: true },
  )

  // 5) Usuário rural consultando status da própria licença (deve = 200)
  results['user_license_status'] = callApi('GET', '/backend/v1/gr/license-status', userToken)

  // 6) Admin comercial consultando resumo comercial (deve = 200)
  results['admin_license_summary'] = callApi(
    'GET',
    '/backend/v1/gr/admin-license-summary',
    adminToken,
  )

  // 7) Usuário rural consultando endpoint do admin (deve falhar = 403)
  results['user_admin_info'] = callApi('GET', '/backend/v1/gr/platform-admin-info', userToken)

  return e.json(200, results)
})
