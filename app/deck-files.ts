import Papa from "papaparse";
export function parseText(s: string) {
  const result = Papa.parse<string[]>(s.trim(), {
    delimiter: s.includes("\t")
      ? "\t"
      : s.includes(",") && !s.includes(";")
        ? ","
        : "",
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", "\t", ";"],
  });
  if (result.errors.some((e) => e.type !== "Delimiter")) throw Error("CSV");
  return result.data;
}
export async function readFile(file: File) {
  if (file.size > 2_000_000) throw Error("size");
  if (/\.xlsx$/i.test(file.name))
    return (await import("read-excel-file/browser")).readSheet(file);
  return parseText(await file.text());
}
export async function download(name: string, rows: string[][], xlsx: boolean) {
  const data = [
    ["Chữ Hán", "Pinyin", "Nghĩa", "Ghi chú", "Khó", "Lưu trữ"],
    ...rows,
  ];
  const safe = name.replace(/[^\p{L}\p{N} _-]/gu, "_");
  if (xlsx) {
    const write = (await import("write-excel-file/browser")).default;
    await write(
      data.map((row) => row.map((value) => ({ value, type: String }))),
    ).toFile(safe + ".xlsx");
    return;
  }
  const url = URL.createObjectURL(
    new Blob(["\ufeff", Papa.unparse(data, { escapeFormulae: true })], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = safe + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
