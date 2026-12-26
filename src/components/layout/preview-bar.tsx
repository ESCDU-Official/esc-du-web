import { getHomepageCommittee, isPreview } from "@/lib/cms/queries";
import { ExitPreview } from "./exit-preview";
import { PreviewScroll } from "./preview-scroll";

/** Shown only to the signed-in Super Admin while previewing drafts. */
export async function PreviewBar() {
  if (!(await isPreview())) return null;
  const committee = await getHomepageCommittee();
  return (
    <aside
      aria-label="Preview"
      className="fixed inset-x-4 bottom-4 z-[70] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-4 rounded-full bg-night py-2 pr-2 pl-5 text-sm text-ivory shadow-2xl ring-1 ring-ivory/20"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-crimson" />
      <p>
        <strong className="font-medium">Preview.</strong>{" "}
        <span className="text-ivory/70">
          {committee ? `“${committee.title}” on the homepage. Only you see this.` : "Drafts are visible only to you."}
        </span>
      </p>
      {committee && <PreviewScroll />}
      <ExitPreview />
    </aside>
  );
}
