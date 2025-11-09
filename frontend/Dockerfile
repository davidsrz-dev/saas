FROM node:20-alpine

WORKDIR /app

# Instalar dependencias del sistema si es necesario
RUN apk add --no-cache libc6-compat

# Copiar archivos de dependencias
COPY package.json package-lock.json* ./

# Instalar dependencias
RUN npm install

# Copiar el resto del código
COPY . .

# Exponer el puerto
EXPOSE 3000

# Configurar variables de entorno para Next.js
ENV NODE_ENV=development
ENV NEXT_TELEMETRY_DISABLED=1

# Comando para ejecutar en desarrollo
CMD ["npm", "run", "dev"]

