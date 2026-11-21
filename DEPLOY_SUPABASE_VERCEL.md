# Guía de Despliegue: Supabase + Vercel (sin alterar el entorno local)

Esta guía despliega **Frontend (Vite + PWA)** + **Backend (Fastify)** en un único proyecto de **Vercel** usando **Vercel Services** *(actualmente en Beta en todos los planes)* y **PostgreSQL + Storage** en **Supabase**.

Al compartir un único dominio (`https://tu-app.vercel.app`), las cookies **`HttpOnly + Secure + SameSite=Strict`** y la **PWA** funcionan exactamente igual que en local.

---

## Paso 1 · Crear base de datos en Supabase

1. Ingresa a [supabase.com](https://supabase.com) y crea un proyecto nuevo (ej. `multideporte`).
2. Ve a **Project Settings → Database → Connect (ORMs → Prisma)** y copia las 2 URLs:
   - **`DATABASE_URL`**: Transaction Pooler (puerto `6543`, termina en `?pgbouncer=true`).
   - **`DIRECT_URL`**: Direct / Session connection (puerto `5432`).
3. Ve a **Project Settings → API** y copia:
   - `Project URL` (`SUPABASE_URL`)
   - `service_role` secret (`SUPABASE_SERVICE_ROLE_KEY`) — *solo se usa una vez desde tu Mac para subir los GIFs; nunca va al frontend ni a Git*.

---

## Paso 2 · Migrar tablas e importar los 1,324 ejercicios + GIFs a Supabase

Desde tu computadora (en `backend/`), ejecuta apuntando temporalmente a tus URLs de Supabase:

```bash
cd backend

# 1. Aplicar migraciones de Prisma en Supabase PostgreSQL
DATABASE_URL="postgresql://..." \
DIRECT_URL="postgresql://..." \
npx prisma migrate deploy

# 2. Importar los 1,324 ejercicios en español a Supabase PostgreSQL
DATABASE_URL="postgresql://..." \
DIRECT_URL="postgresql://..." \
npm run exercises:import-dataset

# 3. Subir los 1,324 GIFs animados y miniaturas a Supabase Storage (bucket público)
SUPABASE_URL="https://<tu-proyecto>.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="<tu-service-role-key>" \
SUPABASE_STORAGE_BUCKET="exercises-media" \
npm run exercises:upload-supabase
```

Al finalizar el paso 3, el script imprimirá tu `MEDIA_BASE_URL`:
`https://<tu-proyecto>.supabase.co/storage/v1/object/public/exercises-media`

---

## Paso 3 · Subir el repositorio a GitHub

```bash
# Desde la raíz /Users/bruno/Desktop/Multideporte
git init
git add .
git commit -m "feat: multideporte fullstack pwa con catalogo local en espanol"
git branch -M main
git remote add origin https://github.com/<tu-usuario>/<tu-repo>.git
git push -u origin main
```

*(Nota: `.env`, `backend/.env` y `backend/storage/` ya están en `.gitignore`, así que nunca se suben secretos ni los 125 MB de archivos a GitHub).*

---

## Paso 4 · Desplegar en Vercel

1. Entra a [vercel.com/new](https://vercel.com/new) e importa tu repositorio de GitHub.
2. **Root Directory:** déjalo en la raíz `./` (Vercel detectará automáticamente [vercel.json](./vercel.json) con ambos servicios `frontend` y `backend`).
3. En **Environment Variables**, carga estas variables:

| Variable | Valor |
| --- | --- |
| `NODE_ENV` | `production` |
| `COOKIE_SECURE` | `true` |
| `DATABASE_URL` | Tu URL Pooler de Supabase (`:6543?...&pgbouncer=true`) |
| `DIRECT_URL` | Tu URL directa de Supabase (`:5432`) |
| `JWT_ACCESS_SECRET` | Secreto aleatorio fuerte (64+ caracteres) |
| `JWT_REFRESH_SECRET` | Otro secreto aleatorio distinto (64+ caracteres) |
| `JWT_ACCESS_TTL` | `15m` |
| `JWT_REFRESH_TTL` | `7d` |
| `CORS_ORIGIN` | `https://<tu-app>.vercel.app` |
| `APP_PUBLIC_URL` | `https://<tu-app>.vercel.app` |
| `MEDIA_BASE_URL` | `https://<tu-proyecto>.supabase.co/storage/v1/object/public/exercises-media` |
| `VITE_API_URL` | `/api/v1` |

*(Puedes generar los secretos JWT en tu terminal con `openssl rand -hex 32`).*

4. Haz clic en **Deploy**.
5. Una vez desplegado, abre `https://<tu-app>.vercel.app` en tu celular (Chrome en Android o Safari en iOS → **Compartir → Agregar a pantalla de inicio**) para instalarla como **PWA**.
