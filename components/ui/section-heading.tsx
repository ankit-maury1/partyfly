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
      <div className={`flex mb-3 ${center ? "justify-center" : "justify-start"}`}>
        <div
          className="h-0.5 w-8 rounded-full bg-pf-accent"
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

