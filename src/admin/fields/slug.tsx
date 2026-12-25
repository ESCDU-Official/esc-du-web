"use client";

import { Button, TextInput, useField, useFormFields } from "@payloadcms/ui";
import type { TextFieldClientComponent } from "payload";
import { suggestSlug } from "../../cms/slug-text";

/** The page address: suggested from the title, and locked once it has been public. */
export const SlugField: TextFieldClientComponent = ({ field, path: givenPath }) => {
  const { path, setValue, showError, value } = useField<string>({ path: givenPath || field.name });
  const [title, date, locked] = useFormFields(([fields]) => [
    fields.title?.value,
    fields.publicationDate?.value,
    Boolean(fields.firstPublishedAt?.value),
  ] as const);

  return (
    <div className="escdu-slug">
      <TextInput
        path={path}
        label={field.label}
        required
        readOnly={locked}
        showError={showError}
        value={value ?? ""}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
        description={
          locked
            ? "This address has been public, so it is locked to keep existing links working."
            : "Leave empty to create it from the title. For a Bangla title, type a short one in English."
        }
      />
      <p className="escdu-slug__address">/announcements/{value || "…"}</p>
      {!locked && Boolean(title) && (
        <Button buttonStyle="secondary" size="small" margin={false} onClick={() => setValue(suggestSlug(title, date, "announcement"))}>
          Create from title
        </Button>
      )}
    </div>
  );
};
