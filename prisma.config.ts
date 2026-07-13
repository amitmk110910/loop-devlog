import { defineConfig } from 'prisma/config';

export default defineConfig({
  datasource: {
    // process.env picks up .env at CLI time; fallback for when it isn't loaded
    url: process.env.DATABASE_URL,
  },
});
