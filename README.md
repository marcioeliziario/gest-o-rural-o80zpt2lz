# Gestão Rural | MJ Digital
> **"Do plantio à comercialização"**

Versão 0.0.1 — Plataforma modular de gestão rural para administração de propriedades, investimentos em infraestrutura, atividades agrícolas, mão de obra e finanças.

---

## 🌾 1. Visão Geral
A plataforma **Gestão Rural** foi concebida para atender produtores rurais desde os investimentos iniciais de implantação (obras, abertura de áreas, poços, caixas d'água, viveiros de mudas e sistemas de irrigação) até a comercialização final da safra.

Na versão **0.0.1**, o sistema garante governança financeira mesmo quando não há receitas durante meses ou anos, operando estritamente com **dados reais** cadastrados pelos usuários, sem dados demonstrativos fictícios em contas reais.

---

## 🎨 2. Identidade Visual Oficial
- **Verde Floresta:** `#245C38` (Primária, autoridade e preservação ambiental)
- **Verde Cultivo:** `#7D9B59` (Crescimento vegetal e vitalidade no campo)
- **Terra:** `#987454` (Solo fértil, preparo de terra e solidez)
- **Areia:** `#F5F3EB` (Base suave, luz natural e legibilidade rural)

---

## 🚀 3. Funcionalidades da Versão 0.0.1

### A. Estrutura Multiempresa & Governança de Acesso
- Múltiplas empresas por usuário e múltiplos usuários por empresa via tabela associativa de memberships.
- Perfis de acesso configurados:
  - **Proprietário (`owner`):** Acesso irrestrito e gestão institucional.
  - **Administrador (`admin`):** Gestão de membros, parâmetros e finanças.
  - **Gerente (`manager`):** Lançamento e edição de diárias, projetos e despesas.
  - **Operador (`operator`):** Lançamento de campo; sem permissão de exclusão.
  - **Consultor (`consultant`):** Acesso estritamente somente leitura para auditoria técnica.
- Isolamento compulsório no banco de dados (PocketBase Row-Level Security).

### B. Propriedades & Culturas
- Cadastro completo de propriedades rurais (área total, área produtiva, reserva legal/preservação e localização geográfica).
- Cadastro de culturas perenes, anuais, semiperenes e consorciadas (SAF).
- Sugestões agroflorestais rápidas no onboarding: *Cumaru*, *Castanha-do-pará*, *Açaí*, *Café* e *Cacau*.

### C. Implantação & Obras
- Cadastro de projetos de infraestrutura: obras civis, caixas d'água, viveiros de mudas, abertura de área e plantio.
- Acompanhamento físico-financeiro: **Orçamento Previsto × Custo Realizado Acumulado**.
- Permite registros retroativos em projetos concluídos preservando rastreabilidade.

### D. Gestão de Pessoas & Diárias com Origem Única
- Cadastro de trabalhadores fixos e eventuais (diaristas).
- Valor de diária de referência configurável por empresa (default: **R$ 70,00**, nunca fixo no código).
- Lançamento individual e coletivo (equipes/frentes de serviço).
- **Única Origem de Dados Financeiros:** Todo registro de diária gera automaticamente o lançamento financeiro correspondente (`origin = 'daily_record'`), impedindo dupla contabilidade.

### E. Financeiro & Centros de Custo
- Lançamentos categorizados como despesa operacional ou investimento de implantação.
- Distinção clara entre contas a pagar (pendentes) e pagas.
- Armazenamento monetário rigoroso em **centavos inteiros** eliminando erros de arredondamento.
- Inativação segura em vez de exclusão física destrutiva.

### F. Painel Gerencial em Tempo Real
- Totalmente baseado em dados reais (investimentos acumulados, despesas de custeio, contas a pagar, valores pagos e status de obras).
- Estado explicativo quando não houver receitas registradas.

### G. PWA Instalável
- Web App Manifest configurado, ícones SVG otimizados e Service Worker para cache de assets estáticos.

---

## 🛠️ 4. Tecnologias Utilizadas
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons.
- **UI Kit:** Primitives shadcn/ui com acessibilidade WAI-ARIA.
- **Backend / Database:** PocketBase (Skip Cloud) com Migrations versionadas em JS.
- **Tema:** Suporte completo aos modos Claro e Escuro (`next-themes`).

---

## 📦 5. Instalação e Execução Local

```bash
# Instalar dependências
pnpm install

# Iniciar servidor de desenvolvimento
pnpm dev

# Typecheck e Build de produção
pnpm build
```

---

## 📄 6. Documentação Complementar
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Camadas, regras e preparação independente
- [DATA_MODEL.md](./DATA_MODEL.md) — Schema do PocketBase, coleções e índices
- [SECURITY.md](./SECURITY.md) — Matriz de permissões e isolamento multi-tenant
- [TESTING.md](./TESTING.md) — Casos de teste, evidências e validação de isolamento
- [ROADMAP.md](./ROADMAP.md) — Planejamento para versão 0.0.2 e versões futuras
- [CHANGELOG.md](./CHANGELOG.md) — Histórico de alterações da versão 0.0.1
- [DEPLOYMENT.md](./DEPLOYMENT.md) — CI/CD, Cloudflare Pages e hospedagem autônoma
