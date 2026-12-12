# Entorno de desarrollo en Docker (Proxmox)

Stack completo (MySQL + API + web) corriendo en contenedores sobre un host
Docker — por ejemplo una VM o LXC en Proxmox — con **hot-reload**: editas el
código en el host (o haces `git pull`) y la API (`nest --watch`) y la web
(Vite HMR) se recargan solas.

## 1. Requisitos en el host (Proxmox)

Una VM o contenedor LXC con:

- Docker Engine + plugin `docker compose`
- `git`
- Puertos `3000` (web), `4000` (API) y `3306` (MySQL) accesibles desde tu red

> Nota: en un LXC, Docker requiere un contenedor *privilegiado* con
> `nesting=1` y `keyctl=1`. Una VM evita esa configuración.

## 2. Clonar el repo en el host

```bash
git clone <url-del-repo> visitapp
cd visitapp
```

## 3. Configurar variables

```bash
cp .env.dev.example .env
```

Edita `.env` y pon en `DEV_HOST` la **IP o hostname del Proxmox** tal como lo
ves desde tu laptop (p. ej. `192.168.1.50`). Es lo que hace que el navegador
encuentre la API.

## 4. Levantar el stack

```bash
docker compose -f docker-compose.dev.yml up -d
```

En el primer arranque, el servicio `installer` instala dependencias, compila
`@visitapp/shared` y genera el cliente Prisma; luego `migrate` sincroniza el
esquema a MySQL (`prisma db push`). Sigue el progreso con:

```bash
docker compose -f docker-compose.dev.yml logs -f
```

## 5. Cargar datos de ejemplo (una vez)

```bash
docker compose -f docker-compose.dev.yml run --rm seed
```

Usuarios creados (contraseña `Password123!`): `admin@empresa.com`,
`recepcion@empresa.com`, `seguridad@empresa.com`, `ana.torres@empresa.com`,
`carlos.ramirez@empresa.com`.

## 6. Acceder

- Web:  `http://<DEV_HOST>:3000`
- API:  `http://<DEV_HOST>:4000/health`

## Flujo de trabajo (hot-reload)

- Edita en el host (SSH / VS Code Remote-SSH) o haz `git pull`: los cambios se
  reflejan al instante en los contenedores por el bind-mount.
- La API reinicia con `nest --watch`; la web recarga con Vite HMR.
- Si editas `prisma/schema.prisma`, re-sincroniza el esquema:
  ```bash
  docker compose -f docker-compose.dev.yml run --rm migrate
  ```
- Si cambian las dependencias (`package.json`), reinstala:
  ```bash
  docker compose -f docker-compose.dev.yml up -d --force-recreate installer
  ```

## Atajos (desde el host)

| Comando | Acción |
|---------|--------|
| `npm run dev:up` | Levanta el stack en segundo plano |
| `npm run dev:logs` | Logs de api + web |
| `npm run dev:seed` | Carga datos de ejemplo |
| `npm run dev:down` | Detiene el stack |

## Solución de problemas

- **El hot-reload no detecta cambios**: pon `VITE_USE_POLLING=true` en `.env` y
  recrea la web (`docker compose -f docker-compose.dev.yml up -d --force-recreate web`).
  Afecta sobre todo a repos en carpetas de red; con `git clone` en el host no
  suele hacer falta.
- **La web carga pero no habla con la API / error CORS**: revisa que `DEV_HOST`
  sea la IP correcta y que el puerto 4000 esté accesible desde tu laptop.
- **Cambié dependencias nativas (argon2/prisma)**: recrea `installer` para que
  reinstale dentro del contenedor.
