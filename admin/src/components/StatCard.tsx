type Props = {
  label: string;
  value: string | number;
  sub?: string;
};

export function StatCard({ label, value, sub }: Props) {
  return (
    <div className="rounded-12 bg-charcoal border border-iron p-5 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wider text-mist">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-snow">{value}</p>
      {sub && <p className="mt-1 text-xs text-mist">{sub}</p>}
    </div>
  );
}
