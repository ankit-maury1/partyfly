"use client";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black px-4">
      <div className="text-center max-w-md">
        <h2 className="text-3xl font-bold text-white mb-4">Oops! Something went wrong</h2>
        <p className="text-gray-400 mb-8">
          {error.message || "An unexpected error occurred. Our team has been notified."}
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => reset()}
            className="pf-btn pf-btn-primary rounded-lg px-6 py-3"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="pf-btn pf-btn-secondary rounded-lg px-6 py-3"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
