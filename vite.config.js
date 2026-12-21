import { defineConfig } from "vite";
import { upgrade } from "./api/room.js";
function attach({ httpServer }) {
  httpServer?.on("upgrade", (req, socket, head) => {
    if (req.url === "/api/room") upgrade(req, socket, head);
  });
}
export default defineConfig({
  plugins: [
    {
      name: "lopi-room",
      configureServer: attach,
      configurePreviewServer: attach,
    },
  ],
});
