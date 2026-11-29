# Roadmap de Evolução — Gestão Rural (MJ Digital)

## Versão 0.0.6 (Atual — Concluída)

- [x] **Diário de Campo Fotográfico (entregue):** página real em `/diario-campo` com listagem por data e propriedade, filtros por período ("de"/"até"), formulário mobile-friendly com datas retroativas, galeria de fotos privadas com visualização ampliada (lightbox) e custos lançados no diário (diárias, combustível, alimentação, transporte, materiais, equipamentos, serviços e outros), todos agrupados por `financial_link_id` no Financeiro — origem única (`daily_record` para diárias, `field_diary` para os demais).

---

## Versão 0.0.1 (Concluída)

- [x] Fundação completa em React + TypeScript + Vite + Tailwind.
- [x] Identidade visual oficial: Verde floresta, Verde cultivo, Terra e Areia.
- [x] Logotipo, favicon e PWA instalável com Service Worker.
- [x] Estrutura multiempresa com memberships e matriz de 5 perfis (Owner, Admin, Manager, Operator, Consultant).
- [x] Isolamento compulsório no backend (PocketBase RLS rules).
- [x] Cadastro de empresas e propriedades rurais.
- [x] Cadastro de culturas com 5 sugestões agroflorestais (Cumaru, Castanha-do-pará, Açaí, Café, Cacau).
- [x] Cadastro e acompanhamento físico-financeiro de projetos e obras (Orçado vs Realizado).
- [x] Cadastro de trabalhadores com valor padrão configurável de diárias (R$ 70,00 referência).
- [x] Registro individual e coletivo de diárias.
- [x] Integração diárias -> financeiro com única origem de dados (impossibilidade de duplicidade).
- [x] Lançamento manual de despesas operacionais e investimentos em centavos inteiros.
- [x] Painel gerencial estritamente baseado em dados reais cadastrados (sem dados demonstrativos fictícios).
- [x] Rotas e navegação para módulos futuros identificados como planejados.

---

## Proposta para a Versão 0.0.2 (Próxima Etapa)

- [x] **Diário de Campo Fotográfico:** Entregue na versão 0.0.6.
- [ ] **Talhões e Subdivisão de Áreas:** Cadastro de talhões dentro das propriedades com cálculo de densidade de mudas (hoje o diário usa `batch_code` texto até a coleção `field_parcels` existir).
- [ ] **Exportação de Relatórios:** Geração de balanços em PDF e planilhas CSV das diárias e despesas.
- [ ] **Módulo de Insumos & Combustíveis:** Controle de estoque simples para combustível de motores, óleo 2T e insumos.
- [ ] **Anexos em Lançamentos Financeiros:** Upload de recibos e notas fiscais nos lançamentos.

---

## Versão 0.1.0 e Posteriores

- [ ] **Gestão Rural IA:** Assistente com processamento de recibos e transcrição de áudios de campo com aprovação do usuário.
- [ ] **Integração WhatsApp:** Alertas de vencimento e confirmações operacionais.
- [ ] **Módulo Comercial:** Vendas, contratos futuros de safra e controle de clientes/compradores.
- [ ] **Operação Offline Estendida:** Sincronização em segundo plano via IndexedDB para áreas rurais sem sinal de celular.
