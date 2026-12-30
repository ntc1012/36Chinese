import { supabase } from "../account";
import type { signals } from "../diagnostics";
import type { categories } from "../beta";

export const states = {
  new: "Mới",
  working: "Đang xử lý",
  resolved: "Đã xử lý",
  dismissed: "Bỏ qua",
};
export const priorities = {
  urgent: "Khẩn cấp",
  high: "Cao",
  normal: "Bình thường",
  low: "Thấp",
};
export type Ticket = {
  id: string;
  revision: number;
  created_at: string;
  updated_at: string | null;
  status: keyof typeof states;
  priority: keyof typeof priorities;
  category: keyof typeof categories;
  subject: string;
  message: string;
  note: string;
  page: string;
  version: string;
};
export type Summary = {
  time: string;
  users: number;
  synced: number;
  plans: number;
  active7: number;
  active30: number;
  daily: { d: string; active: number; joined: number }[];
  total: number;
  new: number;
  working: number;
  urgent: number;
  incidents: {
    kind: keyof typeof signals;
    screen: number;
    version: string;
    hits: number;
    latest: string;
  }[];
};
export type Inbox = { total: number; items: Ticket[] };

export class PortalError extends Error {}
export async function portal<T>(
  action: "list" | "summary" | "edit",
  args: Record<string, unknown> = {},
) {
  const client = supabase();
  if (!client) throw new Error();
  const { data, error } = await client
    .rpc("admin_portal", { action, args })
    .abortSignal(AbortSignal.timeout(15000));
  if (error) throw new PortalError(error.code);
  if (data == null) throw new Error();
  return data as T;
}
export const stamp = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const forbidden = (e: unknown) =>
  e instanceof PortalError &&
  ["42501", "PGRST301", "PGRST303"].includes(e.message);
