"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";

type DialogState =
  | {
      kind: "confirm";
      message: string;
      confirmLabel: string;
      resolve: (value: boolean) => void;
    }
  | {
      kind: "prompt";
      title: string;
      value: string;
      maxLength: number;
      resolve: (value: string | null) => void;
    };

type ModalApi = {
  askConfirm: (message: string, confirmLabel?: string) => Promise<boolean>;
  askPrompt: (
    title: string,
    initialValue?: string,
    maxLength?: number,
  ) => Promise<string | null>;
};

const ModalContext = createContext<ModalApi>({
  askConfirm: async () => false,
  askPrompt: async () => null,
});

export function useModal() {
  return useContext(ModalContext);
}

export function ModalProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DialogState | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const settledRef = useRef(false);

  const closeWith = useCallback((result: boolean | string | null) => {
    setState((current) => {
      if (current && !settledRef.current) {
        settledRef.current = true;
        if (current.kind === "confirm") current.resolve(Boolean(result));
        else current.resolve(typeof result === "string" ? result : null);
      }
      return null;
    });
  }, []);

  const askConfirm = useCallback(
    (message: string, confirmLabel = "Xác nhận") =>
      new Promise<boolean>((resolve) => {
        settledRef.current = false;
        setState({ kind: "confirm", message, confirmLabel, resolve });
      }),
    [],
  );

  const askPrompt = useCallback(
    (title: string, initialValue = "", maxLength = 70) =>
      new Promise<string | null>((resolve) => {
        settledRef.current = false;
        setState({
          kind: "prompt",
          title,
          value: initialValue,
          maxLength,
          resolve,
        });
      }),
    [],
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (state) {
      if (!el.open) el.showModal();
      if (state.kind === "prompt") {
        requestAnimationFrame(() => {
          inputRef.current?.focus();
          inputRef.current?.select();
        });
      }
    } else if (el.open) {
      el.close();
    }
  }, [state]);

  const trimmed = state?.kind === "prompt" ? state.value.trim() : "";

  return (
    <ModalContext.Provider value={{ askConfirm, askPrompt }}>
      {children}
      <dialog
        ref={dialogRef}
        className="modalDialog"
        aria-label={
          state?.kind === "prompt"
            ? state.title
            : state?.kind === "confirm"
              ? "Xác nhận"
              : undefined
        }
        onCancel={(e) => {
          e.preventDefault();
          closeWith(state?.kind === "confirm" ? false : null);
        }}
      >
        {state && (
          <>
            <div className="row">
              <strong>
                {state.kind === "prompt" ? state.title : "Xác nhận"}
              </strong>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() =>
                  closeWith(state.kind === "confirm" ? false : null)
                }
              >
                <X size={18} />
              </button>
            </div>
            {state.kind === "confirm" ? (
              <div className="modalBody">
                <p>{state.message}</p>
                <div className="actions">
                  <button type="button" onClick={() => closeWith(false)}>
                    Hủy
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => closeWith(true)}
                  >
                    {state.confirmLabel}
                  </button>
                </div>
              </div>
            ) : (
              <form
                className="modalBody"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!trimmed) return;
                  closeWith(trimmed.slice(0, state.maxLength));
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={state.value}
                  maxLength={state.maxLength}
                  placeholder="Nhập tên…"
                  onChange={(e) =>
                    setState((prev) =>
                      prev && prev.kind === "prompt"
                        ? { ...prev, value: e.target.value }
                        : prev,
                    )
                  }
                />
                <div className="actions">
                  <button type="button" onClick={() => closeWith(null)}>
                    Hủy
                  </button>
                  <button type="submit" className="primary" disabled={!trimmed}>
                    Lưu
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </dialog>
    </ModalContext.Provider>
  );
}
