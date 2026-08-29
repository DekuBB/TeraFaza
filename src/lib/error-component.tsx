import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { FileQuestion, TriangleAlert } from "lucide-react";

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <main
      className={
        "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center " +
        "bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50"
      }
    >
      <span className="text-red-500" aria-hidden="true">
        <TriangleAlert className="size-10" strokeWidth={2} />
      </span>
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400">
        {error.message || "An unexpected error occurred. Try reloading the page."}
      </p>
    </main>
  );
}

export function AppNotFoundComponent() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center bg-[#0b1018] text-[#e8e4d8]">
      <span className="text-[#8b93a0]" aria-hidden="true">
        <FileQuestion className="size-12" strokeWidth={1.5} />
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold font-display">Page Not Found</h1>
        <p className="max-w-md text-sm text-[#8b93a0]">
          The requested page or world state could not be found.
        </p>
      </div>
      <Link
        to="/"
        className="mt-2 inline-flex items-center justify-center rounded-lg bg-[#6d9a6a] px-4 py-2 text-sm font-medium text-[#0b1018] hover:bg-[#7ea87b] transition-colors"
      >
        Return to Game
      </Link>
    </main>
  );
}

