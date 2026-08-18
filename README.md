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
- `DEEPSEEK_API_KEY` no `~/.hermes/.env` (a mesma chave da sua conta DeepSeek)

## Instalação

```bash
# 1. Backend (lê a chave e consulta a API DeepSeek)
hermes plugins install ElissonSvensson/deepseek-balance   # responda "Enable now?" com sim

# 2. Frontend (o chip da statusbar)
mkdir -p ~/.hermes/desktop-plugins/deepseek-balance
cp desktop/plugin.js ~/.hermes/desktop-plugins/deepseek-balance/plugin.js
```

3. **Reinicie o gateway** do desktop (pill do gateway na statusbar → Restart —
   necessário para montar a rota do backend).
4. O chip aparece em segundos (se não aparecer: ⌘K → **Reload desktop plugins**).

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
  fallback de leitura do `~/.hermes/.env`) e chama `GET https://api.deepseek.com/user/balance`.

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
