"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "@capacitor/app";

interface PlatformContextType {
  isNative: boolean;
}

const PlatformContext = createContext<PlatformContextType>({ isNative: false });

export function usePlatform() {
  return useContext(PlatformContext);
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [isNative, setIsNative] = useState(false);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);

    // Detect if running as a native app via Capacitor
    if (typeof window !== "undefined" && (window as any).Capacitor?.isNative) {
      setIsNative(true);
      
      // Register back button listener
      const handleBackButton = async () => {
        // Simple back navigation check
        if (window.history.length > 1) {
          router.back();
        } else {
          // If no history, exit the app
          App.exitApp();
        }
      };

      const listener = App.addListener("backButton", handleBackButton);

      return () => {
        listener.then((l) => l.remove());
      };
    }
  }, [router]);

  return (
    <PlatformContext.Provider value={{ isNative: mounted ? isNative : false }}>
      {children}
    </PlatformContext.Provider>
  );
}
