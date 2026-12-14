import type { Metadata } from "next";
import { Sora, Syne } from "next/font/google";
import { AppToaster } from "@/components/ui/toaster";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "WorkVale",
  description: "Organisation workspace for WorkVale",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sora.variable} ${syne.variable} h-full antialiased`}
    >
      <body
        className="min-h-full font-sans text-foreground"
        suppressHydrationWarning
      >
        {children}
        <AppToaster />
      </body>
    </html>
  );
}
