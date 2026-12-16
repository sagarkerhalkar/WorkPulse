import "server-only";
import { isSupabaseConfigured } from "./config";
import { demoPeople, demoSeed } from "./demo-data";
import { supabaseAdmin } from "./supabase";
import type { Activity, Department, Employee, ExtensionRequest, Meeting, NotificationLog, Subtask, Task } from "./types";

/**
 * One tiny storage API used by all business logic.
 *  - Supabase configured  -> Postgres tables (see supabase/schema.sql)
 *  - not configured       -> in-memory demo data (resets when the server restarts)
 * Filtering/sorting happens in code: fine for an organisation-sized dataset (thousands of tasks).
 */

export interface Tables {
  departments: Department;
  employees: Employee;
  tasks: Task;
  subtasks: Subtask;
  activity: Activity;
  extension_requests: ExtensionRequest;
  meetings: Meeting;
  notification_log: NotificationLog;
}
export type TableName = keyof Tables;
type Where<T> = Partial<Record<keyof T, string | boolean | null>>;

type DemoDB = { [K in TableName]: Tables[K][] };
const g = globalThis as unknown as { __ccDemo?: DemoDB; __ccDemoVersion?: string };
/** Changes whenever the demo team changes, so a running dev server picks up new demo data after `git pull`. */
const DEMO_VERSION = demoPeople.map((p) => `${p.id}:${p.name}:${p.role}`).join("|");
function demo(): DemoDB {
  if (!g.__ccDemo || g.__ccDemoVersion !== DEMO_VERSION) {
    g.__ccDemo = demoSeed();
    g.__ccDemoVersion = DEMO_VERSION;
  }
  return g.__ccDemo;
}

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

const matches = <T>(row: T, where?: Where<T>) => !where || Object.entries(where).every(([k, v]) => (row as Record<string, unknown>)[k] === v);

export async function all<K extends TableName>(table: K, where?: Where<Tables[K]>): Promise<Tables[K][]> {
  if (!isSupabaseConfigured) return (demo()[table] as Tables[K][]).filter((r) => matches(r, where));
  let q = supabaseAdmin().from(table).select("*");
  for (const [k, v] of Object.entries(where ?? {})) q = v === null ? q.is(k, null) : q.eq(k, v as string | boolean);
  const { data, error } = await q.limit(20000);
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []) as Tables[K][];
}

export async function one<K extends TableName>(table: K, id: string): Promise<Tables[K] | null> {
  if (!isSupabaseConfigured) return ((demo()[table] as Tables[K][]).find((r) => (r as { id: string }).id === id) ?? null);
  const { data, error } = await supabaseAdmin().from(table).select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data as Tables[K]) ?? null;
}

export async function insert<K extends TableName>(table: K, row: Omit<Tables[K], "id"> & { id?: string }): Promise<Tables[K]> {
  if (!isSupabaseConfigured) {
    const full = { id: newId(), ...row } as Tables[K];
    (demo()[table] as Tables[K][]).push(full);
    return full;
  }
  const { data, error } = await supabaseAdmin().from(table).insert(row as never).select().single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data as Tables[K];
}

export async function update<K extends TableName>(table: K, id: string, patch: Partial<Tables[K]>): Promise<Tables[K]> {
  if (!isSupabaseConfigured) {
    const row = (demo()[table] as Tables[K][]).find((r) => (r as { id: string }).id === id);
    if (!row) throw new Error(`${table}: ${id} not found`);
    Object.assign(row as object, patch);
    return row;
  }
  const { data, error } = await supabaseAdmin().from(table).update(patch as never).eq("id", id).select().single();
  if (error) throw new Error(`${table}: ${error.message}`);
  return data as Tables[K];
}

export async function remove(table: TableName, id: string) {
  if (!isSupabaseConfigured) {
    const arr = demo()[table] as { id: string }[];
    const i = arr.findIndex((r) => r.id === id);
    if (i >= 0) arr.splice(i, 1);
    return;
  }
  const { error } = await supabaseAdmin().from(table).delete().eq("id", id);
  if (error) throw new Error(`${table}: ${error.message}`);
}
