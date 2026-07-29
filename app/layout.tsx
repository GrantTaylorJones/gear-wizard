import type { Metadata } from "next";
import Link from "next/link";
import { NavLink } from "./_components/NavLink";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gear Wizard",
  description: "Catalogue your gear and generate packing lists by activity.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <div className="nav-inner">
            <Link href="/" className="nav-brand">
              Gear Wizard
            </Link>
            <NavLink href="/activities">Activities</NavLink>
            <NavLink href="/inventory">Inventory</NavLink>
          </div>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}