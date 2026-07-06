"use client";

import { createContext, useContext, useEffect, useState, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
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
  const pathname = usePathname();

  // ── Manual navigation history stack ─────────────────────
  // We track each route change ourselves because window.history.length
  // is unreliable in Capacitor WebViews (always > 1).
  const navStackRef = useRef<string[]>([]);
  const prevPathRef = useRef<string | null>(null);
  const exitPressedRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track route changes — push previous path onto the stack
  useEffect(() => {
    if (!mounted) return;

    const prev = prevPathRef.current;
    if (prev !== null && prev !== pathname) {
      navStackRef.current.push(prev);
    }
    prevPathRef.current = pathname;
  }, [pathname, mounted]);

  // ── Back button handler ─────────────────────────────────
  const handleBackButton = useCallback(() => {
    const stack = navStackRef.current;

    if (stack.length > 0) {
      // We have tracked history — go back and pop
      stack.pop();
      router.back();
    } else if (pathname === "/") {
      // On home page with no history — double-tap to exit
      if (exitPressedRef.current) {
        App.exitApp();
      } else {
        exitPressedRef.current = true;
        // Reset the flag after 2 seconds
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
        exitTimerRef.current = setTimeout(() => {
          exitPressedRef.current = false;
        }, 2000);
      }
    } else {
      // On a deep page with no tracked history — go home
      navStackRef.current = [];
      router.push("/");
    }
  }, [pathname, router]);

  useEffect(() => {
    setMounted(true);

    // Detect if running as a native app via Capacitor
    if (typeof window !== "undefined" && (window as any).Capacitor?.isNative) {
      setIsNative(true);

      // Register back button listener
      const listener = App.addListener("backButton", handleBackButton);

      return () => {
        listener.then((l) => l.remove());
        if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      };
    }
  }, [handleBackButton]);

  return (
    <PlatformContext.Provider value={{ isNative: mounted ? isNative : false }}>
      {children}
    </PlatformContext.Provider>
  );
}
