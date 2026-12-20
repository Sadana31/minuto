import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';

export default function CoverageRadar({ modules }: { modules: { module: string; coverage: number }[] }) {
  // A radar needs at least three axes to have a shape.
  if (modules.length < 3) {
    return <ul className="space-y-2">{modules.map((m) => (
      <li key={m.module} className="text-sm">{m.module}: {m.coverage}%
        <div className="h-2 rounded bg-brand-soft"><div className="h-2 rounded bg-brand" style={{ width: `${m.coverage}%` }} /></div>
      </li>))}</ul>;
  }
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={modules} outerRadius="70%">
        <PolarGrid />
        <PolarAngleAxis dataKey="module" tick={{ fontSize: 12 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar name="Coverage %" dataKey="coverage" stroke="#5b4be1" fill="#5b4be1" fillOpacity={0.35} />
        <Tooltip />
      </RadarChart>
    </ResponsiveContainer>
  );
}
