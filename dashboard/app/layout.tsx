import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Media Monitoring Indonesia",
  description: "Local media monitoring intelligence dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        <div className="min-h-screen bg-slate-50 text-slate-950">
          <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
              <Link href="/" className="text-lg font-semibold tracking-tight">
                Media Monitoring Indonesia
              </Link>
              <nav className="flex items-center gap-2 text-sm font-medium text-slate-600">
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/">
                  Dashboard
                </Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/alerts">
                  Alerts
                </Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/sentiment">
                  Sentiment
                </Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/raw">
                  Raw
                </Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/knowledge">
                  Knowledge
                </Link>
                <Link className="rounded-md px-3 py-2 hover:bg-slate-100" href="/settings">
                  Settings
                </Link>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
