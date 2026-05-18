declare namespace NodeJS {
  interface ProcessEnv {
    DATABASE_URL: string;
    FRONTEND_URL: string;
    NODE_ENV: "development" | "production" | "staging";
    REDIS_CACHE_URL: string;
    REDIS_QUEUE_URL: string;
    DISABLE_WORKER: "true" | "false";
  }
}
