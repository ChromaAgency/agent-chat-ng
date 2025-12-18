# 🚀 Guía de Inicio Rápido - Agent Chat NG

## Inicio en 5 minutos

### 1️⃣ Clonar e Instalar

```bash
cd agent-chat-ng
npm install
```

### 2️⃣ Configurar Variables de Entorno

Edita `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000',  // Tu API backend
};
```

### 3️⃣ Iniciar Servidor de Desarrollo

```bash
npm start
```

Abre http://localhost:4200 en tu navegador.

### 4️⃣ Explorar la Aplicación

- **Lista de agentes:** http://localhost:4200/agents
- **Crear agente:** http://localhost:4200/agents/new
- **Editar agente:** http://localhost:4200/agents/:id/edit

---

## 📝 Comandos Principales

### Desarrollo

```bash
# Iniciar servidor de desarrollo
npm start
# o
ng serve

# Con configuración específica
ng serve --configuration development

# En puerto diferente
ng serve --port 4300
```

### Build

```bash
# Build para producción
npm run build
# o
ng build --configuration production

# Build para desarrollo
ng build

# Ver tamaño del bundle
ng build --stats-json
```

### Testing

```bash
# Ejecutar tests
npm test
# o
ng test

# Con coverage
ng test --code-coverage

# Ejecutar tests una vez
ng test --watch=false
```

### Generación de Código

```bash
# Generar componente standalone
ng generate component mi-componente --standalone

# Generar servicio
ng generate service mi-servicio

# Generar interfaz
ng generate interface mi-interfaz

# Ver todas las opciones
ng generate --help
```

### Análisis y Debugging

```bash
# Analizar bundle size
ng build --stats-json
npx webpack-bundle-analyzer dist/agent-chat-ng/stats.json

# Modo verbose
ng serve --verbose

# Ver configuración
ng config
```

---

## 🎯 Workflows Comunes

### Crear un nuevo módulo de funcionalidad

```bash
# 1. Crear carpeta de feature
mkdir -p src/app/features/mi-feature

# 2. Crear componentes
ng g component features/mi-feature/mi-lista --standalone
ng g component features/mi-feature/mi-form --standalone

# 3. Crear servicio
ng g service features/mi-feature/services/mi-servicio

# 4. Crear modelos
touch src/app/models/mi-modelo.types.ts
touch src/app/models/mi-modelo.mapper.ts

# 5. Agregar ruta en app.routes.ts
```

### Agregar nueva ruta

Edita `src/app/app.routes.ts`:

```typescript
export const routes: Routes = [
  // ... rutas existentes
  {
    path: 'nueva-ruta',
    loadComponent: () =>
      import('./features/mi-feature/mi-componente').then(
        (m) => m.MiComponente
      ),
  },
];
```

### Crear un nuevo servicio con httpResource

```typescript
import { Injectable, resource, signal } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MiServicio {
  private refreshTrigger = signal(0);
  
  readonly dataResource = resource({
    loader: async ({ abortSignal }) => {
      this.refreshTrigger(); // Subscribe al trigger
      
      const response = await fetch(
        `${environment.apiUrl}/api/data`,
        { signal: abortSignal }
      );
      return response.json();
    }
  });
  
  refresh() {
    this.refreshTrigger.update(v => v + 1);
  }
}
```

### Crear formulario con validación Zod

```typescript
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { z } from 'zod';
import { zodFieldValidator } from './validators/mi-validador';

const schema = z.object({
  nombre: z.string().min(3).max(50),
  email: z.string().email(),
});

@Component({
  selector: 'app-mi-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <input formControlName="nombre" />
      <input formControlName="email" />
      <button type="submit">Enviar</button>
    </form>
  `
})
export class MiFormComponent {
  private fb = inject(FormBuilder);
  
  form = this.fb.group({
    nombre: ['', [zodFieldValidator(schema.shape.nombre)]],
    email: ['', [zodFieldValidator(schema.shape.email)]],
  });
  
  onSubmit() {
    if (this.form.valid) {
      const data = schema.parse(this.form.value);
      console.log(data);
    }
  }
}
```

---

## 🔧 Configuración Común

### Agregar Tailwind CSS (opcional)

```bash
# Ya está instalado, configurar en tailwind.config.js
```

### Agregar Font Awesome

```bash
npm install @fortawesome/fontawesome-free

# Agregar en angular.json:
"styles": [
  "node_modules/@fortawesome/fontawesome-free/css/all.min.css",
  "src/styles.css"
]
```

### Configurar ESLint

```bash
ng add @angular-eslint/schematics

# Ejecutar lint
ng lint
```

### Configurar Prettier

```bash
npm install --save-dev prettier

# Crear .prettierrc
echo '{
  "printWidth": 100,
  "singleQuote": true,
  "semi": true
}' > .prettierrc

# Formatear código
npx prettier --write "src/**/*.ts"
```

---

## 📊 Debugging

### Chrome DevTools

```bash
# Iniciar con source maps
ng serve --source-map

# En Chrome DevTools:
# 1. Abrir Sources tab
# 2. Buscar archivos .ts
# 3. Agregar breakpoints
```

### Angular DevTools

1. Instalar extensión: [Angular DevTools](https://chrome.google.com/webstore/detail/angular-devtools/)
2. Abrir DevTools
3. Pestaña "Angular"
4. Explorar componentes y signals

### Debug en VS Code

Crea `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "chrome",
      "request": "launch",
      "name": "Angular Debug",
      "url": "http://localhost:4200",
      "webRoot": "${workspaceFolder}"
    }
  ]
}
```

---

## 🚨 Troubleshooting

### Error: "Cannot find module '@angular/core'"

```bash
# Reinstalar node_modules
rm -rf node_modules package-lock.json
npm install
```

### Error: "Port 4200 already in use"

```bash
# Usar otro puerto
ng serve --port 4300

# O matar el proceso
lsof -ti:4200 | xargs kill -9
```

### Build muy lento

```bash
# Limpiar cache
rm -rf .angular/cache

# Build incremental
ng build --watch
```

### Signals no se actualizan

```typescript
// ❌ No hacer esto
mySignal().property = value;

// ✅ Hacer esto
mySignal.update(obj => ({ ...obj, property: value }));
```

---

## 📚 Recursos Útiles

### Documentación Oficial
- [Angular Docs](https://angular.dev)
- [Angular CLI](https://angular.dev/cli)
- [Signals Guide](https://angular.dev/guide/signals)

### Herramientas
- [Angular DevTools](https://angular.dev/tools/devtools)
- [Angular Update Guide](https://update.angular.io/)
- [Bundle Analyzer](https://www.npmjs.com/package/webpack-bundle-analyzer)

### Comunidad
- [Angular GitHub](https://github.com/angular/angular)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/angular)
- [Angular Discord](https://discord.gg/angular)

---

## ⚡ Tips de Productividad

### Snippets VS Code

Crea `.vscode/angular.code-snippets`:

```json
{
  "Angular Component": {
    "prefix": "ng-component",
    "body": [
      "import { Component } from '@angular/core';",
      "",
      "@Component({",
      "  selector: 'app-${1:name}',",
      "  standalone: true,",
      "  template: `<div>${1:name} works!</div>`",
      "})",
      "export class ${1/(.*)/${1:/pascalcase}/}Component {}"
    ]
  }
}
```

### Alias de Git

```bash
# En .bashrc o .zshrc
alias ngs='ng serve'
alias ngb='ng build'
alias ngt='ng test'
alias ngg='ng generate'
```

### Scripts de npm personalizados

En `package.json`:

```json
{
  "scripts": {
    "dev": "ng serve --open",
    "build:prod": "ng build --configuration production",
    "build:staging": "ng build --configuration staging",
    "format": "prettier --write \"src/**/*.{ts,html,css}\"",
    "lint:fix": "ng lint --fix"
  }
}
```

---

**¡Feliz desarrollo! 🎉**
