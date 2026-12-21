# Vozes do Verbo — API

NestJS + Prisma (MySQL/MariaDB). Todas as rotas ficam sob `/api`.

## Rodando

```bash
npm install
cp .env.example .env          # preencha banco, JWT_SECRET, ADMIN_EMAILS e SMTP
npm run prisma:migrate        # aplica as migrações
npm run prisma:generate       # gera o client do Prisma
npm run start:dev
```

Sem `SMTP_HOST`, em desenvolvimento os códigos de e-mail aparecem no console da API.

### Primeiro administrador

Coloque seu e-mail em `ADMIN_EMAILS` no `.env`. Ao iniciar, a API promove essas contas a admin
(e cadastros novos com esses e-mails já nascem admin). Depois, outros admins podem ser
definidos pelo painel (`PATCH /api/admin/users/:id/role`).

## Endpoints

Datas da Jornada sempre no formato `AAAA-MM-DD`. 🔒 = exige `Authorization: Bearer <token>`. 👑 = só admin.

### Conta — `/api/users`

| Método | Rota | Corpo | Observação |
| --- | --- | --- | --- |
| POST | `/createUser` | `nome, email, senha, telefone?` | Cria a conta e envia código de confirmação |
| POST | `/verify-email` | `email, code` | Confirma o e-mail e devolve `access_token` |
| POST | `/resend-verification` | `email` | Reenvia o código (1 por minuto) |
| POST | `/login` | `email, password` | `access_token`. 403 `EMAIL_NOT_VERIFIED` se faltar confirmar |
| POST | `/forgot-password` | `email` | Envia código de redefinição |
| POST | `/reset-password` | `email, code, password` | Define a nova senha |
| GET 🔒 | `/profile` | — | `id, name, email, phone, role, emailVerified` |

Códigos: 6 dígitos, válidos por 15 minutos, no máximo 5 tentativas.

### Jornada de Missas — `/api/jornadaDeMissas`

| Método | Rota | Corpo |
| --- | --- | --- |
| GET 🔒 | `/me` | — → `["2026-12-14", ...]` |
| PUT 🔒 | `/me` | `{ dates: string[] }` — substitui todos os dias do usuário |
| DELETE 🔒 | `/me` | — limpa os dias |
| POST | `/quantity-persons` | `{ dates: string[] }` → `[{ date, quantity }]` |

### Publicações e galeria (públicas)

| Método | Rota |
| --- | --- |
| GET | `/api/publications?category=&search=&page=&pageSize=` |
| GET | `/api/publications/categories` |
| GET | `/api/publications/:slug` |
| GET | `/api/gallery?category=` |
| GET | `/api/gallery/categories` |

### Admin 👑 — `/api/admin`

| Método | Rota | Corpo |
| --- | --- | --- |
| GET | `/overview` | números do painel |
| POST | `/uploads` | multipart `file` → `{ path, url }` (capa de publicação) |
| GET | `/publications` · `/publications/:id` | — |
| POST | `/publications` | `title, excerpt, category, content, coverImage?, published?, slug?` |
| PATCH | `/publications/:id` | qualquer campo acima |
| DELETE | `/publications/:id` | — |
| POST | `/gallery` | multipart `files[]` (até 20) + `category, caption?, alt?, featured?` |
| PATCH | `/gallery/:id` | `caption, alt, category, featured, sortOrder` |
| DELETE | `/gallery/:id` | — |
| GET | `/users` | — |
| PATCH | `/users/:id/role` | `{ role: "USER" \| "ADMIN" }` |

Imagens: JPG, PNG ou WebP até 8 MB. Ficam em `UPLOAD_DIR` e são servidas em `/uploads/...`.

## Formato do texto das publicações

Parágrafos separados por uma linha em branco. Linhas que começam com `## ` viram subtítulos e
com `> ` viram citações.
