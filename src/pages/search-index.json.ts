import { readFileSync } from "fs";
import { join } from "path";
import { getCollection } from "astro:content";

// Build-time search index served as a standalone JSON file so that the ~50KB
// payload is fetched on demand (by /search and the grep command) instead of
// being inlined into every page. Password-protected posts keep their metadata
// but never expose article content.
export async function GET() {
  const posts = (await getCollection("blog")).filter(p => !p.data.draft);
  const index = posts.map((p) => {
    const locked = !!p.data.password;
    let content = "";
    if (!locked) {
      try {
        content = readFileSync(join(process.cwd(), "src/content/blog", p.id), "utf-8")
          .replace(/---[\s\S]*?---/, "")
          .trim();
      } catch (_) {}
    }
    return {
      slug: p.slug,
      title: p.data.title,
      description: p.data.description ?? "",
      tags: p.data.tags ?? [],
      date: p.data.date.toISOString().slice(0, 10),
      locked,
      content,
    };
  });
  return new Response(JSON.stringify(index), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
