# Waitless: rodar localmente e testar em vários dispositivos

[English](../en/LOCAL-DEV.md)

Tudo roda na sua máquina com containers. Para desenvolver localmente não precisa de conta na
nuvem nem de nenhuma senha.

## 1. Instale as ferramentas (uma vez)

| Ferramenta | macOS | Para quê |
|---|---|---|
| Container runtime | `brew install --cask orbstack` (ou Docker Desktop, Colima) | PostgreSQL, Kafka e Schema Registry, Testcontainers |
| [mise](https://mise.jdx.dev) | `brew install mise` | Instala as versões exatas de JDK, Node e Go do `.mise.toml` |
| JDK 25, Node 24 e Go 1.26 | `mise install` dentro do repositório | API e web (handlers `route.go`) |
| pnpm | `corepack enable` | Gerenciador de pacotes da web (versão fixada em `apps/web/package.json`) |

O Gradle vem com o repositório (`./gradlew`), não precisa instalar.

```bash
git clone https://github.com/GuilhermeEsdras/waitless.git
cd waitless
mise install
corepack enable
(cd apps/web && corepack prepare --activate)   # usa o pnpm fixado a partir de qualquer pasta
```

## 2. Arquivos para criar à mão

Para rodar localmente: **nenhum**. Toda configuração tem um padrão local.

| Arquivo | Quando precisa | Como |
|---|---|---|
| `apps/web/.env.local` | Só se a API não estiver em `http://localhost:8080` | Copie `apps/web/.env.example` |
| `.env` (raiz do repositório) | Só para rodar a API contra os serviços na nuvem | Copie `.env.example` e preencha com os seus valores |
| `.secrets/aiven-ca.pem` | Mesmo caso acima | Console do Aiven > `waitless-kafka` > Overview > CA certificate > Download |

Os três estão no `.gitignore`. O `apps/web/app/tokens.css` é gerado a partir de
`design/tokens.json` a cada `dev` e `build`; não edite.

## 3. Suba tudo

Três terminais, na raiz do repositório:

```bash
# 1. PostgreSQL, Kafka, Schema Registry e Mailpit (adicione lgtm para o Grafana)
docker compose -f infra/compose.yaml up -d postgres kafka schema-registry mailpit

# 2. API em http://localhost:8080 (a primeira vez baixa as dependências, uns 2 minutos)
./gradlew :apps:api:bootRun

# 3. Web em http://localhost:3000/waitless
pnpm --dir apps/web install
pnpm --dir apps/web dev
```

Teste a API: `curl http://localhost:8080/actuator/health` responde `{"status":"UP"}`.

A API cria uma fila de demonstração, **DEMO42**, atendida por um robô que chama uma senha a cada
40 segundos. Abra <http://localhost:3000/waitless/join/DEMO42> para testar na hora.

## 4. Teste num computador só

1. Abra <http://localhost:3000/waitless/new>, digite um nome e crie a fila.
2. A página mostra três coisas. Guarde:
   - o **QR Code** e o link de entrada, para os clientes;
   - o **link do atendente** (`/console/CODIGO#key=...`). A chave depois do `#` é a única senha
     de atendente e nunca chega aos logs do servidor. Quem tiver esse link controla a fila.
   - o **link da TV** (`/display/CODIGO`).
3. Abra o link do atendente numa janela, o da TV em outra e o de entrada numa janela anônima.
4. Pegue uma senha, aperte **Chamar próximo** no painel e veja a senha e a TV mudarem.

Para entrar na conta, abra <http://localhost:3000/waitless/signin> e peça um link. Localmente o
e-mail chega no Mailpit em <http://localhost:8025>; abra e clique no link. Você cai em
<http://localhost:3000/waitless/app>: digite o nome do negócio e toque em **Abrir meu lugar**. As
filas que você criou em `/new` no mesmo navegador aparecem ali, prontas para entrar no negócio.
Convites enviados em **Equipe** também chegam no Mailpit; abra o link numa janela anônima para
entrar como essa pessoa.
O botão do Google só aparece quando `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` estão definidos.

## 5. Teste com dois ou mais dispositivos

### Opção A: o site no ar (mais fácil, qualquer rede)

Use o app publicado em **<https://lab.esdras.tech/waitless>**. A API sobe sob
demanda, então o primeiro acesso depois de um tempo parado pode levar cerca de um minuto.

| Dispositivo | Papel | Abra |
|---|---|---|
| Notebook | Guichê 1 | Crie uma fila em `/new` e abra o link do atendente |
| Segundo notebook, tablet ou celular | Guichê 2 | O mesmo link do atendente (mande para você mesmo) |
| TV, monitor ou um terceiro navegador | Painel | `/display`, em tela cheia (F11); digite o código dela na aba **TVs** do painel |
| Dois ou mais celulares | Clientes | Leiam o QR Code na tela do notebook |

### Opção B: sua rede local

Todos os dispositivos precisam estar no mesmo Wi-Fi do computador. O celular não enxerga o
`localhost` do computador, então a web e a API usam o endereço do computador na rede:

```bash
IP=$(ipconfig getifaddr en0)    # macOS; no Linux: hostname -I | cut -d' ' -f1
echo "$IP"

# Terminal 2: API aceitando a web pelo endereço da rede
WEB_ORIGINS="http://$IP:3000,http://localhost:3000" ./gradlew :apps:api:bootRun

# Terminal 3: web ouvindo em todas as interfaces e chamando a API pelo IP
NEXT_PUBLIC_API_URL="http://$IP:8080" WAITLESS_DEV_HOSTS="$IP" pnpm --dir apps/web dev -H 0.0.0.0
```

Depois, **no computador também**, abra `http://<IP>:3000/waitless/new` e crie a fila por lá: o
QR Code usa o endereço do navegador, então uma fila criada em `localhost` gera um link que o
celular não abre. Se o macOS perguntar se Java e Node podem aceitar conexões, permita.

Um endereço local em `http` não é um contexto seguro, então o celular pode bloquear a vibração e
a tela sempre acesa. Para testar essas duas, use a opção A.

### O que conferir

| Cenário | Esperado |
|---|---|
| Dois celulares pegam senha no mesmo instante | Números diferentes, sem buraco |
| Um celular repete o pedido (recarregar, toque duplo, rede ruim) | A mesma senha, não uma nova |
| **Chamar próximo** no painel | O celular mostra "sua vez", vibra e toca; a TV muda em cerca de um segundo |
| Dois atendentes apertam **Chamar próximo** juntos | Cada um chama uma senha diferente |
| Bloqueie o celular por um minuto e desbloqueie | A página da senha se atualiza sozinha |
| Modo avião liga e desliga | A página reconecta e mostra o estado atual |
| O cliente toca **Sair da fila** | O painel e a TV tiram a senha |
| Chamar de novo, atendido, ausente, pausar, encerrar no painel | Todas as telas refletem |
| Troque o idioma (canto superior direito) | Todos os textos mudam entre inglês e português |

## 6. Testes e verificações

```bash
./gradlew :apps:api:spotlessApply         # formata Java e Kotlin (spotlessCheck só verifica)
./gradlew :apps:api:test                  # testes unitários, ArchUnit, Modulith e Testcontainers
pnpm --dir apps/web format                # Prettier (format:check só verifica)
pnpm --dir apps/web lint                  # Oxlint: bugs, React, acessibilidade, Next.js
pnpm --dir apps/web lint:contract         # Redocly em contracts/openapi
pnpm --dir apps/web lint:unused           # Knip: arquivos, exports e dependências sem uso
pnpm --dir apps/web check:messages        # toda chave de mensagem existe em en e pt-BR
pnpm --dir apps/web typecheck
pnpm --dir apps/web test                  # Vitest: testes de unidade e cada história nos dois idiomas e temas
pnpm --dir apps/web design-system         # Storybook -> http://localhost:6006
pnpm --dir apps/web cover                 # novas imagens de capa, com o design-system rodando
pnpm --dir apps/web build
pnpm --dir apps/web test:e2e              # Playwright: equipe, TV e dois celulares, e o login, na stack real
```

O `pnpm install` também instala os git hooks ([`lefthook.yml`](../../lefthook.yml)): o commit formata e analisa
os arquivos em stage e confere a mensagem; o push roda os tipos, os testes de unidade e a busca por código sem
uso. Para pular uma vez, use `LEFTHOOK=0`.

Os testes da API sobem os próprios containers de PostgreSQL e Kafka, então o container runtime
precisa estar ligado. O teste de ponta a ponta precisa do `scripts/up.sh` antes; ele reaproveita
uma API ou web que já estejam rodando nas portas 8080 e 3000 e, se não estiverem, sobe as duas.
Na primeira vez, instale o navegador com `pnpm --dir apps/web exec playwright install chromium`.

Para acompanhar um clique pelo sistema inteiro, suba o Grafana e rode a API com o agente de tracing:

```bash
docker compose -f infra/compose.yaml up -d lgtm
./gradlew :apps:api:bootRun -Ptracing     # depois http://localhost:3001 > Explore > Tempo
```

Os testes de carga ficam em [`load/`](../../load/README.md).

## 7. Parar e limpar

```bash
docker compose -f infra/compose.yaml down      # para, mantém os dados
docker compose -f infra/compose.yaml down -v   # para e apaga o banco local
```

Para liberar espaço em disco quando o projeto ficar parado, veja
[Liberar espaço](#8-liberar-espaço-em-disco).

## 8. Liberar espaço em disco

| Script | O que faz | Para voltar |
|---|---|---|
| `scripts/sleep.sh` | Para os containers locais e o daemon do Gradle. Não apaga nada. | Seção 3 |
| `scripts/clean.sh` | Também apaga o que se gera de novo: builds, `node_modules`, `.next`, caches do Gradle e do Next deste projeto, volumes e imagens Docker do compose. Pede confirmação. | `mise install`, depois a seção 3 (a primeira execução baixa tudo de novo) |
| `scripts/clean.sh --deep` | Além disso, os caches globais de Gradle e pnpm, e as imagens Docker do Testcontainers. Atinge outros projetos que usam as mesmas ferramentas. | Idem, mais demorado |

Nada do código, do `.env` ou do `.secrets/` é apagado.

## 9. Quando algo falha

| Sintoma | Solução |
|---|---|
| `Cannot find a Java installation ... languageVersion=25` | Rode `mise install` no repositório e abra um terminal novo |
| `Port 5432/9092/8080 is already in use` | Outro PostgreSQL, Kafka ou app está rodando: pare-o, ou use `docker ps` para achar |
| O console do navegador mostra erro de CORS | Inclua o endereço da web em `WEB_ORIGINS` ao subir a API |
| A página carrega mas toda ação falha | A API está parada ou `NEXT_PUBLIC_API_URL` aponta para o lugar errado |
| O celular não abre a página na opção B | Mesmo Wi-Fi? Firewall liberado? Usou o IP e não `localhost`? |
| A API mostra `Connection to node -1 could not be established` | O Kafka não está rodando: `docker compose -f infra/compose.yaml up -d kafka` |
