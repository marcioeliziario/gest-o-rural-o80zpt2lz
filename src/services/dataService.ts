import pb from '@/lib/pocketbase/client'
import {
  Company,
  CompanyMember,
  Property,
  Crop,
  Project,
  ExpenseCategory,
  Worker,
  DailyWorkRecord,
  FinancialTransaction,
  FieldDiaryEntry,
  FieldDiaryCostType,
  UserRole,
} from '@/types/database'

// Categorias padrão solicitadas na especificação
export const INITIAL_EXPENSE_CATEGORIES = [
  { name: 'Mão de obra', type: 'both' as const },
  { name: 'Alimentação', type: 'expense' as const },
  { name: 'Combustíveis', type: 'expense' as const },
  { name: 'Lubrificantes', type: 'expense' as const },
  { name: 'Transporte', type: 'expense' as const },
  { name: 'Construção', type: 'investment' as const },
  { name: 'Irrigação', type: 'investment' as const },
  { name: 'Equipamentos', type: 'both' as const },
  { name: 'Mudas e sementes', type: 'investment' as const },
  { name: 'Insumos agrícolas', type: 'expense' as const },
  { name: 'Manutenção', type: 'expense' as const },
  { name: 'Serviços', type: 'expense' as const },
  { name: 'Outros', type: 'both' as const },
]

export const INITIAL_CROPS_SUGGESTIONS = [
  { name: 'Cumaru', cycle_type: 'perennial' as const },
  { name: 'Castanha-do-pará', cycle_type: 'perennial' as const },
  { name: 'Açaí', cycle_type: 'perennial' as const },
  { name: 'Café', cycle_type: 'perennial' as const },
  { name: 'Cacau', cycle_type: 'perennial' as const },
]

/**
 * COMPANIES & MEMBERS
 */
export async function listUserCompanies(): Promise<{
  companies: Company[]
  memberships: CompanyMember[]
}> {
  if (!pb.authStore.isValid || !pb.authStore.record?.id) {
    return { companies: [], memberships: [] }
  }

  const userId = pb.authStore.record.id
  const memberships = await pb.collection('company_members').getFullList<CompanyMember>({
    filter: `user_id = "${userId}"`,
    expand: 'company_id',
    sort: '-created',
  })

  const companies: Company[] = []
  for (const m of memberships) {
    if (m.expand?.company_id) {
      companies.push(m.expand.company_id)
    } else if (m.company_id) {
      try {
        const comp = await pb.collection('companies').getOne<Company>(m.company_id)
        companies.push(comp)
      } catch (err) {
        console.warn('Could not fetch company for member', m.company_id, err)
      }
    }
  }

  return { companies, memberships }
}

export async function createCompany(data: {
  name: string
  trade_name?: string
  document?: string
  email?: string
  phone?: string
  default_daily_rate_cents?: number
}): Promise<{ company: Company; membership: CompanyMember }> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Usuário não autenticado')

  // 1. Create company
  const company = await pb.collection('companies').create<Company>({
    ...data,
    default_daily_rate_cents: data.default_daily_rate_cents ?? 7000, // R$ 70,00 inicial configurável
    created_by: userId,
  })

  // 2. Create owner membership
  const membership = await pb.collection('company_members').create<CompanyMember>({
    company_id: company.id,
    user_id: userId,
    role: 'owner',
  })

  // 3. Seed initial expense categories for this company
  try {
    for (const cat of INITIAL_EXPENSE_CATEGORIES) {
      await pb.collection('expense_categories').create({
        company_id: company.id,
        name: cat.name,
        type: cat.type,
        is_default: true,
      })
    }
  } catch (err) {
    console.warn('Erro ao semear categorias padrão:', err)
  }

  // 4. Log audit
  try {
    await pb.collection('audit_logs').create({
      company_id: company.id,
      action: 'create_company',
      entity_name: 'companies',
      entity_id: company.id,
      details: `Empresa "${company.name}" criada pelo usuário ${userId}`,
      created_by: userId,
    })
  } catch {
    /* intentionally ignored */
  }

  return { company, membership }
}

export async function updateCompany(
  companyId: string,
  data: Partial<
    Pick<
      Company,
      'name' | 'trade_name' | 'document' | 'email' | 'phone' | 'default_daily_rate_cents'
    >
  >,
): Promise<Company> {
  const updated = await pb.collection('companies').update<Company>(companyId, data)
  return updated
}

export async function listCompanyMembers(companyId: string): Promise<CompanyMember[]> {
  return await pb.collection('company_members').getFullList<CompanyMember>({
    filter: `company_id = "${companyId}"`,
    expand: 'user_id',
    sort: 'created',
  })
}

export async function addCompanyMember(
  companyId: string,
  userEmail: string,
  role: UserRole,
): Promise<CompanyMember> {
  // Find user by email
  const user = await pb.collection('users').getFirstListItem(`email = "${userEmail}"`)
  const member = await pb.collection('company_members').create<CompanyMember>({
    company_id: companyId,
    user_id: user.id,
    role,
  })
  return member
}

export async function updateMemberRole(memberId: string, role: UserRole): Promise<CompanyMember> {
  return await pb.collection('company_members').update<CompanyMember>(memberId, { role })
}

export async function removeMember(memberId: string): Promise<boolean> {
  return await pb.collection('company_members').delete(memberId)
}

/**
 * PROPERTIES
 */
export async function listProperties(companyId: string): Promise<Property[]> {
  return await pb.collection('properties').getFullList<Property>({
    filter: `company_id = "${companyId}" && is_active = true`,
    sort: 'name',
  })
}

export async function createProperty(
  companyId: string,
  data: Omit<Property, 'id' | 'company_id' | 'created_by' | 'created' | 'updated'>,
): Promise<Property> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  return await pb.collection('properties').create<Property>({
    ...data,
    company_id: companyId,
    is_active: true,
    created_by: userId,
  })
}

export async function updateProperty(
  propertyId: string,
  data: Partial<Property>,
): Promise<Property> {
  return await pb.collection('properties').update<Property>(propertyId, data)
}

/**
 * CROPS (CULTURAS)
 */
export async function listCrops(companyId: string): Promise<Crop[]> {
  return await pb.collection('crops').getFullList<Crop>({
    filter: `company_id = "${companyId}"`,
    sort: 'name',
  })
}

export async function createCrop(
  companyId: string,
  data: Omit<Crop, 'id' | 'company_id' | 'created_by' | 'created' | 'updated'>,
): Promise<Crop> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  return await pb.collection('crops').create<Crop>({
    ...data,
    company_id: companyId,
    created_by: userId,
  })
}

/**
 * PROJECTS (IMPLANTAÇÃO & OBRAS)
 */
export async function listProjects(companyId: string): Promise<Project[]> {
  return await pb.collection('projects').getFullList<Project>({
    filter: `company_id = "${companyId}"`,
    expand: 'property_id,crop_id',
    sort: '-created',
  })
}

export async function createProject(
  companyId: string,
  data: Omit<Project, 'id' | 'company_id' | 'created_by' | 'created' | 'updated'>,
): Promise<Project> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  return await pb.collection('projects').create<Project>({
    ...data,
    company_id: companyId,
    created_by: userId,
  })
}

export async function updateProject(projectId: string, data: Partial<Project>): Promise<Project> {
  return await pb.collection('projects').update<Project>(projectId, data)
}

/**
 * EXPENSE CATEGORIES
 */
export async function listExpenseCategories(companyId: string): Promise<ExpenseCategory[]> {
  return await pb.collection('expense_categories').getFullList<ExpenseCategory>({
    filter: `company_id = "${companyId}"`,
    sort: 'name',
  })
}

export async function createExpenseCategory(
  companyId: string,
  name: string,
  type: 'expense' | 'investment' | 'both',
): Promise<ExpenseCategory> {
  return await pb.collection('expense_categories').create<ExpenseCategory>({
    company_id: companyId,
    name,
    type,
    is_default: false,
  })
}

/**
 * WORKERS
 */
export async function listWorkers(companyId: string): Promise<Worker[]> {
  return await pb.collection('workers').getFullList<Worker>({
    filter: `company_id = "${companyId}" && is_active = true`,
    sort: 'name',
  })
}

export async function createWorker(
  companyId: string,
  data: Omit<Worker, 'id' | 'company_id' | 'created_by' | 'created' | 'updated'>,
): Promise<Worker> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  return await pb.collection('workers').create<Worker>({
    ...data,
    company_id: companyId,
    is_active: true,
    created_by: userId,
  })
}

export async function updateWorker(workerId: string, data: Partial<Worker>): Promise<Worker> {
  return await pb.collection('workers').update<Worker>(workerId, data)
}

/**
 * DAILY WORK RECORDS (DIÁRIAS) & SINGLE SOURCE INTEGRATION WITH FINANCIALS
 */
export interface CreateDailyRecordInput {
  worker_id: string
  property_id: string
  project_id?: string
  date: string
  days_worked: number
  daily_rate_cents: number
  activity_description?: string
  batch_id?: string
  financial_link_id?: string
  payment_status?: 'pending' | 'paid'
}

export async function listDailyRecords(companyId: string): Promise<DailyWorkRecord[]> {
  return await pb.collection('daily_work_records').getFullList<DailyWorkRecord>({
    filter: `company_id = "${companyId}"`,
    expand: 'worker_id,property_id,project_id',
    sort: '-date,-created',
  })
}

/**
 * Registra diária (individual ou dentro de lote coletivo) e CRIA AUTOMATICAMENTE o lançamento financeiro único.
 * Origem = 'daily_record', vinculado ao daily_record_id, impossibilitando duplicidade.
 * financial_link_id: agrupa lançamentos de uma mesma entrada do Diário de Campo.
 */
export async function createDailyRecordWithFinancial(
  companyId: string,
  input: CreateDailyRecordInput,
): Promise<{ record: DailyWorkRecord; transaction: FinancialTransaction }> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  const totalAmountCents = Math.round(input.days_worked * input.daily_rate_cents)

  // 1. Criar o registro da diária
  const dailyRecord = await pb.collection('daily_work_records').create<DailyWorkRecord>({
    company_id: companyId,
    worker_id: input.worker_id,
    property_id: input.property_id,
    project_id: input.project_id || null,
    date: input.date,
    days_worked: input.days_worked,
    daily_rate_cents: input.daily_rate_cents,
    total_amount_cents: totalAmountCents,
    activity_description: input.activity_description || '',
    batch_id: input.batch_id || '',
    financial_link_id: input.financial_link_id || '',
    created_by: userId,
  })

  // Buscar categoria "Mão de obra" para vincular
  let categoryId: string | undefined = undefined
  try {
    const cat = await pb
      .collection('expense_categories')
      .getFirstListItem(`company_id = "${companyId}" && name ~ "Mão de obra"`)
    categoryId = cat.id
  } catch {
    /* intentionally ignored */
  }

  // Buscar nome do trabalhador para a descrição
  let workerName = 'Trabalhador'
  try {
    const worker = await pb.collection('workers').getOne<Worker>(input.worker_id)
    workerName = worker.name
  } catch {
    /* intentionally ignored */
  }

  // Definir tipo da transação: se tem projeto vinculado, é investimento de implantação; caso contrário, despesa operacional
  const transactionType = input.project_id ? 'investment' : 'operational_expense'
  const desc = `Diária (${input.days_worked}x): ${workerName}${input.activity_description ? ' - ' + input.activity_description : ''}`

  // 2. Criar lançamento financeiro com origem 'daily_record'
  // financial_link_id: quando a diária nasce do Diário de Campo, o mesmo link
  // agrupa TODOS os lançamentos daquela entrada (diárias + insumos) — origem única.
  const transaction = await pb.collection('financial_transactions').create<FinancialTransaction>({
    company_id: companyId,
    property_id: input.property_id,
    project_id: input.project_id || null,
    category_id: categoryId || null,
    worker_id: input.worker_id,
    daily_record_id: dailyRecord.id,
    financial_link_id: input.financial_link_id || '',
    date: input.date,
    transaction_type: transactionType,
    origin: 'daily_record',
    payment_status: input.payment_status || 'pending',
    amount_cents: totalAmountCents,
    supplier_or_person: workerName,
    description: desc,
    payment_date: input.payment_status === 'paid' ? input.date : '',
    payment_method: 'pix',
    is_active: true,
    created_by: userId,
  })

  return { record: dailyRecord, transaction }
}

/**
 * FINANCIAL TRANSACTIONS (Lançamentos Manuais de Despesas e Investimentos)
 */
export async function listFinancialTransactions(
  companyId: string,
  filterStr?: string,
): Promise<FinancialTransaction[]> {
  let filter = `company_id = "${companyId}" && is_active = true`
  if (filterStr) {
    filter += ` && (${filterStr})`
  }

  return await pb.collection('financial_transactions').getFullList<FinancialTransaction>({
    filter,
    expand: 'property_id,project_id,category_id,worker_id,daily_record_id',
    sort: '-date,-created',
  })
}

export async function createManualFinancialTransaction(
  companyId: string,
  data: {
    property_id: string
    project_id?: string
    category_id?: string
    transaction_type: 'operational_expense' | 'investment' | 'revenue'
    date: string
    amount_cents: number
    payment_status: 'pending' | 'paid'
    description: string
    supplier_or_person?: string
    payment_date?: string
    payment_method?: FinancialTransaction['payment_method']
    notes?: string
  },
): Promise<FinancialTransaction> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  return await pb.collection('financial_transactions').create<FinancialTransaction>({
    ...data,
    company_id: companyId,
    project_id: data.project_id || null,
    category_id: data.category_id || null,
    origin: 'manual',
    is_active: true,
    created_by: userId,
  })
}

export async function markTransactionPaid(
  transactionId: string,
  paymentDate?: string,
  paymentMethod?: FinancialTransaction['payment_method'],
): Promise<FinancialTransaction> {
  const today = paymentDate || new Date().toISOString().slice(0, 10)
  return await pb.collection('financial_transactions').update<FinancialTransaction>(transactionId, {
    payment_status: 'paid',
    payment_date: today,
    payment_method: paymentMethod || 'pix',
  })
}

export async function inactivateFinancialTransaction(
  transactionId: string,
  reason?: string,
): Promise<FinancialTransaction> {
  return await pb.collection('financial_transactions').update<FinancialTransaction>(transactionId, {
    is_active: false,
    notes: reason ? `[Inativado: ${reason}]` : '[Inativado pelo usuário]',
  })
}

/**
 * FIELD DIARY (DIÁRIO DE CAMPO)
 */
export async function listFieldDiaryEntries(
  companyId: string,
  filters?: { propertyId?: string; fromDate?: string; toDate?: string },
): Promise<FieldDiaryEntry[]> {
  let filter = `company_id = "${companyId}"`
  if (filters?.propertyId) filter += ` && property_id = "${filters.propertyId}"`
  if (filters?.fromDate) filter += ` && date >= "${filters.fromDate}"`
  if (filters?.toDate) filter += ` && date <= "${filters.toDate}"`

  return await pb.collection('field_diary_entries').getFullList<FieldDiaryEntry>({
    filter,
    expand: 'property_id,project_id,crop_id,created_by',
    sort: '-date,-created',
  })
}

/** URL autenticada de foto privada (precisa de file token, gerado pelo SDK PocketBase). */
export async function getFieldDiaryPhotoUrl(
  entry: FieldDiaryEntry,
  filename: string,
  thumb?: string,
): Promise<string> {
  const token = await pb.files.getToken()
  return pb.files.getURL(entry, filename, { token, thumb })
}

export async function getFieldDiaryAttachmentUrl(
  entry: FieldDiaryEntry,
  filename: string,
): Promise<string> {
  const token = await pb.files.getToken()
  return pb.files.getURL(entry, filename, { token })
}

export interface CreateFieldDiaryEntryInput {
  property_id: string
  project_id?: string
  crop_id?: string
  batch_code?: string
  date: string
  activities: string
  observations?: string
  weather?: string
  photos?: File[]
  attachments?: File[]
}

export async function createFieldDiaryEntry(
  companyId: string,
  input: CreateFieldDiaryEntryInput,
): Promise<FieldDiaryEntry> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  const formData = new FormData()
  formData.append('company_id', companyId)
  formData.append('property_id', input.property_id)
  if (input.project_id) formData.append('project_id', input.project_id)
  if (input.crop_id) formData.append('crop_id', input.crop_id)
  if (input.batch_code) formData.append('batch_code', input.batch_code)
  formData.append('date', input.date)
  formData.append('activities', input.activities)
  if (input.observations) formData.append('observations', input.observations)
  if (input.weather) formData.append('weather', input.weather)
  for (const photo of input.photos ?? []) formData.append('photos', photo)
  for (const att of input.attachments ?? []) formData.append('attachments', att)
  formData.append('created_by', userId)

  return await pb.collection('field_diary_entries').create<FieldDiaryEntry>(formData)
}

export async function updateFieldDiaryEntry(
  entryId: string,
  data: Partial<
    Pick<
      FieldDiaryEntry,
      'project_id' | 'crop_id' | 'batch_code' | 'observations' | 'weather' | 'financial_link_id'
    >
  >,
): Promise<FieldDiaryEntry> {
  return await pb.collection('field_diary_entries').update<FieldDiaryEntry>(entryId, data)
}

export async function deleteFieldDiaryEntryPhoto(
  entryId: string,
  filename: string,
): Promise<FieldDiaryEntry> {
  return await pb.collection('field_diary_entries').update<FieldDiaryEntry>(entryId, {
    'photos-': filename,
  })
}

export async function deleteFieldDiaryEntry(entryId: string): Promise<boolean> {
  return await pb.collection('field_diary_entries').delete(entryId)
}

/**
 * Custos lançados a partir de uma entrada do diário de campo.
 * Reaproveita o fluxo único de diárias (createDailyRecordWithFinancial) para mão de obra
 * e cria lançamentos manuais com origin='field_diary' para os demais tipos.
 */
export async function createFieldDiaryLaborCost(
  companyId: string,
  input: {
    entryId: string
    financialLinkId: string
    workerId: string
    propertyId: string
    projectId?: string
    date: string
    daysWorked: number
    dailyRateCents: number
    activityDescription?: string
  },
): Promise<FinancialTransaction> {
  // Reaproveita o fluxo ÚNICO de diárias: origem 'daily_record' no Financeiro,
  // diária salva em daily_work_records, ambas com o financial_link_id do diário.
  const { transaction } = await createDailyRecordWithFinancial(companyId, {
    worker_id: input.workerId,
    property_id: input.propertyId,
    project_id: input.projectId,
    date: input.date,
    days_worked: input.daysWorked,
    daily_rate_cents: input.dailyRateCents,
    activity_description: input.activityDescription,
    financial_link_id: input.financialLinkId,
  })

  return transaction
}

export async function createFieldDiaryExpense(
  companyId: string,
  input: {
    propertyId: string
    projectId?: string
    categoryId?: string
    costType: Exclude<FieldDiaryCostType, 'labor'>
    financialLinkId?: string
    date: string
    amountCents: number
    description: string
    paid: boolean
  },
): Promise<FinancialTransaction> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Não autenticado')

  const costLabels: Record<FieldDiaryCostType, string> = {
    labor: 'Mão de obra',
    fuel: 'Combustível',
    food: 'Alimentação',
    transport: 'Transporte',
    materials: 'Materiais',
    equipment: 'Equipamentos',
    services: 'Serviços',
    other: 'Outros (diário)',
  }

  return await pb.collection('financial_transactions').create<FinancialTransaction>({
    company_id: companyId,
    property_id: input.propertyId,
    project_id: input.projectId || null,
    category_id: input.categoryId || null,
    daily_record_id: null,
    financial_link_id: input.financialLinkId || '',
    date: input.date,
    transaction_type: input.projectId ? 'investment' : 'operational_expense',
    origin: 'field_diary',
    payment_status: input.paid ? 'paid' : 'pending',
    amount_cents: input.amountCents,
    supplier_or_person: '',
    description: `[Diário] ${costLabels[input.costType]}: ${input.description}`,
    payment_date: input.paid ? input.date : '',
    payment_method: input.paid ? 'pix' : '',
    is_active: true,
    created_by: userId,
  })
}
