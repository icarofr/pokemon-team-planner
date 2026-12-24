# Distroless Pokémon Team Planner — Rat Stack Effect UI SSR + prerender + Node 24
FROM docker.io/library/node:24-slim AS builder

ARG PUBLIC_ORIGIN=https://pokeplanner.icaro.fr
ENV PUBLIC_ORIGIN=${PUBLIC_ORIGIN}

RUN corepack enable && corepack prepare pnpm@11.29.0 --activate

WORKDIR /src

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json turbo.json .env.schema ./
COPY packages ./packages
COPY apps/web ./apps/web
COPY apps/cli/package.json ./apps/cli/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts
RUN pnpm --filter '@poketeam/web...' build
RUN printf '{"type":"module"}\n' > /tmp/app-package.json

# Distroless Node 24 runtime — no shell, minimal attack surface
FROM gcr.io/distroless/nodejs24-debian13:nonroot

ARG PUBLIC_ORIGIN=https://pokeplanner.icaro.fr

WORKDIR /app

COPY --from=builder --chown=nonroot:nonroot /tmp/app-package.json /app/package.json
COPY --from=builder --chown=nonroot:nonroot /src/apps/web/dist/client /app/dist/client
COPY --from=builder --chown=nonroot:nonroot /src/apps/web/dist/server /app/dist/server

ENV NODE_ENV=production
ENV APP_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV PUBLIC_ORIGIN=${PUBLIC_ORIGIN}

EXPOSE 3000

# Distroless base ENTRYPOINT is ["/nodejs/bin/node"]
CMD ["/app/dist/server/node-server.js"]
