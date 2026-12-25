import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Concept3D — See any concept in 3D",
  description:
    "Type any concept and get an interactive 3D explanation you can rotate, then run step by step.",
};

export const viewport: Viewport = {
  themeColor: "#0b0d17",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
