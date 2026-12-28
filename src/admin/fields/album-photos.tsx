"use client";

import {
  Button,
  DraggableSortable,
  FieldError,
  useConfig,
  useDraggableSortable,
  useField,
  useForm,
  useFormFields,
  useFormProcessing,
  useListDrawer,
  useUploadHandlers,
} from "@payloadcms/ui";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ALBUM_LIMIT, countPhotographs } from "../../content/albums";

type Picture = { id: string; alt?: string | null; filename?: string; thumbnailURL?: string | null; url?: string | null; _status?: string; firstPublishedAt?: string | null };
type Waiting = { key: string; file: File; state: "failed" | "uploading" | "waiting"; message?: string };

const AT_ONCE = 3;
const idOf = (value: unknown) => {
  const id = value && typeof value === "object" && "id" in value ? value.id : value;
  return typeof id === "string" && id ? id : undefined;
};
const reasonOf = (answer: { errors?: { message?: string }[] } | null) => answer?.errors?.[0]?.message;

/**
 * The photographs of an album as a sheet of pictures instead of one form each:
 * choose many from the library, upload many, drag them into order, and write
 * captions underneath. The rows are Payload's own list rows, so saving, drafts
 * and version history work as everywhere else.
 */
export function AlbumPhotos({ path = "photos", readOnly }: { path?: string; readOnly?: boolean }) {
  const { config } = useConfig();
  const api = config.routes.api;
  const { dispatchFields, moveFieldRow, removeFieldRow, setBackgroundProcessing, setModified } = useForm();
  // Like Payload's own lists: nothing changes until a save is complete, or the answer would bring it back.
  const saving = useFormProcessing();
  const { rows = [], errorMessage, showError } = useField<number>({ path, hasRows: true });
  const { setValue: setCover, value: coverValue } = useField<string | null>({ path: "cover" });
  const { getUploadHandler } = useUploadHandlers();

  const images = useFormFields(([fields]) => rows.map((_, i) => idOf(fields[`${path}.${i}.image`]?.value) ?? "").join(","));
  const ids = useMemo(() => images.split(","), [images]);
  const [pictures, setPictures] = useState<ReadonlyMap<string, Picture | null>>(new Map());
  const [waiting, setWaiting] = useState<Waiting[]>([]);
  const [writing, setWriting] = useState(0);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const chooser = useRef<HTMLInputElement>(null);
  const latest = useRef({ ids, count: rows.length });
  useLayoutEffect(() => {
    latest.current = { ids, count: rows.length };
  }, [ids, rows.length]);

  const keep = useCallback((docs: Picture[], missing: string[] = []) => {
    setPictures((before) => new Map([...before, ...missing.map((id) => [id, null] as const), ...docs.map((doc) => [doc.id, doc] as const)]));
  }, []);

  /** Reads many photographs with one request. */
  const read = useCallback(
    async (where: string) => {
      const query = `depth=0&draft=true&limit=${ALBUM_LIMIT * 2}&${where}`;
      const response = await fetch(`${api}/media`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Payload-HTTP-Method-Override": "GET" },
        body: query,
      });
      if (!response.ok) throw new Error("The library could not be read.");
      return ((await response.json()) as { docs: Picture[] }).docs;
    },
    [api],
  );

  const unknown = ids.filter((id) => id && !pictures.has(id)).join(",");
  useEffect(() => {
    if (!unknown) return;
    let open = true;
    const wanted = unknown.split(",");
    read(`where[id][in]=${unknown}`)
      .then((docs) => open && keep(docs, wanted))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [keep, read, unknown]);

  /** Adds photographs at the end. Leaves out what is already here, and what no longer fits. */
  const add = useCallback(
    (chosen: string[]) => {
      const { count, ids: present } = latest.current;
      const fresh = [...new Set(chosen)].filter((id) => !present.includes(id));
      const fitting = fresh.slice(0, Math.max(0, ALBUM_LIMIT - count));
      fitting.forEach((image, i) =>
        dispatchFields({
          type: "ADD_ROW",
          path,
          rowIndex: count + i,
          subFieldState: {
            image: { initialValue: image, passesCondition: true, valid: true, value: image },
            caption: { initialValue: "", passesCondition: true, valid: true, value: "" },
          },
        }),
      );
      latest.current = { ids: [...present, ...fitting], count: count + fitting.length };
      if (fitting.length) setModified(true);
      const left = fresh.length - fitting.length;
      setNote(
        [
          chosen.length > fresh.length && `${countPhotographs(chosen.length - fresh.length)} already in this album.`,
          left > 0 && `${countPhotographs(left)} left out: an album holds up to ${ALBUM_LIMIT}.`,
        ]
          .filter(Boolean)
          .join(" "),
      );
    },
    [dispatchFields, path, setModified],
  );

  const present = useMemo(() => ({ media: { id: { not_in: ids.filter(Boolean) } } }), [ids]);
  const [Library, , { closeDrawer, openDrawer }] = useListDrawer({ collectionSlugs: ["media"], filterOptions: present });

  // Saving waits until uploads and descriptions have arrived.
  const busy = writing > 0 || waiting.some(({ state }) => state !== "failed");
  useEffect(() => {
    setBackgroundProcessing(busy);
    return () => setBackgroundProcessing(false);
  }, [busy, setBackgroundProcessing]);

  /** One file: straight to storage, then a private entry in the library. */
  const upload = useCallback(
    async (file: File): Promise<Picture> => {
      const form = new FormData();
      form.append("_payload", JSON.stringify({ _status: "draft" }));
      const send = getUploadHandler({ collectionSlug: "media" });
      if (send) {
        let filename = file.name;
        const clientUploadContext = await send({ file, updateFilename: (name) => (filename = name) });
        form.append("file", JSON.stringify({ clientUploadContext, collectionSlug: "media", filename, mimeType: file.type, size: file.size }));
      } else {
        form.append("file", file);
      }
      const response = await fetch(`${api}/media?draft=true&depth=0`, { method: "POST", credentials: "include", body: form });
      const answer = await response.json().catch(() => null);
      if (!response.ok || !answer?.doc) throw new Error(reasonOf(answer) ?? "It could not be saved.");
      return answer.doc;
    },
    [api, getUploadHandler],
  );

  /** Uploads a few at a time, and adds them in the order they were chosen. */
  const send = useCallback(
    async (batch: Waiting[]) => {
      const change = (key: string, next: Partial<Waiting>) =>
        setWaiting((list) => list.map((item) => (item.key === key ? { ...item, ...next } : item)));
      // The same file from an earlier upload is used again instead of being stored twice.
      let known: (Picture & { originalName?: string; filesize?: number })[] = [];
      try {
        known = await read(batch.map(({ file }, i) => `where[originalName][in][${i}]=${encodeURIComponent(file.name.normalize("NFC"))}`).join("&"));
      } catch {
        // Not essential: the files are uploaded.
      }
      const results: (Picture | null | undefined)[] = batch.map(() => undefined);
      let next = 0;
      let added = 0;
      const addFinished = () => {
        const ready: string[] = [];
        while (added < results.length && results[added] !== undefined) {
          const picture = results[added++];
          if (picture) ready.push(picture.id);
        }
        if (ready.length) add(ready);
      };
      const work = async () => {
        while (next < batch.length) {
          const i = next++;
          const { file, key } = batch[i];
          change(key, { state: "uploading", message: undefined });
          try {
            const picture = known.find((doc) => doc.originalName === file.name.normalize("NFC") && doc.filesize === file.size) ?? (await upload(file));
            results[i] = picture;
            keep([picture]);
            setWaiting((list) => list.filter((item) => item.key !== key));
          } catch (error) {
            results[i] = null;
            const message = error instanceof Error && !/fetch|network/i.test(error.message) ? error.message : "The connection was interrupted.";
            change(key, { state: "failed", message });
          }
          addFinished();
        }
      };
      await Promise.all(Array.from({ length: Math.min(AT_ONCE, batch.length) }, work));
    },
    [add, keep, read, upload],
  );

  const receive = (files: FileList | null) => {
    const room = ALBUM_LIMIT - rows.length - waiting.length;
    const chosen = Array.from(files ?? []);
    const batch = chosen.slice(0, Math.max(0, room)).map((file): Waiting => ({ key: crypto.randomUUID(), file, state: "waiting" }));
    setNote(chosen.length > batch.length ? `${countPhotographs(chosen.length - batch.length)} left out: an album holds up to ${ALBUM_LIMIT}.` : "");
    if (!batch.length) return;
    setWaiting((list) => [...list, ...batch]);
    void send(batch);
  };

  const cover = idOf(coverValue);
  const front = cover && ids.includes(cover) ? cover : ids[0];
  const full = rows.length + waiting.length >= ALBUM_LIMIT;
  const without = ids.filter((id) => pictures.get(id) && !pictures.get(id)!.alt?.trim()).length;
  const uploading = waiting.filter(({ state }) => state !== "failed").length;

  return (
    <div
      className="field-type escdu-photos"
      data-over={over || undefined}
      onDragOver={(event) => {
        if (readOnly || saving || full || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => !event.currentTarget.contains(event.relatedTarget as Node | null) && setOver(false)}
      onDrop={(event) => {
        setOver(false);
        if (readOnly || saving || !event.dataTransfer.files.length) return;
        event.preventDefault();
        receive(event.dataTransfer.files);
      }}
    >
      <div className="escdu-photos__top">
        <div>
          <p className="escdu-photos__count">
            <strong>{rows.length ? countPhotographs(rows.length) : "No photographs yet"}</strong> of up to {ALBUM_LIMIT}
          </p>
          <p>Drag a photograph to move it. Captions belong to this album only. Removing a photograph here keeps it in the library.</p>
        </div>
        {!readOnly && (
          <div className="escdu-photos__add">
            <Button buttonStyle="secondary" size="medium" margin={false} disabled={full || saving} onClick={openDrawer}>
              Choose from library
            </Button>
            <Button buttonStyle="secondary" size="medium" margin={false} disabled={full || saving} onClick={() => chooser.current?.click()}>
              Upload photographs
            </Button>
            <input
              ref={chooser}
              type="file"
              multiple
              hidden
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => {
                receive(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
        )}
      </div>

      <div className="escdu-photos__error">
        <FieldError path={path} message={errorMessage} showError={showError} />
      </div>
      <p role="status" className="escdu-photos__note">
        {[uploading > 0 && `Uploading: ${uploading} to go. Please keep this page open.`, note, without > 0 && `${countPhotographs(without)} without alt text. It is needed before publishing.`]
          .filter(Boolean)
          .join(" ")}
      </p>

      <DraggableSortable
        className="escdu-photos__sheet"
        ids={rows.map((row) => row.id)}
        onDragEnd={({ moveFromIndex, moveToIndex }) => {
          if (!readOnly && !saving && moveFromIndex !== moveToIndex && moveToIndex >= 0) moveFieldRow({ path, moveFromIndex, moveToIndex });
        }}
      >
        {rows.map((row, i) => (
          <Tile
            key={row.id}
            id={row.id}
            index={i}
            path={`${path}.${i}`}
            picture={pictures.get(ids[i])}
            isCover={ids[i] === front}
            chosenCover={ids[i] === cover}
            readOnly={readOnly}
            saving={saving}
            onCover={() => {
              setCover(ids[i]);
              setModified(true);
            }}
            onRemove={() => {
              if (ids[i] === cover) setCover(null);
              removeFieldRow({ path, rowIndex: i });
            }}
            onAlt={(alt) => {
              const picture = pictures.get(ids[i]);
              if (picture) keep([{ ...picture, alt }]);
            }}
            setWriting={setWriting}
          />
        ))}
      </DraggableSortable>

      {waiting.length > 0 && (
        <ul className="escdu-photos__waiting" aria-label="Uploads">
          {waiting.map((item) => (
            <li key={item.key} data-state={item.state}>
              <span>{item.file.name}</span>
              {item.state === "failed" ? (
                <>
                  <strong>Not uploaded. {item.message}</strong>
                  <Button
                    buttonStyle="secondary"
                    size="small"
                    margin={false}
                    onClick={() => {
                      setWaiting((list) => list.map((other) => (other.key === item.key ? { ...other, state: "waiting" } : other)));
                      void send([item]);
                    }}
                  >
                    Try again
                  </Button>
                  <Button buttonStyle="none" size="small" margin={false} onClick={() => setWaiting((list) => list.filter(({ key }) => key !== item.key))}>
                    Dismiss
                  </Button>
                </>
              ) : (
                <em>{item.state === "uploading" ? "Uploading…" : "Waiting"}</em>
              )}
            </li>
          ))}
        </ul>
      )}

      <Library
        allowCreate={false}
        enableRowSelections
        onBulkSelect={(selected) => {
          add([...selected].flatMap(([id, on]) => (on ? [String(id)] : [])));
          closeDrawer();
        }}
        onSelect={({ doc }) => {
          add([String(doc.id)]);
          closeDrawer();
        }}
      />
    </div>
  );
}

function Tile({
  chosenCover,
  id,
  index,
  isCover,
  onAlt,
  onCover,
  onRemove,
  path,
  picture,
  readOnly,
  saving,
  setWriting,
}: {
  chosenCover: boolean;
  id: string;
  index: number;
  isCover: boolean;
  onAlt: (alt: string) => void;
  onCover: () => void;
  onRemove: () => void;
  path: string;
  /** Missing while it is being read, null when it is not in the library. */
  picture: Picture | null | undefined;
  readOnly?: boolean;
  saving: boolean;
  setWriting: React.Dispatch<React.SetStateAction<number>>;
}) {
  const { attributes, isDragging, listeners, setNodeRef, transform, transition } = useDraggableSortable({ id, disabled: readOnly });
  const { setValue: setCaption, value: caption, showError, errorMessage } = useField<string>({ path: `${path}.caption` });
  const { errorMessage: imageError, showError: imageWrong } = useField<string>({ path: `${path}.image` });
  const { config } = useConfig();
  const captionId = useId();

  return (
    <div
      ref={setNodeRef}
      className="escdu-photo"
      data-cover={isCover || undefined}
      data-dragging={isDragging || undefined}
      data-wrong={showError || imageWrong || undefined}
      style={{ transform: transform ?? undefined, transition }}
    >
      <div className="escdu-photo__picture" {...attributes} {...listeners} aria-label={`Photograph ${index + 1}. Press the space bar to pick it up, then use the arrow keys to move it.`}>
        {picture?.url ? (
          // The admin is signed in, which the image optimizer is not.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture.thumbnailURL || picture.url} alt="" loading="lazy" draggable={false} />
        ) : (
          <span>{picture === null ? "No longer in the library" : ""}</span>
        )}
        <b>{index + 1}</b>
        {isCover && <i>{chosenCover ? "Cover" : "Cover (first)"}</i>}
      </div>
      {imageWrong && <p className="escdu-photo__wrong">{imageError}</p>}
      <label htmlFor={captionId}>Caption</label>
      <textarea
        id={captionId}
        rows={2}
        maxLength={200}
        value={caption ?? ""}
        readOnly={readOnly || saving}
        placeholder="Optional"
        onChange={(event) => setCaption(event.target.value)}
      />
      {showError && <p className="escdu-photo__wrong">{errorMessage}</p>}
      {picture && <AltText key={picture.id} picture={picture} readOnly={readOnly} onSaved={onAlt} setWriting={setWriting} />}
      <div className="escdu-photo__actions">
        {!readOnly && !chosenCover && (
          <button type="button" disabled={saving} onClick={onCover} aria-label={`Use photograph ${index + 1} as cover`}>
            Use as cover
          </button>
        )}
        {picture && (
          <a href={`${config.routes.admin}/collections/media/${picture.id}`} target="_blank" rel="noopener" aria-label={`Open photograph ${index + 1} in the library`}>
            Open
          </a>
        )}
        {!readOnly && (
          <button type="button" disabled={saving} onClick={onRemove} aria-label={`Remove photograph ${index + 1} from the album`}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}

const PAUSE = 900;

/**
 * The description for people who cannot see the photograph. It belongs to the
 * photograph in the library, so it is saved there at once and is the same
 * everywhere. One that visitors can already read is changed in the library.
 */
function AltText({
  onSaved,
  picture,
  readOnly,
  setWriting,
}: {
  onSaved: (alt: string) => void;
  picture: Picture;
  readOnly?: boolean;
  setWriting: React.Dispatch<React.SetStateAction<number>>;
}) {
  const { config } = useConfig();
  const id = useId();
  const [text, setText] = useState(picture.alt ?? "");
  const [failed, setFailed] = useState(false);
  const [editable] = useState(!picture.firstPublishedAt);
  const pending = useRef<{ alt: string; timer: number } | null>(null);
  const address = `${config.routes.api}/media/${picture.id}?draft=true&depth=0`;

  const save = useCallback(async () => {
    const next = pending.current;
    if (!next) return;
    window.clearTimeout(next.timer);
    pending.current = null;
    const alt = next.alt.replace(/\s+/g, " ").trim();
    try {
      const response = await fetch(address, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alt, _status: "draft" }),
      });
      if (!response.ok) throw new Error();
      setFailed(false);
      onSaved(alt);
    } catch {
      setFailed(true);
    } finally {
      setWriting((n) => n - 1);
    }
  }, [address, onSaved, setWriting]);
  const saveNow = useRef(save);
  useEffect(() => {
    saveNow.current = save;
  }, [save]);
  // A photograph that is removed, or a tab that is left, still keeps what was typed.
  useEffect(() => () => void saveNow.current(), []);

  if (!editable) {
    return (
      <p className="escdu-photo__alt">
        <span>Alt text</span> {picture.alt}
      </p>
    );
  }
  return (
    <>
      <label htmlFor={id}>Alt text, saved in the library</label>
      <textarea
        id={id}
        rows={2}
        maxLength={200}
        value={text}
        readOnly={readOnly}
        placeholder="What it shows, for people who cannot see it"
        data-missing={!text.trim() || undefined}
        onChange={(event) => {
          const alt = event.target.value;
          setText(alt);
          if (pending.current) window.clearTimeout(pending.current.timer);
          else setWriting((n) => n + 1);
          pending.current = { alt, timer: window.setTimeout(() => void saveNow.current(), PAUSE) };
        }}
        onBlur={() => void save()}
      />
      {failed && <p className="escdu-photo__wrong">The alt text could not be saved. Change it to try again.</p>}
    </>
  );
}
