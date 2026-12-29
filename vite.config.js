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
      name: "preload-physics",
      apply: "build",
      transformIndexHtml(html, ctx) {
        const path = Object.keys(ctx.bundle ?? {}).find((file) =>
          /rapier-[^/]+\.js$/.test(file),
        );
        return path
          ? [
              {
                tag: "link",
                attrs: {
                  rel: "modulepreload",
                  crossorigin: "anonymous",
                  href: "/" + path,
                },
                injectTo: "head",
              },
            ]
          : html;
      },
    },
    {
      name: "lopi-room",
      configureServer: attach,
      configurePreviewServer: attach,
    },
  ],
});
