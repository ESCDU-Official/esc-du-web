"use client";

import { Button, useCollapsible, useConfig, useField, useFormFields } from "@payloadcms/ui";
import { useEffect, useRef, useState } from "react";
import { framePosition, PORTRAIT_RATIO } from "../../lib/portrait";

type Picture = { id: string; src: string; ratio?: number };

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)));
const idOf = (value: unknown) => {
  const id = value && typeof value === "object" && "id" in value ? value.id : value;
  return typeof id === "string" && id ? id : undefined;
};

/**
 * Chooses the part of a photograph that shows in this person's portrait frame.
 * Only two numbers are saved, with the person. The photograph is not changed,
 * so other people and pages that use it keep their own framing.
 */
export function PortraitFraming({ noun, path }: { noun: string; path: string }) {
  const row = path.slice(0, path.lastIndexOf("."));
  const { config } = useConfig();
  const { isCollapsed } = useCollapsible();
  const photo = useFormFields(([fields]) => idOf(fields[`${row}.photo`]?.value));
  const rowId = useFormFields(([fields]) => fields[`${row}.id`]?.value);
  const { setValue: setX, value: frameX } = useField<number | null>({ path: `${row}.frameX` });
  const { setValue: setY, value: frameY } = useField<number | null>({ path: `${row}.frameY` });
  const [picture, setPicture] = useState<Picture | null>(null);
  const grip = useRef<{ x: number; y: number; frameX: number; frameY: number } | null>(null);
  const before = useRef({ photo, rowId });

  // Another photograph starts in the middle again. Moving the row is not a change of photograph.
  useEffect(() => {
    const changed = before.current.photo && before.current.photo !== photo && before.current.rowId === rowId;
    before.current = { photo, rowId };
    if (!changed) return;
    setX(null);
    setY(null);
  }, [photo, rowId, setX, setY]);

  // Read only once the row is open, so that a long list stays light.
  useEffect(() => {
    if (!photo || isCollapsed || picture?.id === photo) return;
    let open = true;
    fetch(`${config.routes.api}/media/${photo}?depth=0&draft=true`, { credentials: "include" })
      .then((response) => (response.ok ? response.json() : null))
      .then((media) => open && media?.url && setPicture({ id: photo, src: media.thumbnailURL || media.url }))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, [config.routes.api, isCollapsed, photo, picture?.id]);

  if (!photo || picture?.id !== photo) return null;
  const x = frameX ?? 50;
  const y = frameY ?? 50;
  // The frame's size within the photograph, from 0 to 1. One side always fits exactly.
  const ratio = picture.ratio ?? PORTRAIT_RATIO;
  const width = Math.min(1, PORTRAIT_RATIO / ratio);
  const height = Math.min(1, ratio / PORTRAIT_RATIO);
  const room = { x: 1 - width > 0.01, y: 1 - height > 0.01 };

  const move = (nextX: number, nextY: number) => {
    if (room.x) setX(clamp(nextX));
    if (room.y) setY(clamp(nextY));
  };
  const point = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !picture.ratio) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = point(event);
    const left = (x / 100) * (1 - width);
    const top = (y / 100) * (1 - height);
    const inside = at.x >= left && at.x <= left + width && at.y >= top && at.y <= top + height;
    let [startX, startY] = [x, y];
    // A press outside the frame brings the frame there.
    if (!inside) {
      if (room.x) startX = clamp(((at.x - width / 2) / (1 - width)) * 100);
      if (room.y) startY = clamp(((at.y - height / 2) / (1 - height)) * 100);
      move(startX, startY);
    }
    grip.current = { ...at, frameX: startX, frameY: startY };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const from = grip.current;
    if (!from) return;
    const at = point(event);
    move(from.frameX + ((at.x - from.x) / (1 - width || 1)) * 100, from.frameY + ((at.y - from.y) / (1 - height || 1)) * 100);
  };
  const release = () => {
    grip.current = null;
  };

  const sliders = [
    { name: "Left to right", value: x, set: setX, on: room.x },
    { name: "Top to bottom", value: y, set: setY, on: room.y },
  ];

  return (
    <fieldset className="escdu-framing">
      <legend>Portrait framing</legend>
      <p>
        {!picture.ratio || room.x || room.y
          ? `Drag the frame over the part to show. Only this ${noun}’s portrait changes, never the photograph.`
          : "This photograph has the shape of the portrait frame, so all of it shows."}
      </p>
      <div className="escdu-framing__stage">
        <div className="escdu-framing__photo" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={release} onPointerCancel={release}>
          {/* The admin is signed in, which the image optimizer is not. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={picture.src}
            alt="The whole photograph"
            draggable={false}
            onLoad={({ currentTarget: { naturalHeight, naturalWidth } }) =>
              naturalHeight && setPicture({ ...picture, ratio: naturalWidth / naturalHeight })
            }
          />
          {picture.ratio && (
            <span
              aria-hidden="true"
              style={{
                width: `${width * 100}%`,
                height: `${height * 100}%`,
                left: `${x * (1 - width)}%`,
                top: `${y * (1 - height)}%`,
              }}
            />
          )}
        </div>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture.src} alt="The portrait as it will show" draggable={false} style={{ objectPosition: framePosition({ frameX, frameY }) }} />
          <figcaption>On the website</figcaption>
        </figure>
        <div className="escdu-framing__sliders">
          {sliders.map(({ name, on, set, value }) => (
            <label key={name} data-off={!on || undefined}>
              {name}
              <input type="range" min={0} max={100} value={value} disabled={!on} onChange={(event) => set(Number(event.target.value))} />
            </label>
          ))}
          <Button
            buttonStyle="secondary"
            size="small"
            disabled={frameX == null && frameY == null}
            onClick={() => {
              setX(null);
              setY(null);
            }}
          >
            Back to the middle
          </Button>
        </div>
      </div>
    </fieldset>
  );
}
