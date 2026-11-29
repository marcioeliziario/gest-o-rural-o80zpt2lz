# Políticas de Segurança & Controle de Acesso — Gestão Rural

## 1. Princípio do Menor Privilégio e Isolamento de Dados

Nenhum dado é compartilhado entre empresas no Gestão Rural. O isolamento é aplicado na camada de banco de dados através das regras de acesso do PocketBase (Row-Level Security), não dependendo apenas de filtros na interface React.

### Expressão RLS Padrão para Coleções Vinculadas à Empresa:

```sql
@request.auth.id != '' &&
@collection.company_members.user_id ?= @request.auth.id &&
@collection.company_members.company_id ?= company_id
```

Essa cláusula garante que:

1. Usuários anônimos têm acesso rejeitado imediatamente (`@request.auth.id != ''`).
2. O usuário autenticado deve possuir um registro correspondente na tabela `company_members` para o mesmo `company_id` da linha consultada.
3. Se um usuário autenticado da Empresa A enviar uma requisição direta à API solicitando o registro `ID_XYZ` da Empresa B, o PocketBase retorna `404 Not Found` ou `403 Forbidden`.

---

## 2. Matriz de Perfis de Acesso (RBAC)

| Perfil                       | Descrição                                | Criar Entidades | Editar Entidades | Excluir / Inativar | Gerenciar Membros |
| ---------------------------- | ---------------------------------------- | :-------------: | :--------------: | :----------------: | :---------------: |
| **Proprietário (`owner`)**   | Produtor rural titular / Dono do negócio |       Sim       |       Sim        |        Sim         |        Sim        |
| **Administrador (`admin`)**  | Gestor financeiro e administrativo       |       Sim       |       Sim        |        Sim         |        Sim        |
| **Gerente (`manager`)**      | Responsável por obras, equipes e compras |       Sim       |       Sim        |        Não         |        Não        |
| **Operador (`operator`)**    | Apontador de campo / Lançador de diárias |       Sim       |       Sim        |        Não         |        Não        |
| **Consultor (`consultant`)** | Engenheiro agrônomo / Auditor técnico    |       Não       |       Não        |        Não         |   Não (Leitura)   |

---

## 3. Prevenção de Duplicidade Financeira

A integração entre o registro de diárias e o módulo financeiro utiliza chave relacional estrita:

- Toda diária cria um registro em `financial_transactions` com `origin = 'daily_record'` e `daily_record_id = <ID_DIARIA>`.
- O formulário de despesa manual impede que o usuário recrie lançamentos atrelados a diárias.
- Inativações ou exclusões em cascata mantêm integridade referencial.

---

## 4. Preservação de Histórico e Auditoria

- **Inativação Segura:** Registros financeiros e de propriedades não são deletados fisicamente pelo usuário comum, utilizando a flag `is_active = false`.
- **Trilha de Auditoria (`audit_logs`):** Operações críticas são registradas com autoria (`created_by`) e timestamp inviolável (`updateRule: null`, `deleteRule: null`).
