import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { wikilinkPlugin, obsidianImagePlugin, calloutPlugin } from "./src/plugins/remark-obsidian.mjs";

export default defineConfig({
  integrations: [mdx()],
  vite: {
    optimizeDeps: {
      // 懒加载的 ascii.rest pieces 是运行时才发现的依赖，预构建进缓存
      // 避免 dev 下首次访问时 chunk 缺失
      include: [
        "ascii.rest/pieces/glitch",
        "ascii.rest/pieces/marquee",
        "ascii.rest/pieces/not-found",
        "ascii.rest/pieces/calendar",
        "ascii.rest/pieces/digital-clock",
        "ascii.rest/pieces/bar-chart",
        "ascii.rest/pieces/arch-linux",
        "ascii.rest/pieces/aurora-fjord",
        "ascii.rest/pieces/tokyo-rain",
        "ascii.rest/pieces/misty-forest",
        "ascii.rest/pieces/alpine-dawn",
        "ascii.rest/pieces/kyoto-dusk",
        "ascii.rest/pieces/earthrise",
        "ascii.rest/pieces/doom-fire",
        "ascii.rest/pieces/starfield",
        "ascii.rest/pieces/black-hole",
        "ascii.rest/pieces/tesseract",
        "ascii.rest/pieces/matrix-rain",
        "ascii.rest/pieces/donut",
        "ascii.rest/kit",
      ],
    },
  },
  site: "https://lug3zz.github.io",
  markdown: {
    remarkPlugins: [wikilinkPlugin, obsidianImagePlugin, calloutPlugin],
  },
});
