#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/phone-crocodile"

export DEBIAN_FRONTEND=noninteractive

if ! command -v node >/dev/null 2>&1; then
  apt-get update -qq
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

cd "$APP_DIR"
npm install --omit=dev

pm2 delete phone-crocodile 2>/dev/null || true
PORT=3001 NODE_ENV=production pm2 start server.js --name phone-crocodile
pm2 save

cat > /etc/nginx/sites-available/phone-crocodile << 'NGINX'
upstream crocodile_backend {
    server 127.0.0.1:3001;
    keepalive 64;
}

server {
    listen 8080;
    listen [::]:8080;
    server_name _;

    client_max_body_size 10m;

    location /socket.io/ {
        proxy_pass http://crocodile_backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 86400;
    }

    location /api/ {
        proxy_pass http://crocodile_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://crocodile_backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX

ln -sf /etc/nginx/sites-available/phone-crocodile /etc/nginx/sites-enabled/phone-crocodile
nginx -t
systemctl reload nginx

if command -v ufw >/dev/null 2>&1; then
  ufw allow 8080/tcp 2>/dev/null || true
fi

echo "Phone-crocodile deploy OK on port 8080"
pm2 status
