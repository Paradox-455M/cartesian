import { Component, type ReactNode } from "react";

/** A page that fails to render or download shows a way out instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p className="muted empty-state" role="alert">
        This page could not be shown.{" "}
        <button className="ghost" onClick={() => window.location.reload()}>
          Reload
        </button>
      </p>
    );
  }
}
