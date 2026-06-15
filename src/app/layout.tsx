import type { Metadata } from "next";
import "./globals.css";
import { TicketProvider } from "@/context/TicketContext";

export const metadata: Metadata = {
  title: "Claro | University Support Service Agent",
  description: "Claro is the intelligent, agent-driven service entry point for university support.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
          precedence="default"
        />
      </head>
      <body className="antialiased min-h-screen flex bg-brand-cream">
        <TicketProvider>{children}</TicketProvider>
      </body>
    </html>
  );
}
