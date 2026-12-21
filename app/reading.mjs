import content from "./reading.json" with { type: "json" };
export const readings = content.data;
export function passage(article, byId) {
  return article.lines.map(([line, vi]) => {
    const words = line.split(" ").map((key) => {
      if (!/\p{Script=Han}/u.test(key) && !key.startsWith("hsk30-"))
        return { text: key };
      const row = byId.get(key);
      const gloss = content.extra[key];
      if (!row && !gloss) throw Error("Missing reading word " + key);
      const text = row?.[0] ?? key;
      const pinyin = gloss?.[0] ?? row[1],
        meaning = gloss?.[1] ?? row[2];
      return {
        text,
        pinyin,
        meaning,
        key,
        level: row?.[5],
        custom: !row ? [text, pinyin, meaning] : undefined,
        note: row && gloss ? meaning : undefined,
      };
    });
    return { words, vi, zh: words.map((w) => w.text).join("") };
  });
}
export function entryId(word, deckId) {
  return word.custom ? "own:" + deckId + ":reading:" + word.key : word.key;
}
export function addWord(word, id, name) {
  return {
    type: "deck",
    id,
    add: true,
    ...(name ? { create: true, name } : {}),
    items: {
      [entryId(word, id)]: word.custom
        ? { custom: word.custom }
        : word.note
          ? { note: word.note }
          : {},
    },
  };
}
