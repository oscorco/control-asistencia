# VisitApp — Monorepo

Sistema de gestión de visitantes empresarial (mercado colombiano).

```
visitapp/
├── apps/
│   ├── web/   → Frontend React 18 + TS + Vite (ver apps/web/README.md)
│   └── api/   → Backend NestJS + Prisma + MySQL
└── packages/
    └── shared/ → Tipos de dominio compartidos (@visitapp/shared)
```

## Requisitos

- Node 20+
- Docker (para MySQL) o un MySQL 8 propio

## Puesta en marcha

```bash
# 1. Instalar dependencias de todo el monorepo
npm install

# 2. Levantar MySQL
npm run db:up                 # docker compose up -d mysql

# 3. Configurar el backend
cp apps/api/.env.example apps/api/.env
npm run db:migrate            # crea el esquema
npm run db:seed               # carga datos de ejemplo

# 4. Arrancar en dos terminales
npm run dev:api               # http://localhost:4000
npm run dev:web               # http://localhost:3000
```

Usuarios sembrados (contraseña `Password123!`):

| Rol | Email |
|-----|-------|
| admin | admin@empresa.com |
| receptionist | recepcion@empresa.com |
| security | seguridad@empresa.com |
| host | ana.torres@empresa.com |
| host | carlos.ramirez@empresa.com |

## Scripts de la raíz

| Script | Acción |
|--------|--------|
| `npm run dev:web` / `dev:api` | Desarrollo de cada app |
| `npm run build:web` / `build:api` | Build de producción |
| `npm run db:up` | MySQL vía Docker |
| `npm run db:migrate` | Migraciones Prisma |
| `npm run db:seed` | Datos de ejemplo |
| `npm run lint` / `format` | Calidad de código |

## Estado

- **Fase 0** ✅ Base estabilizada (lint, prettier, git, fixes de kiosco/dashboard).
- **Fase 1** ✅ Backend Node/MySQL: esquema, auth JWT + roles, módulos de
  sedes, usuarios, visitantes, pre-registros, accesos, estadísticas y auditoría.
  Frontend conectado por HTTP (`apps/web/src/services/api.ts`), con pantalla de
  login, refresh de token y cierre de sesión.
