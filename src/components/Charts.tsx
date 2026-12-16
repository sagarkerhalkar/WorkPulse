"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tip = {
  contentStyle: { background: "rgba(17,20,42,.95)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, color: "#fff", fontSize: 12 },
  labelStyle: { color: "rgba(255,255,255,.6)" },
  cursor: { stroke: "rgba(255,255,255,.15)" },
};
const axis = { stroke: "rgba(255,255,255,.35)", fontSize: 11, tickLine: false, axisLine: false };

export function TrendChart({ data, height = 240 }: { data: { label: string; assigned: number; closed: number; onTime: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="gA" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient>
          <linearGradient id="gC" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tip} />
        <Area type="monotone" dataKey="assigned" name="Assigned" stroke="#818cf8" strokeWidth={2.5} fill="url(#gA)" animationDuration={1400} />
        <Area type="monotone" dataKey="closed" name="Closed" stroke="#22d3ee" strokeWidth={2.5} fill="url(#gC)" animationDuration={1600} />
        <Area type="monotone" dataKey="onTime" name="Closed on time" stroke="#34d399" strokeWidth={2} fill="none" strokeDasharray="5 4" animationDuration={1800} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

const STATUS_COLORS = ["#34d399", "#818cf8", "#64748b", "#fbbf24", "#fb7185"];

export function StatusDonut({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={68} outerRadius={95} paddingAngle={3} stroke="none" animationDuration={1200}>
            {data.map((_, i) => <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />)}
          </Pie>
          <Tooltip {...tip} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div><p className="font-display text-3xl font-semibold">{total}</p><p className="text-xs text-white/45">tasks</p></div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {data.map((d, i) => (
          <div key={d.name} className="flex items-center gap-2 text-white/65">
            <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[i % STATUS_COLORS.length] }} />
            {d.name}<span className="ml-auto tabular-nums text-white/45">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DeptBars({ data }: { data: { department: string; completionRate: number; onTimeRate: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(180, data.length * 48)}>
      <BarChart data={data} layout="vertical" margin={{ left: 10, right: 16 }}>
        <CartesianGrid stroke="rgba(255,255,255,.05)" horizontal={false} />
        <XAxis type="number" domain={[0, 100]} unit="%" {...axis} />
        <YAxis type="category" dataKey="department" width={96} {...axis} />
        <Tooltip {...tip} cursor={{ fill: "rgba(255,255,255,.04)" }} />
        <Bar dataKey="completionRate" name="Completion %" fill="#818cf8" radius={[0, 6, 6, 0]} barSize={12} animationDuration={1200} />
        <Bar dataKey="onTimeRate" name="On time %" fill="#22d3ee" radius={[0, 6, 6, 0]} barSize={12} animationDuration={1400} />
      </BarChart>
    </ResponsiveContainer>
  );
}

const legend = { wrapperStyle: { fontSize: 11, color: "rgba(255,255,255,.6)" }, iconType: "circle" as const, iconSize: 8 };

/** Department radar: completion, on-time, acknowledgement speed, delivery speed. */
export function DeptRadar({ data }: { data: { short: string; completion: number; onTime: number; ackSpeed: number; speed: number }[] }) {
  const rows = [
    { m: "Completion", ...Object.fromEntries(data.map((d) => [d.short, d.completion])) },
    { m: "On time", ...Object.fromEntries(data.map((d) => [d.short, d.onTime])) },
    { m: "Ack < 24h", ...Object.fromEntries(data.map((d) => [d.short, d.ackSpeed])) },
    { m: "Speed", ...Object.fromEntries(data.map((d) => [d.short, d.speed])) },
  ];
  const colors = ["#818cf8", "#22d3ee", "#34d399", "#fbbf24", "#fb7185", "#c084fc", "#38bdf8"];
  return (
    <ResponsiveContainer width="100%" height={300}>
      <RadarChart data={rows} outerRadius="72%">
        <PolarGrid stroke="rgba(255,255,255,.1)" />
        <PolarAngleAxis dataKey="m" tick={{ fill: "rgba(255,255,255,.6)", fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        {data.slice(0, 7).map((d, i) => <Radar key={d.short} name={d.short} dataKey={d.short} stroke={colors[i]} fill={colors[i]} fillOpacity={0.12} strokeWidth={2} animationDuration={1200 + i * 150} />)}
        <Legend {...legend} />
        <Tooltip {...tip} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

/** Open work per person by state. */
export function WorkloadBars({ data }: { data: { name: string; overdue: number; review: number; progress: number; waiting: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(200, data.length * 30)}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 12 }}>
        <CartesianGrid stroke="rgba(255,255,255,.05)" horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...axis} />
        <YAxis type="category" dataKey="name" width={70} {...axis} />
        <Tooltip {...tip} cursor={{ fill: "rgba(255,255,255,.04)" }} />
        <Legend {...legend} />
        <Bar dataKey="overdue" name="Overdue" stackId="a" fill="#fb7185" animationDuration={900} />
        <Bar dataKey="progress" name="In progress" stackId="a" fill="#818cf8" animationDuration={1100} />
        <Bar dataKey="waiting" name="Not started" stackId="a" fill="#64748b" animationDuration={1300} />
        <Bar dataKey="review" name="Under review" stackId="a" fill="#fbbf24" radius={[0, 5, 5, 0]} animationDuration={1500} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AgingBars({ data }: { data: { bucket: string; value: number; tone: string }[] }) {
  const c = (t: string) => (t === "late" ? "#fb7185" : t === "soon" ? "#fbbf24" : "#34d399");
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ left: -20, right: 6, top: 8 }}>
        <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
        <XAxis dataKey="bucket" {...axis} interval={0} tick={{ fill: "rgba(255,255,255,.45)", fontSize: 10 }} height={46} angle={-25} textAnchor="end" />
        <YAxis allowDecimals={false} {...axis} />
        <Tooltip {...tip} cursor={{ fill: "rgba(255,255,255,.04)" }} />
        <Bar dataKey="value" name="Tasks" radius={[6, 6, 0, 0]} animationDuration={1200}>{data.map((d, i) => <Cell key={i} fill={c(d.tone)} />)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data, colors, center, height = 200 }: { data: { name: string; value: number }[]; colors: string[]; center?: { value: string; label: string }; height?: number }) {
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={3} stroke="none" animationDuration={1200}>
            {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
          </Pie>
          <Tooltip {...tip} />
        </PieChart>
      </ResponsiveContainer>
      {center && <div className="pointer-events-none absolute inset-0 grid place-items-center text-center"><div><p className="font-display text-2xl font-semibold">{center.value}</p><p className="text-[11px] text-white/45">{center.label}</p></div></div>}
      <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-white/60">{data.map((d, i) => <span key={d.name} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: colors[i % colors.length] }} />{d.name} {d.value}</span>)}</div>
    </div>
  );
}

/** Weekly execution: bars for assigned/closed, line-style area for on-time %. */
export function ExecutionTrend({ data }: { data: { label: string; assigned: number; closed: number; onTimeRate: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={data} margin={{ left: -18, right: 6, top: 8 }}>
        <defs>
          <linearGradient id="et1" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#818cf8" stopOpacity={0.55} /><stop offset="100%" stopColor="#818cf8" stopOpacity={0} /></linearGradient>
          <linearGradient id="et2" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} /><stop offset="100%" stopColor="#22d3ee" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,.05)" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis yAxisId="l" allowDecimals={false} {...axis} />
        <YAxis yAxisId="r" orientation="right" domain={[0, 100]} unit="%" {...axis} width={36} />
        <Tooltip {...tip} />
        <Legend {...legend} />
        <Area yAxisId="l" type="monotone" dataKey="assigned" name="Assigned" stroke="#818cf8" strokeWidth={2.5} fill="url(#et1)" animationDuration={1400} />
        <Area yAxisId="l" type="monotone" dataKey="closed" name="Closed" stroke="#22d3ee" strokeWidth={2.5} fill="url(#et2)" animationDuration={1700} />
        <Area yAxisId="r" type="monotone" dataKey="onTimeRate" name="On-time %" stroke="#34d399" strokeWidth={2} strokeDasharray="5 4" fill="none" animationDuration={2000} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
