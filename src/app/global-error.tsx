"use client";

// Last resort: runs when the root layout itself fails, so it renders its own <html>.
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-surface font-sans text-foreground antialiased">
        <div className="flex min-h-screen items-center justify-center px-6">
          <div role="alert" className="max-w-md text-center">
            <h1 className="text-2xl font-semibold text-navy">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-muted">
              WorkVale could not start. Try again in a moment.
            </p>
            {error.digest ? (
              <p className="mt-3 text-xs text-muted">Reference: {error.digest}</p>
            ) : null}
            <button
              type="button"
              onClick={() => reset()}
              className="mt-6 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
