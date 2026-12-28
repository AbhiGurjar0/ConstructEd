"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { label: "Home", href: "/", match: (path: string) => path === "/" },
  {
    label: "Library",
    href: "/library",
    match: (path: string) => path === "/library" || path.startsWith("/library/"),
  },
  {
    label: "Profile",
    href: "/profile",
    match: (path: string) => path === "/profile" || path.startsWith("/profile/"),
  },
] as const;

/** Primary site nav: Home · Library · Profile, with the current page highlighted. */
export default function AppNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav className="app-nav" aria-label="Primary">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`app-nav-link${active ? " active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
