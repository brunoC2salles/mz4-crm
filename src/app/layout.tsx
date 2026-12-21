import type { Metadata, Viewport } from "next";
import { Archivo, Big_Shoulders } from "next/font/google";
import "./globals.css";

const display = Big_Shoulders({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--f-display",
  display: "swap",
});

const texto = Archivo({
  subsets: ["latin"],
  variable: "--f-texto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CRM | MZ4 Ateliê",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f6f2eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
