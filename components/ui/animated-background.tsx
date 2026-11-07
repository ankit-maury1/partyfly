// Server Component — no "use client" needed, renders immediately on server
// to prevent the SSR flash / CLS that the old mounted-state pattern caused.

export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-50 overflow-hidden pointer-events-none bg-[var(--pf-bg)]">
      {/* Texture Overlay — subtle paper grain for editorial feel */}
      <div
        className="absolute inset-0 opacity-[0.035] mix-blend-overlay dark:opacity-[0.06]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Animated Orbs — Warm Editorial Luxury palette */}
      {/* Orb 1: Deep Royal Plum — top-left anchor */}
      <div
        className="absolute -top-[15%] -left-[5%] w-[55vw] h-[55vw] rounded-full animate-blob"
        style={{
          background: "radial-gradient(circle, rgba(30,16,36,0.14) 0%, rgba(30,16,36,0.04) 70%)",
          filter: "blur(60px)",
          contain: "strict"
        }}
      />
      {/* Orb 2: Antique Gold — right center warm glow */}
      <div
        className="absolute top-[20%] -right-[8%] w-[48vw] h-[48vw] rounded-full animate-blob animation-delay-2000"
        style={{
          background: "radial-gradient(circle, rgba(212,175,55,0.12) 0%, rgba(212,175,55,0.03) 70%)",
          filter: "blur(70px)",
          contain: "strict"
        }}
      />
      {/* Orb 3: Rose-Berry — bottom warmth */}
      <div
        className="absolute -bottom-[15%] left-[10%] w-[60vw] h-[60vw] rounded-full animate-blob animation-delay-4000"
        style={{
          background: "radial-gradient(circle, rgba(200,62,107,0.10) 0%, rgba(200,62,107,0.03) 70%)",
          filter: "blur(80px)",
          contain: "strict"
        }}
      />
    </div>
  );
}
