import "./globals.css";
import { config } from "@/lib/config";
export const dynamic = "force-dynamic";
export const metadata = {
  title: config.name + " | " + config.description,
  description:
    "Track bills, spending and credit scores with FinCreds. Sign in for app download options.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <body>
        {children}
        <footer className="text-center py-6 text-sm text-teal-900">
          {config.name} · {config.description}
          <nav
            aria-label="Legal"
            className="mt-2 flex flex-wrap justify-center gap-4 underline"
          >
            <a href="/terms">Terms and Conditions</a>
            <a href="/privacy">Privacy Policy</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
