// Server Component — no "use client" needed, renders immediately on server
// to prevent the SSR flash / CLS that the old mounted-state pattern caused.

export default function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-50 overflow-hidden pointer-events-none bg-[var(--pf-bg)]">
      {/* Texture Overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay dark:opacity-[0.05]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Animated Orbs — reduced size & blur for mobile GPU performance */}
      <div
        className="absolute -top-[15%] -left-[5%] w-[55vw] h-[55vw] rounded-full bg-fuchsia-500/10 dark:bg-fuchsia-600/15 animate-blob"
        style={{ filter: "blur(60px)", willChange: "transform" }}
      />
      <div
        className="absolute top-[25%] -right-[5%] w-[45vw] h-[45vw] rounded-full bg-cyan-500/10 dark:bg-cyan-500/15 animate-blob animation-delay-2000"
        style={{ filter: "blur(70px)", willChange: "transform" }}
      />
      <div
        className="absolute -bottom-[15%] left-[15%] w-[60vw] h-[60vw] rounded-full bg-pink-500/10 dark:bg-pink-500/10 animate-blob animation-delay-4000"
        style={{ filter: "blur(80px)", willChange: "transform" }}
      />
    </div>
  );
}
