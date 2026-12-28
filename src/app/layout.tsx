import type { Metadata, Viewport } from "next";
import Link from "next/link";
import AppNav from "@/components/nav/AppNav";
import { metadataBase, pageMetadata } from "@/lib/metadata";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase,
  applicationName: "Concept3D",
  category: "education",
  ...pageMetadata(
    "/",
    "Learn Data Structures and Algorithms in 3D",
    "See how code runs with interactive 3D lessons on recursion, binary search and queues. Follow each line, change the input and practice what you learn.",
  ),
};

export const viewport: Viewport = {
  themeColor: "#f6f7fc",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="app-header">
            <Link href="/" className="app-brand">
              Concept3D
            </Link>
            <AppNav />
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
