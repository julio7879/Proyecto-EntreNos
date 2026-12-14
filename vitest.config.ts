import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["pruebas/**/*.test.ts"],
    // Argon2 hace lentos los registros: con la suite en paralelo y la máquina ocupada, 5 s se quedaba corto.
    testTimeout: 20_000,
  },
});
