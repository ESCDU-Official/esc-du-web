"use client";

/*
 * The last resort: when not even the frame of the website or the admin can be
 * built, for example because the database does not answer. It stands alone: no
 * CMS, no fonts, no other style, so that nothing else can fail with it.
 */

const button = { display: "inline-block", padding: "0.9rem 1.5rem", borderRadius: "999px", border: "1px solid #175b3a", font: "500 0.9rem/1.2 system-ui, sans-serif", textDecoration: "none", cursor: "pointer" } as const;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : "";
  return (
    <html lang="en">
      <head>
        <title>This website cannot be shown right now | ESCDU</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ margin: 0, minHeight: "100vh", boxSizing: "border-box", padding: "clamp(1.5rem, 6vw, 5rem)", background: "linear-gradient(160deg, #f7f5ef 55%, #dfeee2)", color: "#191e1b", font: "400 1.1rem/1.65 system-ui, sans-serif" }}>
        <main>
          {/* eslint-disable-next-line @next/next/no-img-element -- the image service may be what fails */}
          <img src="/brand/escdu-logo.png" alt="Economics Study Center, University of Dhaka" height={44} style={{ height: 44, width: "auto" }} />
          <h1 style={{ maxWidth: "44rem", margin: "clamp(3rem, 12vh, 8rem) 0 1.5rem", font: "300 clamp(min(2.4rem,12vw), 7vw, 4.5rem)/1.08 Georgia, serif", letterSpacing: "-0.02em" }}>This website cannot be shown right now.</h1>
          <p style={{ maxWidth: "34rem", margin: "0 0 2.5rem" }}>The problem is on our side, and it is often over after a moment. Nothing you did caused it.</p>
          <p style={{ display: "flex", flexWrap: "wrap", gap: "1rem", margin: 0 }}>
            <button type="button" onClick={retry} style={{ ...button, background: "#175b3a", color: "#f7f5ef" }}>
              Try again
            </button>
            {/* A full load, because what is open may be broken. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...button, background: "transparent", color: "#175b3a" }}>
              Go to the homepage
            </a>
          </p>
          {/^[\w-]{1,40}$/.test(digest) && <p style={{ marginTop: "3rem", fontSize: "0.9rem" }}>If you write to us about this, please name this number: {digest}</p>}
        </main>
      </body>
    </html>
  );
}
