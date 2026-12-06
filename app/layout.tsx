import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Claim Rescue | Appeal Workspace",
  description: "Review denial documents and prepare a cited appeal draft.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
