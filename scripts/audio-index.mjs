// Run with a checkout of hugolpz/audio-cmn. Only Git tree metadata is needed.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const rev = "3b48e380c5eb5d23c1d3d815d52c182a812c81c8";
const list = execFileSync(
  "git",
  [
    "-C",
    process.argv[2],
    "-c",
    "core.quotePath=false",
    "ls-tree",
    "--name-only",
    rev + ":64k/hsk",
  ],
  { encoding: "utf8" },
);
const words = list
  .trim()
  .split(/\r?\n/)
  .filter((n) => n.startsWith("cmn-") && n.endsWith(".mp3"))
  .map((n) => n.slice(4, -4));
if (words.length !== 8596) throw Error("Unexpected Audio-CMN tree");
const local = readdirSync("public/pinyin")
  .filter((n) => n.endsWith(".mp3"))
  .map((n) => n.slice(0, -4));
const rows = JSON.parse(readFileSync("public/hsk.json", "utf8"));
const readings = new Map(),
  ambiguous = new Set();
for (const [h, p] of rows) {
  if (readings.has(h) && readings.get(h) !== p) ambiguous.add(h);
  readings.set(h, p);
}
writeFileSync(
  "app/audio-index.json",
  JSON.stringify({ rev, words, local, ambiguous: [...ambiguous] }) + "\n",
);
