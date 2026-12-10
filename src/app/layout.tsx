import type { Metadata, Viewport } from "next";
import { Geist, Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const display = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["700", "900"],
});

export const metadata: Metadata = {
  title: "What Beats This?",
  description: "One live throne. Snap an object. The AI judge rules.",
};

export const viewport: Viewport = {
  themeColor: "#0d0b08",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        body.variable,
        display.variable,
        "font-sans",
        geist.variable,
      )}
    >
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
