import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  scopeLabel?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

/** Fängt Fehler einer Ansicht ab; Navigation und Shell bleiben benutzbar. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, message: error instanceof Error ? error.message : 'Unbekannter Darstellungsfehler' };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Technische Details ohne Geheimnisse in der Konsole; die Ansicht bleibt kontrolliert.
    console.error(`[ui] Darstellungsfehler in ${this.props.scopeLabel ?? 'Ansicht'}:`, error.message, info.componentStack?.split('\n')[1] ?? '');
  }

  private reset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <section className="notice notice-error" role="alert" aria-labelledby="error-boundary-title">
          <h2 id="error-boundary-title">Diese Ansicht konnte nicht dargestellt werden</h2>
          <p>Der Fehler ist auf diese Ansicht begrenzt. Navigation und andere Bereiche bleiben bedienbar.</p>
          <p className="technical">Technische Details: {this.state.message}</p>
          <button type="button" onClick={this.reset}>Ansicht erneut versuchen</button>
        </section>
      );
    }
    return this.props.children;
  }
}
