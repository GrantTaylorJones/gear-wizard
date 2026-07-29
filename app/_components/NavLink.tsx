"use client";
// Client component solely so it can read the current pathname and set
// aria-current for styling + accessibility. Everything else about the
// nav is server-rendered.
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // "/" is only active on exact match; other links are active for any
  // sub-path so /activities/3 highlights the "Activities" tab.
  const active =
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className="nav-link"
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}