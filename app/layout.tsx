import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clawback",
  description: "Prove what your operator charges new customers, and claw it back.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
