import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ConstructionIQ",
  description: "Modular construction intelligence for projects, production, and shipments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
