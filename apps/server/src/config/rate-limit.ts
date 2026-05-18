export default {
  postCritical: {
    max: 5,
    timeWindow: "1 minute",
  },
  postNormal: {
    max: 25,
    timeWindow: "1 minute",
  },
  getCritical: {
    max: 25,
    timeWindow: "1 minute",
  },
  webhook: {
    rateLimit: false,
  },
};
