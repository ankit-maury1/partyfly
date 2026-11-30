"use client";

import { useEffect, useState } from "react";

export default function OfflineScreen() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const updateConnection = () => setOffline(!navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--pf-bg)] px-6 text-center"
    >
      <div className="max-w-md">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-pf-accent">
          Connection unavailable
        </p>
        <h1 className="mt-3 text-3xl font-black text-pf-text">
          You&apos;re offline
        </h1>
        <p className="mt-3 text-sm leading-6 text-pf-text-secondary">
          Check your internet connection to browse services or send a booking
          request. Your current page will return when the connection is back.
        </p>
        <button
          type="button"
          onClick={() => {
            if (navigator.onLine) window.location.reload();
          }}
          className="pf-btn pf-btn-primary mt-6"
        >
          Retry connection
        </button>
      </div>
    </div>
  );
}
