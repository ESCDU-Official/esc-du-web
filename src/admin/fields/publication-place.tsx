"use client";

import { Button, useAllFormFields, useDocumentInfo } from "@payloadcms/ui";
import { previewUrl } from "../../cms/preview-url";
import { readingAddress } from "../../cms/validate";
import { issueAddress, missingFromIssue } from "../../content/publications";

/** From what is in the form now: the address, how visitors can read the issue, and what is missing. */
export function PublicationPlace() {
  const { hasPublishedDoc, id } = useDocumentInfo();
  const [fields] = useAllFormFields();
  const value = (name: string) => fields[name]?.value;
  const text = (name: string) => (typeof value(name) === "string" ? (value(name) as string).trim() : "");

  const address = issueAddress({ series: value("series"), volume: Number(value("volume")) || null });
  const link = text("readingLink");
  const ways = [value("pdf") && "PDF to read and download", link && readingAddress(link) === true && `link to ${new URL(link).hostname}`].filter(Boolean);
  const { needed, optional } = missingFromIssue({
    series: value("series"),
    volume: Number(value("volume")) || null,
    year: Number(value("year")) || null,
    summary: text("summary"),
    readingLink: link,
    cover: value("cover"),
    pdf: value("pdf"),
    historical: Boolean(value("historical")),
    articles: fields.articles?.rows?.length ?? 0,
  });
  const saved = fields.slug?.initialValue;
  const moves = hasPublishedDoc && address && typeof saved === "string" && saved.includes("/") && saved !== address;

  return (
    <section className="escdu-uses" aria-labelledby="escdu-place">
      <h3 id="escdu-place">On the website</h3>
      <p className="escdu-address">{address ? `/publications/${address}` : "Choose the series and the volume to see the page address."}</p>
      {moves && <p>The address follows the corrected volume. The old one, /publications/{saved}, will lead here.</p>}
      <p>
        <strong>Reading:</strong> {ways.length ? ways.join(", and ") : "not available online"}
      </p>
      {needed.length > 0 && (
        <p>
          <strong>Before publishing, add:</strong> {needed.join(", ")}
        </p>
      )}
      {optional.length > 0 && (
        <p>
          <strong>Not given:</strong> {optional.join(", ")}. The website leaves this out.
        </p>
      )}
      {id && (
        <>
          <Button el="anchor" url={previewUrl("publication-on-homepage", id)} newTab buttonStyle="secondary" size="medium">
            Preview on homepage
          </Button>
          <p>Shows the last saved draft among your published volumes. Only you see it, and nothing is published.</p>
        </>
      )}
    </section>
  );
}
