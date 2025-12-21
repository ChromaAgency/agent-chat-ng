# Quantum Agents

TODO: Cambiar arquitectura de carpetas a hexagonal

---- app
------ features (use cases)
------ guards
------ ui
-------- components
-------- layouts
---- domain 
------ models
---- infrastructure
------ mappers (ports)
------ services (adapters)
------ queries (adapters)
------ interceptors (adapters)


Aplicación de gestión de agentes de IA construida con **Angular 21**, utilizando las últimas características como **Signals**, **Standalone Components** y **httpResource**.

## 🚀 Características Principales

- ✅ **Angular 21** con arquitectura moderna
- ✅ **Signals** para gestión de estado reactiva
- ✅ **httpResource** para data fetching declarativo
- ✅ **Standalone Components** (sin NgModules)
- ✅ **Reactive Forms** con validación **Zod**
- ✅ **TypeScript estricto** con tipado completo
- ✅ **SSR** (Server-Side Rendering) con Angular Universal
- ✅ **Lazy Loading** de rutas
- ✅ **HTTP Interceptors** funcionales para autenticación

## 📋 Requisitos Previos

- Node.js >= 20.19.0
- npm >= 8.0.0

## 🛠️ Instalación

```bash
# Clonar el repositorio
git clone <repository-url>
cd agent-chat-ng

# Instalar dependencias
npm install
```

## 🏃 Desarrollo

```bash
# Servidor de desarrollo
npm start

# La aplicación estará disponible en http://localhost:4200
```

## 🏗️ Build

```bash
# Build para producción
npm run build

# Build con SSR
npm run build

# Servir versión SSR
npm run serve:ssr:agent-chat-ng
```

## 🧪 Testing

```bash
# Ejecutar tests
npm test
```

## 📂 Estructura del Proyecto

```
src/
├── app/
│   ├── core/                      # Servicios core y configuración
│   │   ├── interceptors/          # HTTP interceptors
│   │   │   └── auth.interceptor.ts
│   │   └── services/              # Servicios globales
│   │       ├── agent.service.ts   # Servicio de agentes con httpResource
│   │       └── auth.service.ts    # Servicio de autenticación
│   │
│   ├── features/                  # Módulos de funcionalidades
│   │   └── agents/                # Módulo de agentes
│   │       ├── agent-list.component.ts
│   │       ├── agent-form.component.ts
│   │       └── agent-page.component.ts
│   │
│   ├── models/                    # Tipos y modelos de dominio
│   │   ├── agent.types.ts
│   │   └── agent.mapper.ts
│   │
│   ├── validators/                # Validadores Zod
│   │   └── agent.validators.ts
│   │
│   ├── app.config.ts              # Configuración de la app
│   ├── app.routes.ts              # Definición de rutas
│   └── app.ts                     # Componente raíz
│
├── environments/                  # Variables de entorno
│   ├── environment.ts
│   └── environment.prod.ts
│
└── styles.css                     # Estilos globales
```

## 🎯 Guías y Documentación

- [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) - Guía completa de migración desde React/Next.js
- [EXAMPLES.md](./EXAMPLES.md) - Ejemplos de código y patrones de uso

## 🔑 Tecnologías Clave

### Gestión de Estado con Signals

```typescript
// Signal reactivo
const count = signal(0);

// Computed signal (derivado)
const doubled = computed(() => count() * 2);

// Effect (side effects)
effect(() => {
  console.log('Count changed:', count());
});
```

### Data Fetching con httpResource

```typescript
readonly agentsResource = resource({
  loader: async ({ abortSignal }) => {
    const response = await fetch('/api/agents', { signal: abortSignal });
    return response.json();
  }
});

// Uso en template
agents = computed(() => this.agentsResource.value() || []);
isLoading = computed(() => this.agentsResource.isLoading());
```

### Validación con Zod

```typescript
const agentSchema = z.object({
  name: z.string().min(1).max(100),
  prompt: z.string().min(1).max(5000),
});

// Integración con Reactive Forms
this.form = this.fb.group({
  name: ['', [zodFieldValidator(z.string().min(1).max(100))]],
});
```

## 🌐 API Backend

La aplicación espera un backend REST en `http://localhost:8000` (configurable en `environment.ts`):

**Endpoints:**
- `GET /api/agents/` - Listar todos los agentes
- `GET /api/agents/:id/` - Obtener agente por ID
- `POST /api/agents/` - Crear nuevo agente
- `PUT /api/agents/:id/` - Actualizar agente
- `DELETE /api/agents/:id/` - Eliminar agente

**Autenticación:**
- Bearer Token en header: `Authorization: Bearer <token>`
- Refresh endpoint: `POST /api/oauth/refresh_token`

## 🔐 Autenticación

El proyecto incluye un sistema de autenticación basado en tokens:

1. **AuthService** maneja tokens con Signals
2. **authInterceptor** agrega automáticamente tokens a las peticiones
3. Refresh automático cuando el token expira

## 📝 Convenciones de Código

- **Standalone Components**: Todos los componentes son standalone
- **Signals**: Usar signals para estado reactivo
- **Computed**: Para valores derivados
- **Effect**: Solo para side effects
- **Tipado estricto**: TypeScript con `strict: true`
- **Nombres de archivos**: kebab-case (e.g., `agent-form.component.ts`)

## 🚧 Roadmap

- [x] Módulo de Agentes (CRUD completo)
- [ ] Módulo de Channels
- [ ] Módulo de Chats
- [ ] Módulo de Dashboard
- [ ] UI Component Library (similar a shadcn/ui)
- [ ] Tests unitarios y e2e
- [ ] CI/CD pipeline
- [ ] Internacionalización (i18n)

## 📄 Licencia

[MIT](LICENSE)

## 👥 Contribución

Las contribuciones son bienvenidas. Por favor, abre un issue primero para discutir cambios mayores.

---

**Migrado desde React/Next.js a Angular 21 con amor ❤️**
