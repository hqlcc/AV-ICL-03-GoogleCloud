# API de Finanças Pessoais — AV-ICL-03 (Google Cloud)

API REST em **Node.js + Express** para registrar e consultar receitas e despesas, com dados no **Firebase Firestore**, análises inteligentes com o **Google Gemini** e publicação no **Google Cloud Run**.

## 🚀 API publicada (Cloud Run)

**URL base:** https://api-financas-356863425046.southamerica-east1.run.app

| O que testar | Como |
|---|---|
| Lista de endpoints | abra no navegador: [`/`](https://api-financas-356863425046.southamerica-east1.run.app/) |
| Integração com o Gemini | abra no navegador: [`/api/ia/teste`](https://api-financas-356863425046.southamerica-east1.run.app/api/ia/teste) |
| Saldo / resumo / categorias | [`/api/financeiro/saldo`](https://api-financas-356863425046.southamerica-east1.run.app/api/financeiro/saldo) · [`/api/financeiro/resumo`](https://api-financas-356863425046.southamerica-east1.run.app/api/financeiro/resumo) · [`/api/financeiro/categorias`](https://api-financas-356863425046.southamerica-east1.run.app/api/financeiro/categorias) |
| Análise inteligente do mês | [`/api/ia/analisar?mes=12&ano=2026`](https://api-financas-356863425046.southamerica-east1.run.app/api/ia/analisar?mes=12&ano=2026) |
| Todos os endpoints (POST, PUT, DELETE) | importe [`postman/financas.postman_collection.json`](postman/financas.postman_collection.json) no Postman ou Insomnia: ela já aponta para a URL acima |

Sugestão de roteiro no Postman: **Cadastrar receita (salário)** → **Cadastrar movimentação** → **Classificar e salvar** → **Resumo** → **Despesas por categoria** → **Análise do mês**.

Exemplo de classificação inteligente com `curl`:

```bash
curl -X POST https://api-financas-356863425046.southamerica-east1.run.app/api/ia/classificar \
  -H "Content-Type: application/json" \
  -d '{"descricao":"Paguei 120 reais em uma pizzaria"}'
```

Resposta obtida:

```json
{ "tipo": "DESPESA", "valor": 120, "categoria": "ALIMENTACAO", "descricao": "Pizzaria", "data": "2026-12-10" }
```

### Requisitos do enunciado × implementação

| Requisito | Onde |
|---|---|
| 3.1 CRUD de movimentações no Firestore | `src/routes/movimentacoes.js`, `src/repositories/firestoreRepository.js` |
| 3.2 Saldo, resumo e categorias (cálculos no backend) | `src/routes/financeiro.js`, `src/services/financeiroService.js` |
| 3.3 Classificação com Gemini + validação da resposta | `POST /api/ia/classificar` → `src/services/iaService.js` |
| 3.3 Análise do período com Gemini | `GET /api/ia/analisar` → `src/services/iaService.js` |
| Etapa 4 – módulo `gemini.js` | `src/gemini.js` |
| Etapa 5 – rota de teste | `GET /api/ia/teste` |
| 5. Cloud Run + Secret Manager + permissões do Firebase | seção [Publicação no Google Cloud Run](#publicação-no-google-cloud-run) |

## Estrutura

```
src/
  server.js                 # inicia o servidor (porta PORT, padrão 8080)
  app.js                    # Express, rotas e tratamento de erros
  gemini.js                 # módulo de integração com o Gemini (@google/genai)
  firebase.js               # inicialização do Firebase Admin / Firestore
  constantes.js             # tipos e categorias permitidos
  validacao.js              # validação das movimentações
  util.js                   # datas, períodos, erros HTTP
  repositories/             # acesso a dados (Firestore e memória p/ testes)
  services/
    movimentacoesService.js # regras do CRUD
    financeiroService.js    # TODOS os cálculos (saldo, totais, categorias)
    iaService.js            # prompts, chamada ao Gemini e validação das respostas
  routes/                   # movimentacoes, financeiro, ia
test/api.test.js            # testes automatizados (Gemini simulado, banco em memória)
postman/                    # coleção pronta para importar no Postman/Insomnia
Dockerfile
```

## Modelo de dados (coleção `movimentacoes`)

| Campo        | Tipo   | Observação                                                                 |
|--------------|--------|----------------------------------------------------------------------------|
| `id`         | string | ID do documento no Firestore                                               |
| `descricao`  | string | obrigatório, até 500 caracteres                                            |
| `tipo`       | string | `RECEITA` ou `DESPESA`                                                     |
| `valor`      | number | maior que zero, 2 casas decimais                                           |
| `categoria`  | string | `ALIMENTACAO, TRANSPORTE, MORADIA, SAUDE, EDUCACAO, LAZER, SALARIO, INVESTIMENTOS, OUTROS` |
| `data`       | string | `AAAA-MM-DD` (padrão: hoje)                                                |
| `criadoEm` / `atualizadoEm` | string | ISO 8601, gerados pelo backend                              |

A data é gravada como texto `AAAA-MM-DD` para que o filtro por período seja uma única consulta de intervalo no Firestore (sem índice composto).

## Endpoints

### Movimentações
| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/movimentacoes` | Cadastra (201) |
| GET | `/api/movimentacoes` | Lista. Filtros opcionais: `mes`+`ano`, `ano`, `dataInicio`/`dataFim`, `tipo`, `categoria` |
| GET | `/api/movimentacoes/:id` | Consulta uma (404 se não existir) |
| PUT | `/api/movimentacoes/:id` | Atualiza os campos enviados |
| DELETE | `/api/movimentacoes/:id` | Exclui (204) |

### Consultas financeiras (aceitam os mesmos filtros de período)
| Método | Rota | Retorno |
|---|---|---|
| GET | `/api/financeiro/saldo` | `{ saldo }` |
| GET | `/api/financeiro/resumo` | `{ totalReceitas, totalDespesas, saldo, quantidades }` |
| GET | `/api/financeiro/categorias` | despesas por categoria com total, quantidade e percentual |

### Inteligência artificial
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/ia/teste` | Teste simples da integração com o Gemini |
| POST | `/api/ia/classificar` | `{ "descricao": "Paguei 120 reais em uma pizzaria" }` → `{ tipo, valor, categoria, descricao, data }`. Com `?salvar=true` também cadastra. |
| GET | `/api/ia/analisar?mes=12&ano=2026` | Busca o mês no Firestore, calcula os totais no backend e pede ao Gemini a análise e as recomendações |

**Validação das respostas da IA:** o backend remove eventuais blocos Markdown, faz o parse do JSON e passa o resultado pelas mesmas regras do cadastro (tipo, valor > 0, categoria permitida, data válida). Se algo não for válido, responde **422** com os detalhes. Na análise, o Gemini recebe apenas os valores já calculados e é instruído a não recalcular nem inventar valores; a resposta também inclui o bloco `dados` com os números do backend.

Códigos de erro: `400` dados inválidos, `404` não encontrado, `422` resposta da IA inválida, `502` falha no Gemini, `503` chave do Gemini não configurada.

## Execução local

Requisitos: Node.js 22+.

```bash
npm install
cp .env.example .env        # preencha GEMINI_API_KEY, GEMINI_MODEL e FIREBASE_PROJECT_ID
```

Credenciais do Firestore localmente (escolha uma):
- `gcloud auth application-default login`, **ou**
- baixe uma chave JSON de conta de serviço (Console do Firebase → Configurações do projeto → Contas de serviço → Gerar nova chave privada) e defina `GOOGLE_APPLICATION_CREDENTIALS=./service-account.json` no `.env` (o arquivo já está no `.gitignore`).

```bash
npm start           # ou: npm run dev (reinicia ao salvar)
npm test            # testes automatizados (não precisam de Firestore nem de chave do Gemini)
```

Para experimentar sem Firestore: `USE_MEMORY_DB=true` no `.env` (os dados somem ao reiniciar).

Importe `postman/financas.postman_collection.json` no Postman; a variável `baseUrl` já aponta para o serviço publicado (https://api-financas-356863425046.southamerica-east1.run.app). Para testar localmente, troque por `http://localhost:8080`. O request “Cadastrar movimentação” guarda o `id` criado em `{{movId}}` para os requests seguintes.

## Publicação no Google Cloud Run

Substitua `SEU_PROJETO` pelo ID do projeto (o mesmo do Firebase).

```bash
gcloud config set project SEU_PROJETO
gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com secretmanager.googleapis.com firestore.googleapis.com
```

**1. Firestore** — no Console do Firebase crie o banco Cloud Firestore (modo nativo), se ainda não existir.

**2. Chave do Gemini no Secret Manager**

```bash
printf "SUA_CHAVE_DO_GEMINI" | gcloud secrets create gemini-api-key --data-file=-
```

**3. Permissões da conta de serviço do Cloud Run** (por padrão, a conta de serviço padrão do Compute Engine)

```bash
PROJECT_NUMBER=$(gcloud projects describe SEU_PROJETO --format="value(projectNumber)")
SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

# ler o secret
gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${SA}" --role="roles/secretmanager.secretAccessor"

# ler/gravar no Firestore
gcloud projects add-iam-policy-binding SEU_PROJETO \
  --member="serviceAccount:${SA}" --role="roles/datastore.user"
```

No Cloud Run não é necessário arquivo de chave: o Firebase Admin usa as credenciais da própria conta de serviço.

**4. Deploy** (a partir da pasta do projeto; o `Dockerfile` é usado automaticamente)

```bash
gcloud run deploy api-financas \
  --source . \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_MODEL=gemini-3.5-flash,FIREBASE_PROJECT_ID=SEU_PROJETO \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest
```

**5. Teste** com a URL exibida ao final do deploy:

```bash
curl https://SUA-URL.run.app/api/ia/teste
curl -X POST https://SUA-URL.run.app/api/ia/classificar \
  -H "Content-Type: application/json" \
  -d '{"descricao":"Paguei 120 reais em uma pizzaria"}'
```

> No PowerShell, use `curl.exe` e escape as aspas do JSON, ou teste pelo Postman.
