interface Props {
  items: string[];
  className?: string;
  speed?: number;
}

export default function Marquee({ items, className = "" }: Props) {
  const doubled = [...items, ...items];

  return (
    <div className={`overflow-hidden border-y border-iron bg-charcoal py-3.5 ${className}`}>
      <div
        className="flex whitespace-nowrap animate-marquee"
        style={{ width: "max-content" }}
      >
        {doubled.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-5 px-7">
            <span className="text-2xs font-semibold tracking-widest uppercase text-mist">
              {item}
            </span>
            <span className="text-gold/40 text-[0.5rem] leading-none">◆</span>
          </span>
        ))}
      </div>
    </div>
  );
}
