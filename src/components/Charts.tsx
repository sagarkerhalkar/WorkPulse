"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const tip = {
  contentStyle: { background: "rgba(17,20,42,.95)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 12, color: "#fff", fontSize: 12 },
  labelStyle: { color: "rgba(255,255,255,.6)" },
  cursor: { stroke: "rgba(255,255,255,.15)" },
};
const axis = { stroke: "rgba(255,255,255,.35)", fontSize: 11, tickLine: false, axisLine: false };

export function TrendChart({ data }: { data: { label: string; assigned: number; closed: number; onTime: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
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
