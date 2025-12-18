# 🚀 Ejemplos de Uso - Agent Chat NG

## Índice
1. [Uso del Servicio de Agentes](#uso-del-servicio-de-agentes)
2. [Formularios con Validación Zod](#formularios-con-validación-zod)
3. [Componentes con Signals y Resources](#componentes-con-signals-y-resources)
4. [Patrones Avanzados](#patrones-avanzados)

---

## 1. Uso del Servicio de Agentes

### Ejemplo básico en un componente

```typescript
import { Component, inject, computed } from '@angular/core';
import { AgentService } from './core/services/agent.service';

@Component({
  selector: 'app-my-component',
  standalone: true,
  template: `
    <h1>Mis Agentes</h1>
    
    @if (isLoading()) {
      <p>Cargando...</p>
    } @else if (error()) {
      <p>Error: {{ error()?.message }}</p>
    } @else {
      @for (agent of agents(); track agent.id) {
        <div>{{ agent.name }}</div>
      }
    }
    
    <button (click)="refresh()">Actualizar</button>
  `
})
export class MyComponent {
  private agentService = inject(AgentService);
  
  // Acceso reactivo a los datos
  agents = computed(() => this.agentService.agentsResource.value() || []);
  isLoading = computed(() => this.agentService.agentsResource.isLoading());
  error = computed(() => this.agentService.agentsResource.error());
  
  refresh() {
    this.agentService.refreshAgents();
  }
}
```

### Crear un nuevo agente

```typescript
import { Component, inject, signal } from '@angular/core';
import { AgentService } from './core/services/agent.service';
import { NewAgent } from './models/agent.types';

@Component({
  selector: 'app-create-agent',
  standalone: true,
  template: `
    <button 
      (click)="createAgent()" 
      [disabled]="isCreating()"
    >
      {{ isCreating() ? 'Creando...' : 'Crear Agente' }}
    </button>
    
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
  `
})
export class CreateAgentComponent {
  private agentService = inject(AgentService);
  
  isCreating = signal(false);
  error = signal<string | null>(null);
  
  async createAgent() {
    this.isCreating.set(true);
    this.error.set(null);
    
    const newAgent: NewAgent = {
      name: 'Mi Agente',
      prompt: 'Eres un asistente útil',
      integrations: ['openai']
    };
    
    try {
      const agent = await this.agentService.createAgent(newAgent);
      console.log('Agente creado:', agent);
      // La lista se refresca automáticamente
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      this.isCreating.set(false);
    }
  }
}
```

### Editar un agente existente

```typescript
import { Component, inject, signal, effect } from '@angular/core';
import { AgentService } from './core/services/agent.service';

@Component({
  selector: 'app-edit-agent',
  standalone: true,
  template: `
    @if (agent()) {
      <h2>Editando: {{ agent()?.name }}</h2>
      <button (click)="saveChanges()">Guardar Cambios</button>
    }
  `
})
export class EditAgentComponent {
  private agentService = inject(AgentService);
  
  // Signal reactivo que obtiene el agente
  agent = computed(() => this.agentService.agentResource.value());
  
  constructor() {
    // Cargar agente por ID
    this.agentService.loadAgent('agent-123');
  }
  
  async saveChanges() {
    const currentAgent = this.agent();
    if (!currentAgent) return;
    
    const updatedAgent = {
      ...currentAgent,
      name: 'Nuevo nombre'
    };
    
    await this.agentService.updateAgent(updatedAgent);
  }
}
```

---

## 2. Formularios con Validación Zod

### Formulario simple con validación

```typescript
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { z } from 'zod';
import { zodFieldValidator } from './validators/agent.validators';

// Esquema Zod
const agentNameSchema = z
  .string()
  .min(3, 'Mínimo 3 caracteres')
  .max(50, 'Máximo 50 caracteres');

const agentPromptSchema = z
  .string()
  .min(10, 'El prompt debe tener al menos 10 caracteres');

@Component({
  selector: 'app-simple-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <!-- Nombre -->
      <div>
        <label>Nombre</label>
        <input formControlName="name" />
        @if (form.get('name')?.invalid && form.get('name')?.touched) {
          <span class="error">
            {{ form.get('name')?.errors?.['zodError']?.message }}
          </span>
        }
      </div>
      
      <!-- Prompt -->
      <div>
        <label>Prompt</label>
        <textarea formControlName="prompt"></textarea>
        @if (form.get('prompt')?.invalid && form.get('prompt')?.touched) {
          <span class="error">
            {{ form.get('prompt')?.errors?.['zodError']?.message }}
          </span>
        }
      </div>
      
      <button type="submit" [disabled]="form.invalid">
        Enviar
      </button>
    </form>
  `
})
export class SimpleFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  
  form = this.fb.group({
    name: ['', [Validators.required, zodFieldValidator(agentNameSchema)]],
    prompt: ['', [Validators.required, zodFieldValidator(agentPromptSchema)]]
  });
  
  ngOnInit() {
    // Suscribirse a cambios
    this.form.valueChanges.subscribe(value => {
      console.log('Valores actuales:', value);
    });
  }
  
  onSubmit() {
    if (this.form.valid) {
      console.log('Datos validados:', this.form.value);
    }
  }
}
```

### Validación dinámica con Zod

```typescript
import { Component, signal } from '@angular/core';
import { z } from 'zod';

@Component({
  selector: 'app-dynamic-validation',
  standalone: true,
  template: `
    <input 
      [value]="inputValue()"
      (input)="onInput($event)"
    />
    
    @if (validationError()) {
      <p class="error">{{ validationError() }}</p>
    } @else if (inputValue()) {
      <p class="success">✓ Válido</p>
    }
  `
})
export class DynamicValidationComponent {
  inputValue = signal('');
  validationError = signal<string | null>(null);
  
  // Esquema de validación
  private schema = z.string()
    .min(5, 'Mínimo 5 caracteres')
    .max(20, 'Máximo 20 caracteres')
    .regex(/^[a-zA-Z0-9]+$/, 'Solo letras y números');
  
  onInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.inputValue.set(value);
    
    // Validar en tiempo real
    const result = this.schema.safeParse(value);
    
    if (result.success) {
      this.validationError.set(null);
    } else {
      this.validationError.set(result.error.issues[0]?.message || 'Error');
    }
  }
}
```

---

## 3. Componentes con Signals y Resources

### Componente que combina múltiples resources

```typescript
import { Component, inject, computed } from '@angular/core';
import { AgentService } from './core/services/agent.service';

@Component({
  selector: 'app-agent-dashboard',
  standalone: true,
  template: `
    <div class="dashboard">
      <h1>Dashboard</h1>
      
      <div class="stats">
        <div class="stat-card">
          <h3>Total de Agentes</h3>
          <p>{{ totalAgents() }}</p>
        </div>
        
        <div class="stat-card">
          <h3>Con Integraciones</h3>
          <p>{{ agentsWithIntegrations() }}</p>
        </div>
      </div>
      
      <div class="agents-list">
        @for (agent of sortedAgents(); track agent.id) {
          <div class="agent-item">
            <h4>{{ agent.name }}</h4>
            <p>{{ agent.prompt | slice:0:100 }}...</p>
          </div>
        }
      </div>
    </div>
  `
})
export class AgentDashboardComponent {
  private agentService = inject(AgentService);
  
  // Resource principal
  agents = computed(() => this.agentService.agentsResource.value() || []);
  
  // Computed signals derivados
  totalAgents = computed(() => this.agents().length);
  
  agentsWithIntegrations = computed(() => 
    this.agents().filter(a => a.integrations && a.integrations.length > 0).length
  );
  
  sortedAgents = computed(() => 
    [...this.agents()].sort((a, b) => a.name.localeCompare(b.name))
  );
}
```

### Effect para sincronización compleja

```typescript
import { Component, signal, effect } from '@angular/core';

@Component({
  selector: 'app-sync-example',
  standalone: true,
  template: `
    <input 
      [value]="searchTerm()"
      (input)="searchTerm.set($any($event.target).value)"
    />
    
    <p>Buscando: {{ debouncedSearch() }}</p>
  `
})
export class SyncExampleComponent {
  searchTerm = signal('');
  debouncedSearch = signal('');
  
  constructor() {
    // Effect con debounce manual
    effect((onCleanup) => {
      const term = this.searchTerm();
      
      const timeout = setTimeout(() => {
        this.debouncedSearch.set(term);
      }, 500);
      
      // Cleanup
      onCleanup(() => clearTimeout(timeout));
    });
    
    // Effect para acciones secundarias
    effect(() => {
      const search = this.debouncedSearch();
      if (search) {
        console.log('Realizar búsqueda:', search);
        // Aquí podrías llamar a un servicio
      }
    });
  }
}
```

---

## 4. Patrones Avanzados

### Composición de servicios con Signals

```typescript
import { Injectable, signal, computed } from '@angular/core';
import { AgentService } from './agent.service';

@Injectable({
  providedIn: 'root'
})
export class AgentStatsService {
  private agentService = inject(AgentService);
  
  // Estado local
  private selectedAgentId = signal<string | null>(null);
  
  // Computed basado en el resource
  private agents = computed(() => 
    this.agentService.agentsResource.value() || []
  );
  
  // Estadísticas calculadas
  stats = computed(() => {
    const agents = this.agents();
    
    return {
      total: agents.length,
      withIntegrations: agents.filter(a => 
        a.integrations && a.integrations.length > 0
      ).length,
      averagePromptLength: agents.length > 0
        ? agents.reduce((sum, a) => sum + a.prompt.length, 0) / agents.length
        : 0
    };
  });
  
  // Agente seleccionado
  selectedAgent = computed(() => {
    const id = this.selectedAgentId();
    if (!id) return null;
    return this.agents().find(a => a.id === id) || null;
  });
  
  selectAgent(id: string) {
    this.selectedAgentId.set(id);
  }
}
```

### Custom Resource Wrapper

```typescript
import { signal, resource, computed } from '@angular/core';

export function createPaginatedResource<T>(
  fetchFn: (page: number, pageSize: number) => Promise<T[]>
) {
  const page = signal(1);
  const pageSize = signal(10);
  
  const dataResource = resource({
    loader: async () => {
      return fetchFn(page(), pageSize());
    }
  });
  
  return {
    data: computed(() => dataResource.value() || []),
    isLoading: computed(() => dataResource.isLoading()),
    error: computed(() => dataResource.error()),
    currentPage: page.asReadonly(),
    pageSize: pageSize.asReadonly(),
    
    nextPage: () => page.update(p => p + 1),
    prevPage: () => page.update(p => Math.max(1, p - 1)),
    setPageSize: (size: number) => pageSize.set(size),
  };
}

// Uso
@Component({...})
export class MyComponent {
  paginatedAgents = createPaginatedResource(
    async (page, size) => {
      const response = await fetch(`/api/agents?page=${page}&size=${size}`);
      return response.json();
    }
  );
  
  // Acceso
  agents = this.paginatedAgents.data;
  isLoading = this.paginatedAgents.isLoading;
  
  // Métodos
  next() { this.paginatedAgents.nextPage(); }
  prev() { this.paginatedAgents.prevPage(); }
}
```

### Manejo de errores global con Signals

```typescript
import { Injectable, signal } from '@angular/core';

export interface AppError {
  message: string;
  code?: string;
  timestamp: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  private errors = signal<AppError[]>([]);
  
  readonly currentErrors = this.errors.asReadonly();
  readonly hasErrors = computed(() => this.errors().length > 0);
  
  addError(message: string, code?: string) {
    this.errors.update(errors => [
      ...errors,
      { message, code, timestamp: new Date() }
    ]);
    
    // Auto-limpiar después de 5 segundos
    setTimeout(() => this.clearOldest(), 5000);
  }
  
  clearOldest() {
    this.errors.update(errors => errors.slice(1));
  }
  
  clearAll() {
    this.errors.set([]);
  }
}

// Uso en un componente
@Component({
  selector: 'app-error-display',
  template: `
    @if (errorService.hasErrors()) {
      <div class="errors">
        @for (error of errorService.currentErrors(); track error.timestamp) {
          <div class="error">
            {{ error.message }}
            <small>{{ error.timestamp | date:'short' }}</small>
          </div>
        }
      </div>
    }
  `
})
export class ErrorDisplayComponent {
  errorService = inject(ErrorService);
}
```

---

## 🎯 Mejores Prácticas

### ✅ DO

```typescript
// 1. Usar computed para valores derivados
const fullName = computed(() => `${firstName()} ${lastName()}`);

// 2. Usar effect solo para side effects
effect(() => {
  console.log('Agent changed:', currentAgent());
  saveToLocalStorage(currentAgent());
});

// 3. Hacer signals readonly cuando sea apropiado
private _count = signal(0);
readonly count = this._count.asReadonly();

// 4. Destruir recursos cuando sea necesario
ngOnDestroy() {
  this.subscription?.unsubscribe();
}
```

### ❌ DON'T

```typescript
// 1. No mutar signals directamente (usar .set() o .update())
// ❌ this.users().push(newUser);
// ✅ this.users.update(users => [...users, newUser]);

// 2. No crear effects innecesarios
// ❌ effect(() => this.displayValue.set(this.value() * 2));
// ✅ displayValue = computed(() => this.value() * 2);

// 3. No hacer llamadas HTTP en computed
// ❌ computed(() => fetch('/api/data'));
// ✅ Usar resource() o effects
```

---

**¡Listo para usar! 🚀**
