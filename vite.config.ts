import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig(({ command, mode }) => {
  if (command === "serve") {
    const env = loadEnv(mode, process.cwd(), "");
    if (env["ARKESEL_API_KEY"] && !process.env["ARKESEL_API_KEY"]) {
      process.env["ARKESEL_API_KEY"] = env["ARKESEL_API_KEY"];
    }
    if (env["ARKESEL_SENDER_ID"] && !process.env["ARKESEL_SENDER_ID"]) {
      process.env["ARKESEL_SENDER_ID"] = env["ARKESEL_SENDER_ID"];
    }
  }

  return {
    server: {
      host: "::",
      port: 8080,
    },
    resolve: {
      alias: { "@": path.resolve(__dirname, "./src") },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    plugins: [
      tailwindcss(),
      tsConfigPaths({ projects: ["./tsconfig.json"] }),
      tanstackStart({ server: { entry: "server" } }),
      ...(command === "build" ? [nitro({ defaultPreset: "netlify" })] : []),
      viteReact(),
    ],
  };
});
