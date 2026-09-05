export default function AdminBookingDetailLoading() {
  return (
    <div className="admin-animate-in">
      {/* Back button & Title skeleton */}
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
        <div className="admin-skeleton" style={{ width: 36, height: 36, borderRadius: 8 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
          <div className="admin-skeleton" style={{ width: 220, height: 24, borderRadius: 6 }} />
          <div className="admin-skeleton" style={{ width: 140, height: 14, borderRadius: 4 }} />
        </div>
      </div>

      {/* Main details grid skeleton */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
        {/* Customer & Service Info Card */}
        <div className="admin-card" style={{ padding: 24 }}>
          <div className="admin-skeleton" style={{ width: 160, height: 20, borderRadius: 6, marginBottom: 20 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div className="admin-skeleton" style={{ width: 100, height: 14, borderRadius: 4 }} />
                <div className="admin-skeleton" style={{ width: 140, height: 14, borderRadius: 4 }} />
              </div>
            ))}
          </div>
        </div>

        {/* Pricing & Status Actions Card */}
        <div className="admin-card" style={{ padding: 24 }}>
          <div className="admin-skeleton" style={{ width: 140, height: 20, borderRadius: 6, marginBottom: 20 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="admin-skeleton" style={{ width: "100%", height: 64, borderRadius: 12 }} />
            <div className="admin-skeleton" style={{ width: "100%", height: 40, borderRadius: 8 }} />
            <div className="admin-skeleton" style={{ width: "100%", height: 40, borderRadius: 8 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
