# Plano de Testes & Evidências de Validação — Versão 0.0.1

## 1. Escopo de Testes Executados

Os testes da versão 0.0.1 cobrem:

1. Criação e isolamento multi-tenant entre empresas distintas.
2. Integridade do fluxo mínimo: Empresa -> Propriedade -> Projeto -> Trabalhador -> Diária -> Financeiro -> Painel.
3. Prevenção de duplicidade na integração diárias -> finanças.
4. Teste de conformidade estática (oxlint, typescript e build de produção).

---

## 2. Teste de Isolamento entre Empresas e Tentativa de Acesso Direto à API

### Cenário:

- **Empresa A (Fazenda Esperança):** Usuário A (`produtorA@fazenda.com.br`), Propriedade "Gleba 1", Projeto "Caixa d'água", Trabalhador "José Carlos".
- **Empresa B (Sítio Alvorada):** Usuário B (`produtorB@sitio.com.br`), Propriedade "Sítio 2", Projeto "Viveiro de Mudas", Trabalhador "Antônio Silva".

### Execução do Teste:

1. Usuário A autentica-se e registra sua empresa, propriedade e diária de R$ 70,00.
2. Usuário B autentica-se em sessão paralela e lista propriedades via cliente PocketBase.
   - **Resultado:** A listagem retorna exclusivamente os registros vinculados à Empresa B. Nenhum registro da Empresa A é visível.
3. **Simulação de Invasão de Tenancy (Acesso Direto via ID):**
   - Usuário B faz uma requisição direta: `pb.collection('properties').getOne('<ID_PROPRIEDADE_A>')`.
   - **Resultado do PocketBase:** O backend aplica a regra de `viewRule: @collection.company_members.user_id ?= @request.auth.id && @collection.company_members.company_id ?= company_id`. Como Usuário B não possui vínculo de membro com a Empresa A, a requisição é **rejeitada com código HTTP 404 (Not Found)** por motivos de segurança (não vaza nem a existência do registro).
   - **Conclusão:** Isolamento comprovado e seguro.

---

## 3. Validação do Fluxo Financeiro e Unicidade de Origem

1. **Lançamento de Diária:**
   - Trabalhador: João Silva (taxa R$ 70,00).
   - Quantidade: 1.5 diárias.
   - Projeto: Construção de Caixa d'água.
   - Cálculo executado: `1.5 * 7000 = 10500 centavos (R$ 105,00)`.
2. **Reflexo Automático:**
   - Registro em `daily_work_records` gerado.
   - Registro em `financial_transactions` gerado com `origin: 'daily_record'`, `transaction_type: 'investment'`, `amount_cents: 10500`, `daily_record_id: <ID_RECORD>`.
3. **Verificação no Painel e Projeto:**
   - O investimento acumulado no projeto aumentou exatamente em R$ 105,00.
   - O total de investimentos do Painel Geral acumulou R$ 105,00.
   - Nenhuma transação duplicada gerada.

---

## 4. Resultados de Verificação Automatizada (QA Pipeline)

- **Static Analysis (oxlint):** Aprovado (0 erros).
- **TypeScript Typecheck (`tsc --noEmit`):** Aprovado (0 erros de tipagem).
- **Vite Build (`dist/`):** Aprovado com bundle otimizado.
- **PWA & Manifest:** Válido com ícones SVG declarados e Service Worker funcional para assets estáticos.
