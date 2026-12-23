"use client";
import { applyToneToLast } from "./pinyin.mjs";

type ToneKey = 1 | 2 | 3 | 4 | "ü";

const KEYS: { tone: ToneKey; label: string; badge?: string; title: string }[] = [
  { tone: 1, badge: "1", label: "ā", title: "Thanh 1 (ngang)" },
  { tone: 2, badge: "2", label: "á", title: "Thanh 2 (sắc)" },
  { tone: 3, badge: "3", label: "ǎ", title: "Thanh 3 (hỏi)" },
  { tone: 4, badge: "4", label: "à", title: "Thanh 4 (huyền)" },
  { tone: "ü", label: "ü", title: "Chữ ü (hoặc gõ v)" },
];

type Props = {
  value: string;
  onChange: (next: string) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
};

export function PinyinBar({ value, onChange, inputRef }: Props) {
  return (
    <div className="pinyinHelper">
      <div className="pinyinBar" role="group" aria-label="Gắn dấu thanh Pinyin">
        {KEYS.map((k) => (
          <button
            key={String(k.tone)}
            type="button"
            title={k.title}
            aria-label={k.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange(applyToneToLast(value, k.tone));
              inputRef?.current?.focus();
            }}
          >
            {k.badge && <small>{k.badge}</small>}
            <span>{k.label}</span>
          </button>
        ))}
      </div>
      <small className="pinyinTip">
        Mẹo: gõ số 1–4 sau âm tiết (hao3 ting1 → hǎo tīng · v → ü)
      </small>
    </div>
  );
}
