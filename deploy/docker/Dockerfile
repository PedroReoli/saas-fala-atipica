FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 EXPO_NO_TELEMETRY=1 CI=1

FROM base AS api
COPY Apps/api/package*.json Apps/api/
RUN npm --prefix Apps/api ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY Apps/api Apps/api
COPY scripts/ops/vault.mjs scripts/ops/
COPY deploy/docker/*.cjs deploy/docker/
RUN mkdir -p /signals/state && chown -R node:node /signals && chmod 700 /signals/state && mkdir -p /state/db /vault/private /keys/private /copies/verified && chown -R node:node /state /vault /keys /copies && chmod 700 /state/db /vault/private /keys/private /copies/verified
USER node
ENV NODE_ENV=production
ENTRYPOINT ["node","deploy/docker/control.cjs"]
CMD ["serve"]

FROM base AS web
ARG DOMAIN
ARG FALA_WEB_ENV=auto
ENV FALA_APP_DOMAIN=${DOMAIN} VITE_API_BASE_URL=https://api.${DOMAIN}/api EXPO_PUBLIC_API_BASE_URL=https://api.${DOMAIN}/api
COPY Apps/shared Apps/shared
COPY Apps/Pro Apps/Pro
COPY Apps/Institution Apps/Institution
COPY Apps/Admin Apps/Admin
COPY Apps/site Apps/site
COPY Apps/Kids Apps/Kids
COPY Apps/Tutors Apps/Tutors
RUN set -eu; mkdir /public; for app in Pro Institution Admin site Kids Tutors; do ( \
    if [ "$DOMAIN" = localhost ]; then stage=dev; elif [ "$FALA_WEB_ENV" = staging ]; then stage=staging; elif [ "$FALA_WEB_ENV" = auto ]; then stage=production; else exit 1; fi; export VITE_FALA_ENV="$stage" EXPO_PUBLIC_FALA_ENV="$stage"; \
    cd Apps/$app; npm ci --include=dev --no-audit --no-fund; \
    case "$app" in \
      Kids|Tutors) TMPDIR=$(mktemp -d) ./node_modules/.bin/expo export --platform web --max-workers 1 --clear --output-dir /public/$app ;; \
      site) if [ "$DOMAIN" != localhost ]; then export FALA_SITE_ORIGIN="https://www.$DOMAIN"; fi; npm run build; npm run verify-build; cp -r out /public/site ;; \
      *) npm run build; cp -r dist /public/$app ;; \
    esac; rm -rf node_modules; \
    ); done

FROM caddy:2.10.2-alpine AS gateway
COPY --from=web /public /srv
COPY deploy/docker/Caddyfile /etc/caddy/Caddyfile
