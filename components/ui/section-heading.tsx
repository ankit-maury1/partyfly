export default function SectionHeading({
  label,
  heading,
  subtitle,
  center = true,
}: {
  label?: string;
  heading: string;
  subtitle?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "mb-6 text-center" : "mb-6"}>
      {label && (
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-pf-accent">
          {label}
        </p>
      )}
      <h2 className="mb-2 text-2xl font-extrabold text-(--pf-text) sm:text-3xl lg:text-4xl">
        {heading}
      </h2>
      {/* Antique Gold decorative underline flourish */}
      <div className={`flex mb-3 ${center ? "justify-center" : "justify-start"}`}>
        <div
          className="h-0.5 w-16 rounded-full"
          style={{ background: "var(--pf-gold, #D4AF37)" }}
        />
        <div
          className="mx-1.5 h-0.5 w-3 rounded-full opacity-60"
          style={{ background: "var(--pf-gold, #D4AF37)" }}
        />
        <div
          className="h-0.5 w-1.5 rounded-full opacity-30"
          style={{ background: "var(--pf-gold, #D4AF37)" }}
        />
      </div>
      {subtitle && (
        <p className="mx-auto max-w-2xl text-sm text-pf-text-secondary sm:text-base">
          {subtitle}
        </p>
      )}
    </div>
  );
}

