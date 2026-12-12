# VisitApp - Sistema de Gestión de Visitantes Empresarial

Sistema completo de registro y control de visitantes para empresas, diseñado específicamente para el mercado colombiano con cumplimiento normativo (Ley 1581, Circulares Superfinanciera).

## 🚀 Características Principales

### 📱 Kiosco de Recepción (Modo Tablet/Pantalla Táctil)
- **Check-in/Check-out** con escaneo QR y entrada manual
- **Pre-registros** visibles para selección rápida
- **Escáner de cámara** para códigos QR
- **Interfaz táctil** optimizada (botones grandes, alto contraste)
- **Modo kiosco** a pantalla completa sin navegación del navegador

### 🖥️ Panel de Administración
- **Dashboard** en tiempo real con métricas y gráficos
- **Gestión de visitantes** (CRUD completo, filtros, exportación CSV)
- **Pre-registros** con generación de QR y envío de invitaciones
- **Reportes y analíticas** (diarios, semanales, mensuales, personalizados)
- **Control de accesos** (dispositivos, logs, pruebas de conexión)
- **Configuración multi-sede** con parámetros independientes

### 🔒 Cumplimiento Normativo Colombiano
- **Ley 1581 de 2012** - Protección de datos personales
- **Circular 007 Superfinanciera** - Gobierno de TI
- **Circular 012 Superfinanciera** - Ciberseguridad
- **Circular 014 Superfinanciera** - Continuidad del negocio
- **Retención de datos** configurable (30 días - 7 años)
- **Logs de auditoría** inmutables
- **Consentimiento informado** integrado

### 🏢 Multi-sede
- Gestión centralizada de múltiples ubicaciones
- Configuración independiente por sede
- Usuarios con permisos por sede
- Reportes consolidados o por sede

### 🔔 Notificaciones
- Llegada de visitante (email/push/SMS)
- Salida de visitante
- Alertas de sobreestadía
- Recordatorios de pre-registros

### 🚪 Control de Accesos
- Integración con torniquetes, puertas, kioscos
- Métodos: QR, RFID, Facial, Manual
- Monitoreo de estado de dispositivos (online/offline/error)
- Pruebas de conexión en tiempo real

## 🛠 Stack Tecnológico

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS (diseño system personalizado)
- **State**: Zustand (global) + React Hook Form (formularios)
- **Routing**: React Router v6
- **Charts**: Recharts (gráficos interactivos)
- **QR**: qrcode.react (generación client-side)
- **Notifications**: Sonner (toasts elegantes)
- **Validation**: Zod (schemas type-safe)
- **Dates**: date-fns (manipulación de fechas)
- **Icons**: Lucide React

## 📦 Instalación y Desarrollo

```bash
# Clonar e instalar dependencias
cd visitor-app
npm install

# Desarrollo (puerto 3000)
npm run dev

# Build para producción
npm run build

# Preview del build
npm run preview

# Linting
npm run lint
```

## 🏗 Estructura del Proyecto

```
src/
├── components/
│   ├── ui/           # Componentes base (Button, Input, Card, Modal, Table, etc.)
│   ├── layout/       # Sidebar, Header, AdminLayout, KioskLayout
│   ├── forms/        # Formularios reutilizables
│   └── kiosk/        # Componentes específicos del kiosco
├── pages/
│   ├── admin/        # Dashboard, Visitors, PreRegister, Reports, Access, Settings
│   └── kiosk/        # KioskPage (check-in/out)
├── context/
│   └── store.ts      # Zustand store global
├── services/
│   └── api.ts        # Capa de API (mock + helpers)
├── types/
│   └── index.ts      # Tipos TypeScript compartidos
├── utils/
│   └── cn.ts         # Utility classnames
├── styles/
│   └── index.css     # Tailwind + estilos globales
└── App.tsx           # Routing principal
```

## 🔧 Configuración por Sede

Cada sede tiene configuración independiente:

```typescript
interface SiteSettings {
  requirePhoto: boolean          // Foto obligatoria
  requireDocument: boolean       // Documento obligatorio
  maxVisitDurationHours: number  // Máx. horas de visita
  autoCheckoutEnabled: boolean   // Auto check-out
  autoCheckoutTime: string       // Hora auto check-out (HH:mm)
  dataRetentionDays: number      // Retención (Ley 1581)
  notifyHostOnArrival: boolean   // Notificar llegada
  notifyHostOnDeparture: boolean // Notificar salida
  badgePrintingEnabled: boolean  // Imprimir badges
}
```

## 📱 Modo Kiosco

Para usar en tablet/pantalla de recepción:

1. En panel admin: **Alternar "Modo Kiosco" en sidebar**
2. Seleccionar sede si hay múltiples
3. La app entra en modo fullscreen
4. Optimizado para tacto: botones 80px+ altura
5. Escáner QR usa cámara trasera (`facingMode: environment`)
6. Pre-registros del día visibles como tarjetas táctiles

## 📊 Reportes Disponibles

- **Visitantes por día/semana/mes** (gráficos de área)
- **Estados**: Dentro, Salieron, Pre-registrados, Expirados
- **Motivos de visita** (barras horizontales)
- **Top anfitriones** (barras con progreso)
- **Exportación CSV** con todos los campos
- **Filtros**: fecha, estado, anfitrión, sede

## 🔐 Roles de Usuario

| Rol | Permisos |
|-----|----------|
| `admin` | Acceso total, multi-sede, configuración |
| `receptionist` | Kiosco, check-in/out, visitantes, pre-registros |
| `security` | Control accesos, logs, dispositivos |
| `host` | Pre-registros propios, notificaciones |
| `viewer` | Solo lectura, reportes |

## 🌐 Despliegue

### Docker (Recomendado)
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

### Variables de Entorno
```env
VITE_API_URL=https://api.empresa.com
VITE_WS_URL=wss://api.empresa.com
VITE_APP_NAME=VisitApp
```

## 📋 Checklist de Producción

- [ ] Configurar HTTPS obligatorio
- [ ] Configurar CORS en API backend
- [ ] Habilitar CSP headers
- [ ] Configurar rate limiting en endpoints
- [ ] Backups automáticos de base de datos
- [ ] Monitoreo de logs de auditoría
- [ ] Pruebas de penetración anuales
- [ ] Capacitación de recepcionistas
- [ ] Documentación de procedimientos de emergencia

## 🤝 Contribución

1. Fork del repositorio
2. Crear feature branch (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -am 'feat: agregar nueva funcionalidad'`)
4. Push al branch (`git push origin feature/nueva-funcionalidad`)
5. Crear Pull Request

## 📄 Licencia

Proprietary - Todos los derechos reservados. Uso interno empresarial.

## 📞 Soporte

Para soporte técnico o consultas de implementación:
- Email: soporte@empresa.com
- Tel: +57 (1) 234 5678
- Horario: Lun-Vie 8:00 AM - 6:00 PM (GMT-5)