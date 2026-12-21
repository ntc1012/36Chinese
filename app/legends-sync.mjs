import {
  wallet,
  snapshot,
  upgrade,
  idle,
  rewardWord,
  encode,
} from "./legends-economy.mjs";

// Each installation numbers its commands. A lost acknowledgement can be retried
// against any newer revision without crediting the same attack or answer twice.
export function replay(remote, change) {
  const { device, seed, ops } = change;
  const w = wallet(remote?.wallet ?? seed);
  const seen = { ...remote?.seen };
  let last = seen[device] ?? 0;
  for (const op of ops) {
    if (op.seq <= last) continue;
    if (op.seq !== last + 1) throw new Error("Missing game operation");
    if (op.type === "time" && op.ms <= 30000) idle(w, op.ms);
    else if (op.type === "answer") rewardWord(w, op.event);
    else if (op.type === "buy") {
      // Only honor the quoted price. A concurrent purchase may have raised it.
      if (w[op.key]?.toString() === op.from) upgrade(w, op.key, op.count);
    } else throw new Error("Unknown game operation");
    last = op.seq;
  }
  seen[device] = last;
  return { wallet: snapshot(w), seen };
}

export function openLedger(account) {
  const key = "36chinese.legends.v3." + account;
  let raw = null,
    saved = true,
    data;
  try {
    raw = localStorage.getItem(key);
    data = JSON.parse(raw);
    if (!data) {
      const previous = JSON.parse(
        localStorage.getItem("36chinese.legends.v2." + account),
      );
      data = { seed: previous ?? undefined, w: previous };
    }
  } catch {
    saved = false;
  }
  return {
    key,
    raw,
    saved,
    device: data?.device ?? crypto.randomUUID(),
    seq: data?.seq ?? 0,
    seed: data?.seed,
    ops: data?.ops ?? [],
    w: wallet(data?.w),
  };
}
export function persist(s) {
  if (!s.saved) return true;
  try {
    if (localStorage.getItem(s.key) !== s.raw) return false;
    const { device, seq, seed, ops, w } = s;
    const raw = encode({ device, seq, seed, ops, w });
    if (s.raw !== raw) {
      localStorage.setItem(s.key, raw);
      s.raw = raw;
    }
  } catch {
    s.saved = false;
  }
  return true;
}
export function enqueue(s, command) {
  const tail = s.ops.at(-1);
  if (
    command.type === "time" &&
    tail?.type === "time" &&
    !tail.sealed &&
    tail.ms + command.ms <= 30000
  ) {
    tail.ms += command.ms;
  } else s.ops.push({ ...command, seq: ++s.seq });
}
export function batch(s) {
  for (const op of s.ops) op.sealed = true;
  return {
    type: "legends",
    device: s.device,
    seed: s.seed,
    ops: s.ops.slice(),
  };
}
export function reconcile(s, remote) {
  if (!remote) return false;
  const before = encode(wallet(s.w));
  s.seq = Math.max(s.seq, remote.seen[s.device] ?? 0);
  s.ops = s.ops.filter((op) => op.seq > (remote.seen[s.device] ?? 0));
  s.seed = undefined;
  const merged = replay(remote, s);
  Object.assign(s.w, wallet(merged.wallet));
  return before !== encode(s.w);
}
