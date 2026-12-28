"use client";

import { Button, useField } from "@payloadcms/ui";
import { useState } from "react";
import { playerAddress, videoAddress, videoId, watchAddress } from "../../content/video";

/** Under a video's address: whether it is understood, and the video itself, so that a wrong link is noticed before publishing. */
export function VideoPreview() {
  const { path, value } = useField<string>();
  const [shown, setShown] = useState<string>();
  if (typeof value !== "string" || !value.trim()) return null;
  const id = videoId(value);
  if (!id) {
    return (
      <p className="escdu-count" data-long role="status">
        {String(videoAddress(value))}.
      </p>
    );
  }
  return (
    <div className="escdu-video">
      <p className="escdu-count">
        Video {id}.{" "}
        <a href={watchAddress(id)} target="_blank" rel="noopener noreferrer">
          Open on YouTube
        </a>
      </p>
      {shown === id ? (
        <>
          <iframe
            src={playerAddress(id, window.location.origin)}
            title="Preview of the video"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p className="escdu-count">If it says that the video is unavailable here, visitors will see the same. They can still follow the link to YouTube.</p>
        </>
      ) : (
        <Button id={`${path}-preview`} buttonStyle="secondary" size="small" margin={false} onClick={() => setShown(id)}>
          Check the video here
        </Button>
      )}
    </div>
  );
}
