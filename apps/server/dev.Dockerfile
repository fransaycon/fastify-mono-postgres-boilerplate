FROM node:24.15-alpine

WORKDIR /app
COPY ./apps/server/package.json /app
RUN npm install -g pnpm@10.2
RUN pnpm install

COPY ./apps/server/tsconfig.json /app
COPY ./apps/server/vitest.config.ts /app
COPY ./apps/server/knexfile.ts /app
COPY ./apps/server/migrations /app/migrations
COPY ./apps/server/seeds /app/seeds
COPY ./apps/server/tests /app/tests

COPY ./apps/server/src /app/src
CMD pnpm knex migrate:latest && pnpm dev

EXPOSE 8000
