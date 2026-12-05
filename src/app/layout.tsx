import type { Metadata } from "next";
import { ConsoleShell } from "@/components/console-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Okta Admin Console | Workforce Identity",
    template: "%s | Okta Admin Console",
  },
  description:
    "A local, synthetic-data reference for workforce identity administration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ConsoleShell>{children}</ConsoleShell>
      </body>
    </html>
  );
}
