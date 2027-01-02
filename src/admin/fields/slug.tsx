"use client";

import { Button, TextInput, useField, useFormFields } from "@payloadcms/ui";
import type { TextFieldClientProps } from "payload";
import type { PageKind } from "../../cms/fields";
import { suggestSlug } from "../../cms/slug-text";
import { resourceAddress } from "../../content/resources";

type Props = TextFieldClientProps & { page: PageKind };

/** The page address: suggested from the title, and locked once it has been public. */
export function SlugField({ field, page, path: givenPath }: Props) {
  const { disabled, path, setValue, showError, value } = useField<string>({ path: givenPath || field.name });
  const [title, date, locked, section] = useFormFields(([fields]) => [
    fields.title?.value,
    fields[page.dateField]?.value || fields.year?.value,
    Boolean(fields.firstPublishedAt?.value),
    fields.section?.value,
  ] as const);

  // A resource has no address until its section is known.
  const address = page.section === "resources" ? resourceAddress({ section, slug: value || "…" }) : `/${page.section}/${value || "…"}`;

  return (
    <div className="escdu-slug">
      <TextInput
        path={path}
        label={field.label}
        readOnly={locked || disabled}
        // An empty address is never a mistake: manageSlug fills it in when the entry is saved.
        showError={showError && Boolean(value)}
        value={value ?? ""}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        description={
          locked
            ? "This address has been public, so it is locked to keep existing links working."
            : "Leave empty to create it from the title. For a Bangla title, type a short one in English."
        }
      />
      {address && <p className="escdu-slug__address">{address}</p>}
      {!locked && Boolean(title) && (
        <Button buttonStyle="secondary" size="small" margin={false} disabled={disabled} onClick={() => setValue(suggestSlug(title, date, page.noun))}>
          Create from title
        </Button>
      )}
    </div>
  );
}
