# Configuración de Variables de Entorno - Agent Chat NG

## Archivo: `src/environments/environment.ts`

Este archivo contiene las variables de entorno para **desarrollo local**.

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000', // URL de tu API backend
};
```

---

## Archivo: `src/environments/environment.prod.ts`

Este archivo contiene las variables de entorno para **producción**.

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.production.com', // URL de tu API en producción
};
```

---

## Cómo Configurar

### 1. Desarrollo Local

Edita `src/environments/environment.ts`:

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000',  // Tu servidor de desarrollo
};
```

### 2. Producción

Edita `src/environments/environment.prod.ts`:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.tudominio.com',  // Tu API en producción
};
```

---

## Variables Disponibles

| Variable | Tipo | Descripción | Ejemplo |
|----------|------|-------------|---------|
| `production` | `boolean` | Indica si está en modo producción | `false` / `true` |
| `apiUrl` | `string` | URL base de la API backend | `'http://localhost:8000'` |

---

## Uso en la Aplicación

Las variables se importan desde cualquier archivo:

```typescript
import { environment } from '../environments/environment';

// Usar la variable
const apiUrl = environment.apiUrl;
const isProduction = environment.production;
```

**Ejemplo en un servicio:**

```typescript
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiUrl;
  
  async getData() {
    const response = await fetch(`${this.baseUrl}/api/data`);
    return response.json();
  }
}
```

---

## Múltiples Entornos (Opcional)

Puedes crear múltiples archivos de entorno:

```
src/environments/
  ├── environment.ts           # Desarrollo
  ├── environment.prod.ts      # Producción
  ├── environment.staging.ts   # Staging
  └── environment.test.ts      # Testing
```

### Configurar en `angular.json`:

```json
{
  "projects": {
    "agent-chat-ng": {
      "architect": {
        "build": {
          "configurations": {
            "production": {
              "fileReplacements": [
                {
                  "replace": "src/environments/environment.ts",
                  "with": "src/environments/environment.prod.ts"
                }
              ]
            },
            "staging": {
              "fileReplacements": [
                {
                  "replace": "src/environments/environment.ts",
                  "with": "src/environments/environment.staging.ts"
                }
              ]
            }
          }
        }
      }
    }
  }
}
```

### Usar:

```bash
# Desarrollo (default)
ng build

# Producción
ng build --configuration production

# Staging
ng build --configuration staging
```

---

## Variables de Entorno del Sistema (Opcional)

Para variables sensibles, puedes usar variables de entorno del sistema:

**1. Crear `.env` (no commitear)**

```env
API_URL=http://localhost:8000
AUTH_SECRET=mi-secreto
```

**2. Usar un paquete como `dotenv`** (para Node.js scripts):

```bash
npm install dotenv --save-dev
```

**3. O usar variables de entorno en CI/CD:**

```yaml
# En GitHub Actions, Azure, etc.
env:
  API_URL: ${{ secrets.API_URL }}
```

---

## Mejores Prácticas

### ✅ DO

- Mantén `environment.ts` en el repositorio
- Usa valores por defecto para desarrollo local
- Documenta todas las variables necesarias
- Usa diferentes URLs por entorno

### ❌ DON'T

- No commitas secrets o tokens
- No uses variables de producción en desarrollo
- No hagas hardcode de URLs en el código
- No compartas credenciales en los archivos de entorno

---

## Ejemplo Completo

**Archivo: `src/environments/environment.ts`**

```typescript
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000',
  auth: {
    clientId: 'dev-client-id',
    redirectUri: 'http://localhost:4200/callback',
  },
  features: {
    enableAnalytics: false,
    enableDebugMode: true,
  },
};
```

**Archivo: `src/environments/environment.prod.ts`**

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.production.com',
  auth: {
    clientId: 'prod-client-id',
    redirectUri: 'https://app.production.com/callback',
  },
  features: {
    enableAnalytics: true,
    enableDebugMode: false,
  },
};
```

---

## Troubleshooting

### El environment no se actualiza después de cambios

**Solución:** Reinicia el servidor de desarrollo

```bash
# Ctrl + C para detener
npm start  # Volver a iniciar
```

### Error "Cannot find module './environments/environment'"

**Solución:** Verifica que el archivo exista en la ruta correcta:

```
src/environments/environment.ts
```

### Variables undefined en producción

**Solución:** Verifica que `angular.json` tenga la configuración correcta de `fileReplacements`.

---

**Documentación actualizada: Diciembre 2025**
