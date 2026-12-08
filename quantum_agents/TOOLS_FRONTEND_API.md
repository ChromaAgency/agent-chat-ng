# Tools API Guide for Frontend

## 1) Base y autenticacion

- Base path: /api/agents/
- Recurso: /api/agents/tools/
- Auth requerida: usuario autenticado
- Contexto de workspace obligatorio en headers:
  - X-Workspace-Id: ID numerico del workspace
  - o X-Workspace-Slug: slug del workspace
  - Enviar solo uno de los dos headers.

## 2) Permisos por rol

- Lectura (GET list/detail): owner, admin, editor, viewer
- Escritura (POST, PUT, PATCH, DELETE): owner, admin, editor
- Viewer: solo lectura
- Si no pertenece al workspace: 403

## 3) Endpoints de Tools

- GET /api/agents/tools/
- POST /api/agents/tools/
- GET /api/agents/tools/{id}/
- PUT /api/agents/tools/{id}/
- PATCH /api/agents/tools/{id}/
- DELETE /api/agents/tools/{id}/

## 4) Contrato de datos

### Campos de respuesta

- id
- url
- name
- description
- parameters
- integration
- workspace

### Reglas importantes

- workspace es solo lectura.
- El backend asigna workspace automaticamente desde el header activo.
- Listado filtrado por workspace activo.
- Orden de listado: mas nuevos primero.

## 5) Payload de create/update

### Ejemplo create (tool custom)

POST /api/agents/tools/

```json
{
  "name": "Buscar clima custom",
  "description": "Tool custom para clima",
  "parameters": {
    "type": "object",
    "properties": {
      "city": { "type": "string" }
    },
    "required": ["city"]
  },
  "integration": null
}
```

### Ejemplo create (tool integrada)

POST /api/agents/tools/

```json
{
  "name": "Slots de citas",
  "description": "Consulta slots en Cal",
  "parameters": {
    "type": "object",
    "properties": {
      "date": { "type": "string" }
    }
  },
  "integration": "get_cal_appointment_slots"
}
```

## 6) Valores permitidos de integration

- openmeteo_weather
- openmeteo_forecast
- get_chroma_properties
- make_property_appointment
- get_cal_appointment_slots
- get_place_details
- get_near_places_to_visit
- get_tavility_search_tool
- get_tavility_search_tourism_itinerary_tool
- get_tavility_search_tourism_itinerary_W_days_budget_tool
- generate_itinerary_vector_store

## 7) Formato de respuesta de list (paginado)

El proyecto usa paginacion global DRF (page size 200), por lo que normalmente list devuelve:

```json
{
  "count": 1,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 10,
      "url": "http://.../api/agents/tools/10/",
      "name": "Slots de citas",
      "description": "Consulta slots en Cal",
      "parameters": { "type": "object", "properties": { "date": { "type": "string" } } },
      "integration": "get_cal_appointment_slots",
      "workspace": 12
    }
  ]
}
```

## 8) Errores esperables

- 400:
  - falta header de workspace
  - payload invalido
  - integration invalida
- 401:
  - no autenticado
- 403:
  - sin membresia al workspace
  - rol sin permisos de escritura
- 404:
  - recurso no existe en el workspace activo

## 9) Recomendacion frontend

- Mantener un workspace activo en estado global.
- Inyectar automaticamente X-Workspace-Id en todas las llamadas a /api/agents/tools/.
- Para UI:
  - Viewer: ocultar botones de crear/editar/eliminar.
  - Owner/Admin/Editor: habilitar CRUD completo.
