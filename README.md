# Multideporte — Entrenamiento de Gimnasio y Seguimiento de Cargas

Aplicación web full-stack **100% en español** y *mobile-first* para entrenamiento de fuerza en gimnasio adaptado a múltiples deportes (ciclismo, running, fútbol, hockey, vóley, hyrox, natación, rugby, pádel, tenis, básquet, handball, triatlón, remo, artes marciales, cross training, musculación y powerlifting), con seguimiento de cargas, estimación de 1RM (Epley), detección automática de PRs y catálogo visual integrado con **ExerciseDB**.

## Arquitectura

- **Backend (`backend/`):** Monolito Modular + Clean Architecture sobre **Node.js + TypeScript estricto + Fastify + Zod + Prisma + PostgreSQL**.
- **Frontend (`frontend/`):** **React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Recharts**.
- **Seguridad (Security by Design):**
  - Contraseñas hasheadas con **Argon2id**.
  - JWT en cookies `HttpOnly`, `Secure` (en producción/HTTPS) y `SameSite=Strict` con rotación de Refresh Tokens.
  - Validación estricta de inputs con **Zod** (`.strict()`).
  - Protección anti-IDOR obligatoria en todos los repositorios.
  - `@fastify/helmet`, `@fastify/cors` restrictivo y `@fastify/rate-limit` global + límites estrictos en autenticación y sincronización con ExerciseDB.
  - `EXERCISEDB_API_KEY` aislada únicamente en el backend y proxy seguro para GIFs.

## Inicio rápido (Desarrollo)

1. Copia `.env.example` a `.env` (y en `backend/.env`) y configura tus secretos y `EXERCISEDB_API_KEY` (opcional para pruebas locales gracias al catálogo semilla en español):
   ```bash
   cp .env.example .env
   cp .env.example backend/.env
   ```
2. Levanta PostgreSQL con Docker Compose:
   ```bash
   docker compose up -d
   ```
3. Instala dependencias del backend, aplica el esquema a PostgreSQL y carga el catálogo inicial en español:
   ```bash
   cd backend
   npm install
   npx prisma migrate dev --name init
   npm run prisma:seed
   npm run dev
   ```
4. En otra terminal, levanta el frontend (*mobile-first*):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Abre `http://localhost:5173` (el proxy de Vite reenvía `/api` a `http://localhost:3001` para que las cookies `HttpOnly` + `SameSite=Strict` funcionen de forma nativa en desarrollo).
