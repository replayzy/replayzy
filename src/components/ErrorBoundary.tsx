import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  message: string;
}

/** Contiene los fallos: si un juego se rompe, el resto de la web sigue en pie. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="notice" role="alert">
        <p>{this.props.message}</p>
        <button type="button" className="button button--primary" onClick={() => window.location.reload()}>Recargar</button>
      </div>
    );
  }
}
