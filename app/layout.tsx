import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Martian_Mono } from "next/font/google";
import "./globals.css";
import "./glass.css";

const text = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font-atkinson", display: "swap" });
const figure = Martian_Mono({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font-martian", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Clawback",
  description: "Prove what your operator charges new customers, and claw it back.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${text.variable} ${figure.variable}`}>
      <body>{children}</body>
    </html>
  );
}
