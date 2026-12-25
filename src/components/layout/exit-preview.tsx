"use client";

import { usePathname } from "next/navigation";

export function ExitPreview() {
  return (
    <form action="/preview/exit" method="post">
      <input type="hidden" name="from" value={usePathname()} />
      <button
        type="submit"
        className="rounded-full bg-ivory px-4 py-2 font-medium whitespace-nowrap text-forest-deep transition-colors duration-300 hover:bg-mint"
      >
        Exit preview
      </button>
    </form>
  );
}
