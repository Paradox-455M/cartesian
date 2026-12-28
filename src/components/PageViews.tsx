import { Analytics } from "@vercel/analytics/react";
import { hrefFor, type Route } from "../hooks/useRoute";

/**
 * Counts page views with Vercel Web Analytics. Pages live after the `#`, which it does not see,
 * so each one is reported by hand. Only Vercel serves the script, so other builds send nothing.
 */
export function PageViews({ route }: { route: Route }) {
  if (!import.meta.env.VERCEL) return null;
  const path = hrefFor(route).slice(1) || "/";
  // Groups every chapter, and every question, in the dashboard's routes view.
  const pattern = path
    .replace(/chapter\/\d+/, "chapter/[n]")
    .replace(/(question|bug)\/[a-z0-9-]+/, "$1/[slug]");
  return <Analytics route={pattern} path={path} />;
}
