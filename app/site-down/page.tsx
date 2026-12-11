import { redirect } from "next/navigation";
import { getMaintenanceStatus } from "@/lib/maintenance";

export const dynamic = "force-dynamic";

export default async function SiteDownPage() {
  const status = await getMaintenanceStatus({ bypassCache: true });

  if (!status.isDown) {
    redirect("/");
  }

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 560,
          borderRadius: 24,
          padding: "44px 32px",
          textAlign: "center",
          background: "rgba(255, 255, 255, 0.05)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
          backdropFilter: "blur(16px)",
        }}
      >
        <div
          style={{
            width: 68,
            height: 68,
            margin: "0 auto 24px",
            borderRadius: 18,
            background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 30,
            fontWeight: 800,
            color: "#ffffff",
            boxShadow: "0 10px 30px rgba(236, 72, 153, 0.35)",
          }}
        >
          P
        </div>

        <p
          style={{
            margin: "0 0 10px",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#f472b6",
          }}
        >
          Party Fly
        </p>

        <h1
          style={{
            margin: "0 0 16px",
            fontSize: "clamp(1.5rem, 3.2vw, 2rem)",
            fontWeight: 800,
            lineHeight: 1.25,
            color: "#ffffff",
          }}
        >
          Website Temporarily Unavailable
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: 16,
            lineHeight: 1.7,
            color: "#cbd5e1",
            whiteSpace: "pre-wrap",
          }}
        >
          {status.message}
        </p>
      </section>
    </main>
  );
}
