FROM node:24.15-alpine

WORKDIR /app
COPY ./apps/purchased-xero-worker/package.json /app
COPY ./pnpm-lock.yaml /app
RUN npm install -g pnpm@10.2
RUN pnpm install

COPY ./apps/purchased-xero-worker/tsconfig.json /app
COPY ./apps/purchased-xero-worker/src /app/src
CMD pnpm dev
