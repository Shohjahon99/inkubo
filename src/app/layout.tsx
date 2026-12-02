import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: { default: "Inkubo — g‘oyadan o‘rta biznesgacha", template: "%s · Inkubo" },
  description:
    "Tadbirkorlikni o‘qitish, rezidentlik, kuratorlik va moliyalashni birlashtirgan biznes inkubatsiya platformasi.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="uz" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line bg-paper py-8 text-sm text-muted">
          <div className="container-page flex flex-col gap-2 sm:flex-row sm:justify-between">
            <p>
              <span className="font-display font-semibold text-ink">Inkubo</span> · G‘oyadan o‘rta biznesgacha
            </p>
            <p>Sertifikatni tekshirish: inkubo.uz/sertifikat/raqam</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
