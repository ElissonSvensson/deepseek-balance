# DeepSeek Balance — Hermes Desktop plugin

Chip na barra de status do **Hermes Desktop** mostrando o saldo da sua conta
da API DeepSeek:

```
DeepSeek · US$ 7.99
```

Atualiza sozinho (poll leve de 60s — o backend cacheia a consulta por 5 min),
fica **âmbar** quando o saldo fica abaixo de US$ 2 e mostra detalhes no tooltip
(mouse em cima) e numa notificação (clique).

## Requisitos

- Hermes Agent **desktop app** (`hermes desktop`)
- `DEEPSEEK_API_KEY` no arquivo de segredos do Hermes (a mesma chave da sua
  conta DeepSeek):
  - **Linux / macOS:** `~/.hermes/.env`
  - **Windows:** `%USERPROFILE%\.hermes\.env`

## Instalação

### 1. Backend (lê a chave e consulta a API DeepSeek)

```bash
hermes plugins install ElissonSvensson/deepseek-balance
```

Responda `Enable now?` com **sim** (ou rode com `--enable`). Funciona igual em
Linux, macOS e Windows.

### 2. Frontend (o chip da statusbar)

**Linux / macOS:**

```bash
mkdir -p ~/.hermes/desktop-plugins/deepseek-balance
cp desktop/plugin.js ~/.hermes/desktop-plugins/deepseek-balance/plugin.js
```

**Windows (PowerShell):**

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.hermes\desktop-plugins\deepseek-balance" | Out-Null
Copy-Item desktop\plugin.js "$env:USERPROFILE\.hermes\desktop-plugins\deepseek-balance\plugin.js"
```

> 💡 Alternativa sem clonar o repo: baixe o
> [`desktop/plugin.js`](https://github.com/ElissonSvensson/deepseek-balance/blob/main/desktop/plugin.js)
> (botão *Download raw file*) e salve no caminho acima.

### 3. Ative

- **Reinicie o gateway** do desktop (pill do gateway na statusbar → Restart —
  necessário para montar a rota do backend).
- O chip aparece em segundos. Se não aparecer: **⌘K** (Ctrl+K no Windows) →
  **Reload desktop plugins**.

## Como funciona

```
┌─────────────────────┐     poll 60s     ┌──────────────────────────────┐
│ Chip (statusbar)    │ ───────────────► │ backend plugin_api.py        │
│ desktop/plugin.js   │  ctx.rest        │ /api/plugins/deepseek-balance│
└─────────────────────┘                  │ /balance (cache 5 min)       │
                                         └──────────────┬───────────────┘
                                                        │ GET /user/balance
                                                        │ (Authorization: Bearer)
                                         ┌──────────────▼───────────────┐
                                         │ api.deepseek.com             │
                                         └──────────────────────────────┘
```

- **Frontend** (`desktop/plugin.js`): ESM puro carregado pelo app — chip em
  `statusBar.right`, consulta o backend via `ctx.rest('/balance')`.
- **Backend** (`dashboard/plugin_api.py`): FastAPI montado pelo gateway em
  `/api/plugins/deepseek-balance/`, lê a `DEEPSEEK_API_KEY` do ambiente (com
  fallback de leitura do arquivo de segredos `$HERMES_HOME/.env`) e chama `GET https://api.deepseek.com/user/balance`.

## Segurança

- A chave da API **nunca** vai para o frontend — fica no processo do gateway.
- O endpoint do backend só escuta em `localhost` e exige o token de sessão do
  Hermes (auth padrão do gateway).

## Estrutura

```
deepseek-balance/
├── plugin.yaml          # manifesto para `hermes plugins install`
├── dashboard/
│   ├── manifest.json    # manifesto do web server (campo "api")
│   └── plugin_api.py    # backend Python (FastAPI)
└── desktop/
    └── plugin.js        # chip da statusbar (plugin desktop)
```

## Licença

MIT — veja [LICENSE](LICENSE).
