FROM node:24-alpine AS app
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY design /app/design
COPY frontend ./
RUN npm run build

FROM node:24-alpine AS landing
WORKDIR /app/landing
COPY landing/package.json landing/package-lock.json ./
RUN npm ci
COPY design /app/design
COPY landing ./
RUN npm run build

FROM caddy:2-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=landing /app/landing/dist /srv
COPY --from=app /app/frontend/dist /srv/app
