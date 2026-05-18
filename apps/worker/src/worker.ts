import Redis from "ioredis";

const QUEUE_NAME = "queue:tasks";

async function run() {
  const redis = new Redis(process.env.REDIS_QUEUE_URL as string);

  while (process.env.DISABLE_WORKER === "false") {
    try {
      const result = await redis.brpop(QUEUE_NAME, 0);
      if (!result) continue;

      const [, data] = result;
      const { task, ...taskData } = JSON.parse(data);

      console.log("Received task", task, "with data", taskData);
    } catch (error) {
      console.error(error);
    }
  }

  redis.quit();
}

run();
