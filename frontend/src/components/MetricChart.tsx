import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Metric = { precision: number; recall: number; f1: number };

type MetricChartProps = {
  systems: Record<string, Metric>;
  labels: { rules: string; ml: string; hybrid: string };
  title: string;
};

export function MetricChart({ systems, labels, title }: MetricChartProps) {
  const names: Record<string, string> = {
    rules_only: labels.rules,
    ml_only: labels.ml,
    hybrid: labels.hybrid,
  };
  const data = Object.entries(systems).map(([system, metrics]) => ({
    system: names[system] ?? system,
    Precision: metrics.precision,
    Recall: metrics.recall,
    F1: metrics.f1,
  }));
  return (
    <div className="metric-chart" role="img" aria-label={title}>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#64748b55" />
          <XAxis dataKey="system" tick={{ fill: "currentColor", fontSize: 12 }} />
          <YAxis domain={[0, 1]} tick={{ fill: "currentColor", fontSize: 12 }} />
          <Tooltip formatter={(value) => Number(value).toFixed(3)} />
          <Legend />
          <Bar dataKey="Precision" fill="#9bbcff" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Recall" fill="#ffc56d" radius={[4, 4, 0, 0]} />
          <Bar dataKey="F1" fill="#a78bfa" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
