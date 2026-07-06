"use client";

export default function AnimatedBackground() {
  return (
    <div
      className="fixed inset-0 -z-50 pointer-events-none"
      style={{
        background: `
          var(--pf-bg)
          radial-gradient(ellipse 60% 50% at 20% 20%, rgba(217, 70, 239, 0.06), transparent),
          radial-gradient(ellipse 50% 40% at 80% 30%, rgba(6, 182, 212, 0.05), transparent),
          radial-gradient(ellipse 70% 50% at 40% 80%, rgba(236, 72, 153, 0.05), transparent)
        `,
      }}
    />
  );
}
