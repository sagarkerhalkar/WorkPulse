/** All dates are shown in IST (proposal §11), whatever the viewer's device time zone. */
export const TZ = "Asia/Kolkata";

const f = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, ...opts });
const dShort = f({ day: "numeric", month: "short" });
const dLong = f({ day: "numeric", month: "long", year: "numeric" });
const dTime = f({ day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
const dFull = f({ weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

export const fmtDay = (d: string | number | Date) => dShort.format(new Date(d));
export const fmtDate = (d: string | number | Date) => dLong.format(new Date(d));
export const fmtDateTime = (d: string | number | Date) => dTime.format(new Date(d)).replace(" am", " AM").replace(" pm", " PM");
export const fmtFull = (d: string | number | Date) => dFull.format(new Date(d)).replace(" am", " AM").replace(" pm", " PM");

/** "in 2 days", "3 days late", "today" */
export function relDeadline(deadline: string, now = Date.now()) {
  const ms = +new Date(deadline) - now;
  const h = Math.round(Math.abs(ms) / 3_600_000);
  const d = Math.round(Math.abs(ms) / 86_400_000);
  const span = h < 24 ? `${h}h` : `${d} day${d === 1 ? "" : "s"}`;
  return ms >= 0 ? `due in ${span}` : `${span} late`;
}

/** "2026-12-24T18:00" (datetime-local, IST) -> ISO string */
export const fromLocalIST = (v: string) => new Date(`${v.length === 10 ? `${v}T18:00` : v}:00+05:30`).toISOString();
/** ISO -> "2026-12-24T18:00" in IST for <input type=datetime-local> */
export function toLocalIST(isoStr: string) {
  const p = Object.fromEntries(
    f({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(isoStr)).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}

/** "5m ago", "3h ago", "2d ago" */
export function ago(d: string | number | Date, now = Date.now()) {
  const s = Math.max(0, (now - +new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return fmtDay(d);
}
