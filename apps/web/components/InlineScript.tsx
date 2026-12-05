/** A string literal for use inside an inline script; "<" is escaped so it can't close the tag. */
export const js = (v: string) => JSON.stringify(v).replace(/</g, "\\u003c");

/**
 * Runs a small script while the server HTML is parsed, before first paint.
 * On the client the script is rendered as text/plain, so it never runs twice.
 * Pattern from the Next.js guide "How to prevent flash before hydration".
 */
export default function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
