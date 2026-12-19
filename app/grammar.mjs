export function shuffleChunks(chunks) {
  const result = chunks.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[j], result[i]] = [result[i], result[j]];
  }
  if (result.join("") === chunks.join("")) result.push(result.shift());
  return result;
}
export function gradeGrammar(item, choice, parts) {
  return [
    choice === item.answer,
    parts.join("") === item.example.replaceAll(" ", ""),
  ];
}
export function sentence(item) {
  return (
    item.example.replaceAll(" ", "") +
    ({ "?": "？", "!": "！" }[item.pinyin.at(-1)] || "。")
  );
}
