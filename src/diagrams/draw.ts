/**
 * Draws one diagram with Mermaid in the colours of the current page. It runs in the browser that
 * `scripts/diagrams.mjs` drives; the app shows the saved files and never imports this.
 */
import mermaid from "mermaid";

export async function draw(source: string, id: string, dark: boolean) {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  // Text is measured while drawing, so the font has to be there first.
  await document.fonts.load(`14px ${v("--sans")}`);
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    fontFamily: v("--sans"),
    themeVariables: {
      darkMode: dark,
      background: v("--panel"),
      primaryColor: v("--panel"),
      primaryTextColor: v("--ink"),
      primaryBorderColor: v("--line"),
      lineColor: v("--muted"),
      textColor: v("--ink"),
      edgeLabelBackground: v("--panel"),
      fontSize: "14px",
    },
  });
  return (await mermaid.render(id, source)).svg;
}
