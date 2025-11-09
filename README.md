# SaaS Barberías

Sistema de gestión completo para barberías con reservas online, gestión de barberos, clientes y reportes.

## 🚀 Características

- **Gestión de Reservas**: Sistema de citas online con calendario visual
- **Gestión de Barberos**: Administración de barberos y sus horarios
- **Gestión de Clientes**: Base de datos de clientes con historial
- **Notificaciones**: Recordatorios automáticos por Email/SMS
- **Reportes**: Dashboard con métricas y reportes de ingresos
- **Sistema Freemium**: Planes gratuitos y de pago

## 📋 Requisitos

- Docker y Docker Compose
- Node.js 20+ (para desarrollo local del frontend)
- Python 3.11+ (para desarrollo local del backend)

## 🛠️ Instalación

### Usando Docker (Recomendado)

1. Clona el repositorio
2. Copia el archivo de ejemplo de variables de entorno:
   ```bash
   cp backend/.env.example backend/.env
   ```
3. Ejecuta Docker Compose:
   ```bash
   docker-compose up -d
   ```

### Desarrollo Local

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # En Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 📁 Estructura del Proyecto

```
saas-barberias/
├── backend/          # API FastAPI
├── frontend/         # Aplicación Next.js
├── database/         # Scripts de base de datos
└── docker-compose.yml
```

## 🔗 URLs

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **pgAdmin**: http://localhost:5050
  - Email: admin@admin.com
  - Password: admin

## 📝 Próximos Pasos

1. ✅ Fase 1: Setup Inicial (Completado)
2. ⏭️ Fase 2: Autenticación y Perfil de Barbería
3. ⏭️ Fase 3: Gestión de Barberos y Servicios
4. ⏭️ Fase 4: Sistema de Reservas

## 📄 Licencia

MIT
