# Guia de Implantação e Operação — Gestão Rural

## 1. Hospedagem do Frontend

### Opção Recomendada: Cloudflare Pages / Vercel

1. Conectar o repositório privado Git.
2. Definir os comandos de build:
   - **Framework Preset:** Vite
   - **Build command:** `pnpm build`
   - **Output directory:** `dist`
   - **Node.js Version:** `>= 18.0.0`
3. Definir as Variáveis de Ambiente:
   - `VITE_POCKETBASE_URL`: URL HTTPS da instância do PocketBase (ex: `https://api.gestaorural.mjdigital.com.br`).

---

## 2. Hospedagem do Backend PocketBase

### Em VPS Própria (Ubuntu 22.04 / Debian 12):

1. Baixar o binário oficial do PocketBase:
   ```bash
   wget https://github.com/pocketbase/pocketbase/releases/download/v0.25.0/pocketbase_0.25.0_linux_amd64.zip
   unzip pocketbase_0.25.0_linux_amd64.zip
   ```
2. Clonar as migrações contidas em `pocketbase/migrations/` para o diretório `pb_migrations/` do servidor.
3. Configurar serviço Systemd (`/etc/systemd/system/pocketbase.service`):

   ```ini
   [Unit]
   Description=PocketBase Gestao Rural
   After=network.target

   [Service]
   User=www-data
   Group=www-data
   WorkingDirectory=/var/www/gestao-rural-backend
   ExecStart=/var/www/gestao-rural-backend/pocketbase serve --http=127.0.0.1:8090
   Restart=always

   [Install]
   WantedBy=multi-user.target
   ```

4. Configurar Nginx / Caddy com certificado SSL automático via Let's Encrypt.

---

## 3. Estratégia de Backup e Recuperação

1. **Banco SQLite:** O PocketBase armazena todos os registros no arquivo `pb_data/data.db`.
2. **Rotina de Backup:**
   - Executar snapshot diário com backup automático do diretório `pb_data/`.
   - Armazenar backups criptografados em bucket S3 ou Cloudflare R2 com retenção de 30 dias.
