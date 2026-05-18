export default {
  app: {
    baseUrl: process.env.API_BASE_URL,
    adminUrl: process.env.ADMIN_FRONTEND_URL,
    marketUrl: process.env.MARKET_FRONTEND_URL,
  },
  jwt: {
    refreshTokenExpiry: "7d",
    accessTokenExpiry: "1h",
  },
  passwordReset: {
    tokenExpiryInMinutes: 60,
    totalResetsPerUser: 3,
  },
  wishlist: {
    maximumItems: 100,
  },
  cart: {
    reservationTimeInMinutes: 15,
  },
  mail: {
    from: process.env.MAIL_SENDER_FROM,
    forgotPasswordTemplateId: "d-44c21fc3538d43d7a8cf52572e47521d",
    credentialsTemplateId: "d-3af1b7c5ffd445848c85804d186a2cc1",
  },
  services: {
    sendgrid: {
      apiKey: process.env.SENDGRID_API_KEY,
    },
    bunnyCdn: {
      accessKey: process.env.BUNNYCDN_ACCESS_KEY,
      hostname: process.env.BUNNYCDN_HOST_NAME,
      storageZoneName: process.env.BUNNYCDN_STORAGE_ZONE_NAME,
      pullZone: process.env.BUNNYCDN_PULL_ZONE,
    },
  },
};
