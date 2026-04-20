# SportChi Hockey Fullstack

Proyecto fullstack de ejemplo para gestión de partido, archivo de resultados y roster de jugadoras.

## Estructura

- `backend/` - Servidor Express con API REST y datos persistidos en `data.json`.
- `frontend/` - App React construida con Vite.

## Comandos

Desde la raíz del proyecto:

```bash
npm install
npm run install:all
```

Luego:

```bash
cd backend
npm run dev
```

En otra terminal:

```bash
cd frontend
npm run dev
```

## Funcionalidades

- `GET /api/team` - obtiene el nombre de equipo.
- `PUT /api/team` - actualiza el nombre de equipo.
- `GET /api/matches` - obtiene el historial de partidos.
- `POST /api/matches` - guarda un partido terminado.
- `GET /api/athletes` - obtiene el roster de jugadoras.
- `POST /api/athletes` - agrega una jugadora.
- `GET /api/dashboard` - obtiene métricas de rendimiento.
- `POST /api/dashboard/coach` - consulta al asistente I.A. local.

## Notas

- El backend debe arrancar desde `backend` para que `express` y `cors` se resuelvan correctamente.
- El frontend requiere instalar dependencias en `frontend/` antes de ejecutar `npm run dev`.
- Si estás en Windows, puedes usar los scripts:
  - `start-backend.bat`
  - `start-frontend.bat`
  - `start-all.bat`
