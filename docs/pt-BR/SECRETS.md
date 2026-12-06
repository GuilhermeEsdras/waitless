# Waitless: senhas, registros DNS e onde vai cada um

[English](../en/SECRETS.md)

**Regra:** uma senha fica em exatamente dois lugares: no serviço que a usa (Render ou Vercel) e
no `.env` do notebook do dono, que está no `.gitignore`. Nunca no Git, num chat, no Notion, numa
issue ou num print. O `.env.example` só tem valores falsos.

## Onde vai cada valor

| Variável | É secreta? | Onde é criada | `.env` local | Render (`waitless-api`) | Vercel (`waitless-web`) |
|---|---|---|---|---|---|
| `SPRING_DATASOURCE_URL` | sim | Aiven, `waitless-pg-db` | sim | sim | |
| `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | sim | Aiven, `waitless-pg-db` | sim | sim | |
| `KAFKA_BOOTSTRAP_SERVERS` | não | Aiven, `waitless-kafka` | sim | sim | |
| `KAFKA_USERNAME`, `KAFKA_PASSWORD` | sim | Aiven, `waitless-kafka` | sim | sim | |
| `KAFKA_CA_PEM` | não (certificado público) | Aiven, `waitless-kafka` | arquivo `.secrets/aiven-ca.pem` | sim, o texto PEM inteiro | |
| `SCHEMA_REGISTRY_URL` | não | Aiven, `waitless-kafka` (aba Schema Registry) | sim | sim | |
| `SCHEMA_REGISTRY_USER_INFO` | sim | `KAFKA_USERNAME:KAFKA_PASSWORD` | sim | sim | |
| `TOKEN_PEPPER` | sim | `openssl rand -hex 32` | sim | sim | |
| `WEB_ORIGINS` | não | os endereços da web | opcional | sim | |
| `SPRING_PROFILES_ACTIVE` | não | sempre `prod` no Render | | sim | |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | o secret, sim | Google Cloud, `waitless-esdras` | sim | sim (usado a partir da Fase 3) | |
| `RESEND_API_KEY` | sim | Resend | sim | sim (usado a partir da Fase 3) | |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | a privada, sim | `npx web-push generate-vapid-keys` | sim | sim (Fase 4) | só a pública (Fase 4) |
| `NEXT_PUBLIC_API_URL` | não | o endereço da API | `apps/web/.env.local` | | sim |

## Mandar as senhas para o Render sem redigitar

1. Preencha o `.env` a partir do `.env.example`.
2. Rode `scripts/render-env.sh`. Ele grava `.secrets/render.env` (no `.gitignore`) com as
   variáveis secretas e mostra só os nomes.
3. Render > `waitless-api` > **Environment** > **Add from .env** > cole o conteúdo do arquivo >
   **Save, rebuild and deploy**.

Os valores públicos (`SPRING_PROFILES_ACTIVE`, `KAFKA_BOOTSTRAP_SERVERS`, `SCHEMA_REGISTRY_URL`,
`KAFKA_CA_PEM`, `WEB_ORIGINS`) já estão no serviço.

## Criar ou trocar cada senha

Troque uma senha na hora se ela aparecer num chat, num documento ou num commit.

### Senha do PostgreSQL no Aiven

1. <https://console.aiven.io> > projeto `waitless` > `waitless-pg-db` > **Users**.
2. Ao lado de `avnadmin`, **Reset password** (ou o menu de três pontos > Reset). Copie a nova.
3. Atualize `SPRING_DATASOURCE_PASSWORD` no `.env` e no Render. A URL e o usuário não mudam.

### Senha do Kafka e do Schema Registry no Aiven

1. `waitless-kafka` > **Users** > `avnadmin` > **Reset password**.
2. Atualize `KAFKA_PASSWORD` e `SCHEMA_REGISTRY_USER_INFO` (`avnadmin:<nova senha>`) no `.env`
   e no Render. O Schema Registry (Karapace) usa o mesmo usuário.
3. O certificado CA não muda.

### Client secret do Google OAuth

1. <https://console.cloud.google.com> > projeto `waitless-esdras` > **Google Auth Platform** >
   **Clients** > `waitless-login`.
2. **Add secret**, copie, depois **apague** o secret antigo (ou desative primeiro e apague depois).
3. Atualize `GOOGLE_CLIENT_SECRET` no `.env` e no Render.
4. Nunca deixe o JSON do client num lugar compartilhado. Se deixou, apague essa cópia.

URIs de redirecionamento já cadastradas: `http://localhost:8080/login/oauth2/code/google` e
`https://waitless-api.esdras.tech/login/oauth2/code/google`.

### Token pepper

`openssl rand -hex 32`. Gere uma vez só. Trocar depois do lançamento faz as repetições de pedido
de senha deixarem de bater com o primeiro pedido, então só troque se vazar.

### Chave de API do Resend (depois de verificar o domínio)

1. <https://resend.com/api-keys> > **Create API key**.
2. Nome `waitless-render`, permissão **Sending access**, domínio `mail.esdras.tech`.
3. A chave aparece uma vez só. Coloque direto no Render e no `.env` como `RESEND_API_KEY`.

## Registros DNS na Hostinger

hPanel > **Domínios** > `esdras.tech` > **DNS / Nameservers** > **Registros DNS**. Para cada
registro escolha o tipo, digite o **Nome** sem o `.esdras.tech`, preencha **Aponta para** ou
**Conteúdo**, deixe o TTL padrão e clique em **Adicionar registro**.

**Não mexa em nada que já existe.** Os registros de e-mail do Google Workspace e os da Vercel
para os outros sites estão lá.

### Domínio da API (`waitless-api.esdras.tech`)

1. Render > `waitless-api` > **Settings** > **Custom Domains** > **Add custom domain** >
   `waitless-api.esdras.tech`. O Render mostra o destino.
2. Na Hostinger: tipo `CNAME`, nome `waitless-api`, aponta para `waitless-api-m6t2.onrender.com`.
3. Volte ao Render e clique em **Verify**. O certificado TLS sai em poucos minutos.
4. Depois troque o `NEXT_PUBLIC_API_URL` da Vercel para `https://waitless-api.esdras.tech` e faça
   o redeploy.

### Domínio de e-mail (`mail.esdras.tech`, Resend)

| Tipo | Nome | Conteúdo | Prioridade |
|---|---|---|---|
| TXT | `resend._domainkey.mail` | o valor `p=...` em Resend > Domains > `mail.esdras.tech` | |
| MX | `send.mail` | `feedback-smtp.sa-east-1.amazonses.com` | 10 |
| TXT | `send.mail` | `v=spf1 include:amazonses.com ~all` | |
| CNAME | `rsend.mail` | `send.forge.rmta.net` | |

Depois, Resend > Domains > `mail.esdras.tech` > **Verify DNS records**. Pode levar de minutos a
algumas horas.

### Domínio da web (`lab.esdras.tech/waitless`)

O `lab.esdras.tech` já aponta para o projeto Lab na Vercel. Adicione lá um rewrite de
`/waitless/:path*` para `https://waitless-esdras.vercel.app/waitless/:path*`. Nenhum registro
DNS novo. O `https://lab.esdras.tech` já está no `WEB_ORIGINS`.

## Outros painéis

| Onde | Configuração |
|---|---|
| Render > `waitless-api` > Settings > **Health Check Path** | `/actuator/health` |
| [cron-job.org](https://console.cron-job.org) > `waitless-keepalive` | `GET https://waitless-api.esdras.tech/actuator/health` (ou o endereço `onrender.com` até o domínio funcionar), a cada 10 minutos, avisar em falha, **ativado** |
| GitHub > repositório > Settings > Secrets | Nada: o CI roda os testes com Testcontainers |
