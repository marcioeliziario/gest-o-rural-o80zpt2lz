# Arquitetura do Sistema — Gestão Rural (MJ Digital)

## 1. Princípios Arquiteturais

A plataforma foi desenhada segundo os princípios de **Clean Architecture**, **Modularidade**, **Multi-tenancy com isolamento compulsório** e **Preparação para Execução Independente**.

```
[ Navegador / PWA ]
        │
   (UI Layer - React Components & Pages)
        │
   (Context / State - AuthContext & ThemeProvider)
        │
   (Business & Data Layer - src/services/dataService.ts, src/lib/money.ts, src/lib/permissions.ts)
        │
   (Persistence Layer - PocketBase Client & JS Migrations)
        │
[ PocketBase Backend (RLS Rules & Collections) ]
```

---

## 2. Camadas do Frontend

1. **Camada de Apresentação (`src/pages`, `src/components`):**
   - Interfaces limpas, fontes legíveis no campo e contraste WCAG AA.
   - Navegação lateral desktop com submenus expansíveis e barra inferior mobile com atalhos de toque.
   - Componentes visuais desacoplados de regras pesadas de banco.

2. **Camada de Regras de Negócio e Serviços (`src/services`, `src/lib`):**
   - `dataService.ts`: Centraliza as chamadas de CRUD, vinculações atômicas de diárias ao financeiro e auditoria.
   - `money.ts`: Encapsula a manipulação de valores em centavos (`amount_cents`), prevenindo distorções por ponto flutuante.
   - `permissions.ts`: Define a matriz de permissões (`PermissionMatrix`) para cada perfil de usuário.

3. **Camada de Persistência e Cliente (`src/lib/pocketbase`):**
   - Singleton do cliente PocketBase com token JWT e auto-refresh em `localStorage`.

---

## 3. Preparação para Execução Independente do GoSkip

O projeto foi intencionalmente arquitetado para rodar em qualquer infraestrutura sem aprisionamento tecnológico:

1. **Repositório Git Privado (GitHub/GitLab):**
   - O código utiliza padrões estritos de Vite + TypeScript. Todo o código sob `src/` e `pocketbase/migrations/` é versionado e portável.
2. **Build Independente:**
   - O comando `pnpm build` compila o frontend estático para a pasta `dist/` sem necessidade de tooling proprietário.
3. **Hospedagem Frontend (Cloudflare Pages / Vercel / Netlify):**
   - Basta configurar `VITE_POCKETBASE_URL` apontando para a instância do PocketBase e apontar a raiz de build para `dist/`.
4. **Backend PocketBase Dedicado:**
   - As migrações contidas em `pocketbase/migrations/*.js` são scripts padrão do PocketBase (`migrate((app) => ...)`), podendo ser executadas em qualquer binário oficial do PocketBase em VPS Linux (DigitalOcean, AWS, Fly.io ou Hetzner).

---

## 4. Dependências Atuais do GoSkip e Plano de Transição

| Componente          | Situação na 0.0.1                         | Como desacoplar para hospedagem autônoma                                   |
| ------------------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| PocketBase Host     | Instância gerenciada no GoSkip            | Subir binário oficial PocketBase em VPS e configurar `VITE_POCKETBASE_URL` |
| Migrations          | JS migrations em `pocketbase/migrations/` | Compatibilidade 100% nativa com o CLI do PocketBase oficial                |
| PWA & Static Assets | Servidos pelo Vite                        | Servidos diretamente pelo Cloudflare Pages                                 |
