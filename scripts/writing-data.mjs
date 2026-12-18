import {
  readFileSync,
  writeFileSync,
  readdirSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { bucket } from "../app/writing.mjs";
const src = "node_modules/hanzi-writer-data",
  dest = "public/strokes";
const chunks = new Map();
const notice =
  "36Chinese, 2026-12-18: grouped unaltered Hanzi Writer Data 2.0.1 glyphs by code point. Arphic Technology © 1999. Arphic Public License: /strokes/ARPHICPL.TXT";
const characters = {};
for (const file of readdirSync(src).sort()) {
  if (!/^\p{Script=Han}\.json$/u.test(file)) continue;
  const char = file.slice(0, -5);
  const data = JSON.parse(readFileSync(src + "/" + file, "utf8"));
  if (!data.strokes?.length || data.strokes.length !== data.medians.length)
    throw Error(file);
  const group = bucket(char);
  if (!chunks.has(group)) chunks.set(group, { notice });
  chunks.get(group)[char] = data;
  characters[char] = data.strokes.length;
}
mkdirSync(dest, { recursive: true });
copyFileSync(src + "/ARPHICPL.TXT", dest + "/ARPHICPL.TXT");
copyFileSync(
  "node_modules/hanzi-writer/LICENSE",
  dest + "/hanzi-writer-license.txt",
);
for (const [id, group] of chunks)
  writeFileSync(dest + "/" + id + ".json", JSON.stringify(group));
writeFileSync(dest + "/index.json", JSON.stringify({ notice, characters }));
console.log(
  Object.keys(characters).length,
  "characters in",
  chunks.size,
  "stroke bundles",
);
