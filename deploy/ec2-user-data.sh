#!/bin/bash
# =====================================================================
# Script de arranque (user data) para desplegar la API en una instancia
# Amazon EC2 con Amazon Linux 2023. Instala Docker, clona el repositorio,
# construye la imagen y levanta dos contenedores en una red privada:
#   - postgres: PostgreSQL 16 con volumen persistente (no expuesto)
#   - api:      la API GraphQL publicada en el puerto 80
#
# Variables que se reemplazan antes de enviar el script (ver README):
#   __ADMIN_PASSWORD__  contraseña del SUPERADMIN inicial
# El secreto JWT y la contraseña de la base se generan en la instancia.
# =====================================================================
set -euxo pipefail

REPO_URL="https://github.com/damaral2005/GraphQL-Workshop.git"
APP_DIR="/opt/graphql-workshop"
ENV_FILE="/etc/graphql-workshop.env"

# Swap de 1 GB: la instancia t3.micro tiene 1 GB de RAM y la compilación lo necesita.
if [ ! -f /swapfile ]; then
  dd if=/dev/zero of=/swapfile bs=1M count=1024
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap defaults 0 0' >> /etc/fstab
fi

dnf install -y docker git
systemctl enable --now docker

# Secretos generados una sola vez y guardados solo en la instancia.
if [ ! -f "$ENV_FILE" ]; then
  umask 077
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
PORT=4000
DB_HOST=postgres
DB_PORT=5432
DB_NAME=graphql_workshop
DB_USER=workshop
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 48)
JWT_EXPIRES_IN=1h
SEED_ADMIN_EMAIL=admin@workshop.dev
SEED_ADMIN_PASSWORD=__ADMIN_PASSWORD__
SEED_DEMO_DATA=true
CORS_ORIGIN=*
EOF
fi
set -a; source "$ENV_FILE"; set +a

# Código fuente (se actualiza si ya existía).
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone --depth 1 "$REPO_URL" "$APP_DIR"
fi
docker build -t graphql-workshop:latest "$APP_DIR"

docker network inspect workshop >/dev/null 2>&1 || docker network create workshop

docker rm -f postgres api >/dev/null 2>&1 || true
docker run -d --name postgres --network workshop --restart unless-stopped \
  -e POSTGRES_DB="$DB_NAME" -e POSTGRES_USER="$DB_USER" -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  -v workshop_data:/var/lib/postgresql/data \
  --health-cmd "pg_isready -U $DB_USER -d $DB_NAME" --health-interval 2s --health-retries 30 \
  postgres:16-alpine

until [ "$(docker inspect -f '{{.State.Health.Status}}' postgres)" = "healthy" ]; do sleep 2; done

docker run -d --name api --network workshop --restart unless-stopped \
  --env-file "$ENV_FILE" -p 80:4000 graphql-workshop:latest

echo "DEPLOY_DONE"
