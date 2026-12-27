import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["tests/{unit,integration}/**/*.test.ts"],
    maxWorkers: 3,
    testTimeout: 30000,
  },
});
