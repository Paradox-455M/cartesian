import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import "@fontsource/instrument-serif/latin-400.css";
import App from "./App";
import "./styles.css";
import { parseHash } from "./hooks/useRoute";
import { preloadTrack } from "./tracks";

// Ask for the track before React has to get as far as rendering.
preloadTrack(parseHash(window.location.hash).track);

// Offline use. Not in development, where saved files would hide changes.
if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
