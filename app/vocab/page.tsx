"use client";
import { Library } from "../library";
import { CatalogGate, useStudy } from "../study-shell";

export default function VocabPage() {
  const { catalog, p, start, renderRows } = useStudy();
  return (
    <CatalogGate>
      <Library index={catalog} p={p} start={start} renderRows={renderRows} />
    </CatalogGate>
  );
}
