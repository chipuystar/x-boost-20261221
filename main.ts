// Boost X entry for make.fun: hand POSTS.json to the output directory.
// The house reads the post list from the repository itself; this program
// only proves the list is well formed and copies it byte for byte.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const repoDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(repoDir, "POSTS.json");

const raw = readFileSync(sourcePath, "utf8");
const parsed: unknown = JSON.parse(raw);

if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  throw new Error("POSTS.json must be an object with a posts list");
}

const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("posts must list between 1 and 4 post addresses");
}

const addressPattern =
  /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/status\/(\d+)$/;
const seenIds = new Set<string>();
let handle: string | null = null;

for (const post of posts) {
  if (typeof post !== "string") {
    throw new Error("every post address must be a string");
  }
  const match = addressPattern.exec(post.trim());
  if (match === null) {
    throw new Error(`not an X post address: ${post}`);
  }
  const [, postHandle, postId] = match;
  if (handle === null) {
    handle = postHandle.toLowerCase();
  } else if (postHandle.toLowerCase() !== handle) {
    throw new Error("all posts must come from one X account");
  }
  if (seenIds.has(postId)) {
    throw new Error(`post ${postId} is listed twice`);
  }
  seenIds.add(postId);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, join(outputDir, "POSTS.json"));
console.log(`copied ${posts.length} post address(es) to ${outputDir}`);
