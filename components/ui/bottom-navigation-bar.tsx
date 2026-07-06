"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiHome, FiGrid, FiImage, FiPhoneCall } from "react-icons/fi";
import { usePlatform } from "./capacitor-wrapper";

export default function BottomNavigationBar() {
  const { isNative } = usePlatform();
  const pathname = usePathname();

  // If not native app, don't render the bottom bar
  if (!isNative) return null;

  const tabs = [
    { name: "Home", href: "/", icon: FiHome },
    { name: "Services", href: "/services", icon: FiGrid },
    { name: "Themes", href: "/themes", icon: FiImage },
    { name: "Contact", href: "#contact", icon: FiPhoneCall }, // or maybe /contact?
  ];

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-around 
                 bg-[var(--pf-header-bg)] backdrop-blur-2xl border-t border-[var(--pf-header-border)] shadow-[0_-4px_20px_rgba(0,0,0,0.05)]
                 pb-[env(safe-area-inset-bottom)] transition-all duration-300"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 12px)", paddingTop: "12px" }}
    >
      {tabs.map((tab) => {
        // Special case for root
        const isActive = tab.href === "/" 
          ? pathname === "/" 
          : pathname.startsWith(tab.href) && tab.href !== "#contact";

        const Icon = tab.icon;

        return (
          <Link
            key={tab.name}
            href={tab.href}
            className="flex flex-col items-center justify-center gap-1 min-w-[64px]"
          >
            <div
              className={`p-1.5 rounded-full transition-all duration-300 ${
                isActive
                  ? "bg-pf-accent/10 text-pf-accent scale-110"
                  : "text-pf-text-secondary hover:text-pf-text hover:bg-pf-surface-hover"
              }`}
            >
              <Icon size={22} className={isActive ? "stroke-[2.5px]" : "stroke-2"} />
            </div>
            <span
              className={`text-[10px] font-medium transition-colors ${
                isActive ? "text-pf-accent" : "text-pf-text-secondary"
              }`}
            >
              {tab.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
