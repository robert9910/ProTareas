import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { FooterGate } from "@/components/FooterGate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Serif editorial compartida por acceso y paneles (token --font-display).
const display = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.protareas.com";
const DESCRIPTION =
  "Publica tu tarea o proyecto, recibe propuestas de asesores académicos calificados y elige la que más te convenga. Prepa y universidad, todas las materias.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ProTareas – Asesores académicos para tus tareas y proyectos",
    template: "%s — ProTareas",
  },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "ProTareas",
    title: "ProTareas – Asesores académicos para tus tareas y proyectos",
    description: DESCRIPTION,
    images: [{ url: "/logo.png", width: 500, height: 500, alt: "ProTareas" }],
  },
  icons: { icon: "/favicon.ico", apple: "/logo.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <div className="flex-1">{children}</div>
        <FooterGate>
          <Footer />
        </FooterGate>
      </body>
    </html>
  );
}
