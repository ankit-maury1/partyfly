
interface TrustItem {
  icon: (props: { className?: string }) => React.JSX.Element;
  title: string;
  subtitle: string;
  badge?: string;
}

// Crisp inline SVGs matching our design system
function ExpressIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  );
}

function StarIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function ShieldIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  );
}

function ConciergeIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  );
}

const TRUST_PILLARS: TrustItem[] = [
  {
    icon: ExpressIcon,
    title: "3-Hour Express Setup",
    subtitle: "Same-day booking in Kolkata",
    badge: "Fastest",
  },
  {
    icon: StarIcon,
    title: "4.9★ Rated Service",
    subtitle: "Over 1,200+ celebrations",
  },
  {
    icon: ShieldIcon,
    title: "100% On-Time Setup",
    subtitle: "Verified professional stylists",
  },
  {
    icon: ConciergeIcon,
    title: "Party Concierge",
    subtitle: "Direct WhatsApp customization",
  },
];

export default function TrustStrip() {
  return (
    <section
      aria-label="Why Choose PartyFly"
      className="border-y border-pf-border bg-pf-surface/60 py-5 sm:py-6"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {TRUST_PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex items-center gap-3 rounded-2xl border border-pf-border/50 bg-pf-surface p-3 transition-all duration-300 hover:border-pf-border-hover hover:shadow-xs"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pf-accent-soft text-pf-accent shadow-xs">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs sm:text-sm font-bold text-pf-text">
                      {item.title}
                    </span>
                    {item.badge && (
                      <span className="hidden sm:inline-block rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="truncate text-[11px] text-pf-text-secondary">
                    {item.subtitle}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
