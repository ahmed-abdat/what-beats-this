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

const description =
  "A live photo party game. Each round has a law; snap a real object, the AI Judge scores it, and the best one takes the throne until someone beats it.";

export const metadata: Metadata = {
  metadataBase: new URL("https://what-beats-this.vercel.app"),
  title: { default: "What Beats This?", template: "%s · What Beats This?" },
  description,
  applicationName: "What Beats This?",
  keywords: ["party game", "photo game", "AI judge", "Supabase", "multiplayer"],
  openGraph: {
    title: "What Beats This?",
    description: "Snap it. Beat it. Take the throne.",
    url: "/",
    siteName: "What Beats This?",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "What Beats This?",
    description: "Snap it. Beat it. Take the throne.",
  },
  appleWebApp: {
    title: "What Beats This?",
    statusBarStyle: "black-translucent",
  },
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
