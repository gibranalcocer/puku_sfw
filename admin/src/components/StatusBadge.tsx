import clsx from "clsx";

type Props = {
  label: string;
  className?: string;
};

export function StatusBadge({ label, className }: Props) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider",
        className,
      )}
    >
      {label}
    </span>
  );
}
