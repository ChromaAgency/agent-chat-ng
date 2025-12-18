# Migración de Agent Chat (React/Next.js) a Agent Chat NG (Angular 21)

## 📋 Resumen de la Migración

Se ha completado exitosamente la migración del módulo de **Agentes** desde React/Next.js hacia Angular 21, adoptando las mejores prácticas modernas de Angular con Signals, Standalone Components y la nueva API `httpResource`.

---

## 🏗️ Arquitectura Implementada

### **1. Modelos y Tipos** (`src/app/models/`)

#### `agent.types.ts`
Define todos los tipos TypeScript para el dominio de agentes:
- `NewAgent`: Para crear nuevos agentes
- `Agent`: Agente completo con ID
- `ApiAgent`: Representación del backend
- `ApiResult<T>`: Tipo genérico para respuestas paginadas

#### `agent.mapper.ts`
Funciones puras para transformar entre tipos de dominio y API:
- `mapAgent()`: ApiAgent → Agent
- `mapApiAgent()`: Agent/NewAgent → ApiAgent

---

### **2. Servicios Core** (`src/app/core/`)

#### `services/auth.service.ts`
Servicio de autenticación basado en **Signals**:
```typescript
- accessToken: Signal<string | null>
- accessTokenExpires: Signal<Date | null>
- getAccessToken(): Manejo automático de refresh
- initializeFromCookies(): Carga desde cookies del navegador
```

#### `services/agent.service.ts`
Servicio principal usando **httpResource** (Angular experimental):

**Resources reactivos:**
```typescript
agentsResource = resource({
  request: () => ({ trigger: this.refreshTrigger() }),
  loader: async () => { /* fetch all agents */ }
})

agentResource = resource({
  request: () => ({ id: this.agentIdRequest() }),
  loader: async ({ request }) => { /* fetch single agent */ }
})
```

**Métodos CRUD:**
- `createAgent(agent: NewAgent): Promise<Agent>`
- `updateAgent(agent: Agent): Promise<Agent>`
- `deleteAgent(agentId: string): Promise<void>`
- `refreshAgents()`: Trigger para recargar lista

#### `interceptors/auth.interceptor.ts`
Interceptor funcional que agrega automáticamente el token de autenticación a todas las peticiones HTTP.

---

### **3. Validación con Zod** (`src/app/validators/`)

#### `agent.validators.ts`
Esquemas de validación integrados con Reactive Forms:

```typescript
// Esquema para nuevos agentes
export const newAgentSchema = z.object({
  name: z.string().min(1).max(100),
  prompt: z.string().min(1).max(5000),
  integrations: z.array(z.string()).optional(),
  // ... otros campos
});

// Validador para FormGroup completo
zodValidator(schema: z.ZodSchema)

// Validador para FormControl individual
zodFieldValidator(schema: z.ZodSchema)
```

---

### **4. Componentes Features** (`src/app/features/agents/`)

#### `agent-form.component.ts`
Componente standalone con **Reactive Forms** y validación Zod:

**Signals utilizados:**
```typescript
isSubmitting = signal(false)
submitError = signal<string | null>(null)
```

**Effects:**
- Carga automática del agente cuando cambia `agentId`
- Población automática del formulario con datos del resource

**Formulario:**
```typescript
agentForm = FormGroup con validación Zod en cada campo
- name: [required, zod(string.min(1).max(100))]
- prompt: [required, zod(string.min(1).max(5000))]
// ... otros campos
```

#### `agent-list.component.ts`
Lista de agentes con estado reactivo completo:

**Computed signals:**
```typescript
agents = computed(() => agentsResource.value() || [])
isLoading = computed(() => agentsResource.isLoading())
error = computed(() => agentsResource.error())
```

**Funcionalidades:**
- Listado con cards responsivos
- Confirmación modal para eliminar
- Refresh manual
- Links a edición/creación

#### `agent-page.component.ts`
Contenedor que unifica creación y edición:
```typescript
// Inputs desde router (withComponentInputBinding)
id = input<string | null>(null)
mode = input<string>('create')
formMode = computed(() => mode() === 'edit' ? 'edit' : 'create')
```

---

### **5. Rutas** (`src/app/app.routes.ts`)

Configuración equivalente al file-based routing de Next.js:

```typescript
{
  path: 'agents',
  children: [
    { path: '', component: AgentListComponent },
    { path: 'new', component: AgentPageComponent, data: { mode: 'create' } },
    { path: ':id/edit', component: AgentPageComponent, data: { mode: 'edit' } },
  ]
}
```

Con **lazy loading** automático y `withComponentInputBinding()` para pasar parámetros de ruta como inputs.

---

## 🔄 Transformaciones Clave

### **React → Angular**

| React/Next.js | Angular 21 |
|--------------|-----------|
| `useState()` | `signal()` |
| `useEffect()` | `effect()` |
| `useMemo()` | `computed()` |
| `useQuery()` (React Query) | `resource()` (httpResource) |
| `useMutation()` | Métodos async del servicio |
| `react-hook-form` | `ReactiveFormsModule` |
| File-based routing | `Routes` con lazy loading |
| Zod (standalone) | Zod + validadores personalizados |

### **Data Fetching**

**Antes (React Query):**
```typescript
const { data, isLoading } = useQuery({
  queryKey: ['agents'],
  queryFn: getAgents
});
```

**Ahora (httpResource):**
```typescript
readonly agentsResource = resource({
  request: () => ({ trigger: this.refreshTrigger() }),
  loader: async () => { /* fetch logic */ }
});

// En el template
agents = computed(() => agentsResource.value() || [])
isLoading = computed(() => agentsResource.isLoading())
```

### **Formularios**

**Antes (react-hook-form + Tanstack Form):**
```tsx
const form = useForm<Agent>({
  defaultValues: { name: '', prompt: '' }
});
```

**Ahora (Reactive Forms + Zod):**
```typescript
agentForm = this.fb.group({
  name: ['', [Validators.required, zodFieldValidator(nameSchema)]],
  prompt: ['', [Validators.required, zodFieldValidator(promptSchema)]]
});
```

---

## 📦 Dependencias Agregadas

```json
{
  "dependencies": {
    "zod": "^3.x",
    "axios": "^1.x" // opcional, se usa fetch nativo
  }
}
```

---

## 🎯 Características Modernas de Angular 21

✅ **Standalone Components** - Sin NgModules  
✅ **Signals** - Reactividad granular  
✅ **httpResource** - Data fetching declarativo  
✅ **Computed Signals** - Valores derivados automáticos  
✅ **Effect** - Side effects reactivos  
✅ **withComponentInputBinding** - Parámetros de ruta como inputs  
✅ **Control Flow Syntax** - `@if`, `@for` en templates  
✅ **Functional Interceptors** - HTTP interceptors modernos  

---

## 🚀 Próximos Pasos Sugeridos

1. **Migrar otros módulos** (Channels, Chats, Dashboard)
2. **Implementar UI Component Library** (similar a shadcn/ui)
3. **Agregar tests unitarios** con Vitest/Jasmine
4. **Configurar CI/CD** para el proyecto Angular
5. **SSR/SSG** - Optimizar con Angular Universal
6. **State Management global** - Si se necesita (Signal Store, NgRx)

---

## 📝 Ejemplo de Uso

### Crear un nuevo agente:
```
1. Navegar a /agents
2. Click en "Crear Agente"
3. Llenar formulario (validación Zod en tiempo real)
4. Submit → createAgent() → Refresh automático de lista
```

### Editar agente existente:
```
1. En /agents, click "Editar" en una card
2. httpResource carga automáticamente el agente por ID
3. Formulario se puebla con effect()
4. Submit → updateAgent() → Refresh automático
```

---

## 🎓 Patrones de Código Destacados

### **Pattern: Resource con Signal Trigger**
```typescript
readonly refreshTrigger = signal(0);

readonly agentsResource = resource({
  request: () => ({ trigger: this.refreshTrigger() }),
  loader: async () => { /* ... */ }
});

refreshAgents() {
  this.refreshTrigger.update(v => v + 1); // Recarga automática
}
```

### **Pattern: Validación Zod en Reactive Forms**
```typescript
const control = new FormControl('', [
  Validators.required,
  zodFieldValidator(z.string().min(1).max(100))
]);
```

### **Pattern: Effect para sincronización**
```typescript
constructor() {
  effect(() => {
    const agent = this.agentService.agentResource.value();
    if (agent) {
      this.populateForm(agent);
    }
  });
}
```

---

**¡Migración completada con éxito! 🎉**
