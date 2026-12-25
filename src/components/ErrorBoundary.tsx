import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  compact?: boolean;
  onReset?: () => void;
  resetLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erreur inattendue lors de l’affichage.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[NEXORA UI ErrorBoundary]', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { compact = false, onReset, resetLabel = 'Retour au tableau de bord' } = this.props;

    return (
      <div
        className={
          compact
            ? 'card-light p-8 max-w-xl mx-auto my-8 text-center space-y-5'
            : 'min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6'
        }
      >
        <div
          className={
            compact
              ? 'space-y-5'
              : 'card-light p-8 max-w-lg w-full text-center space-y-5 shadow-sm'
          }
        >
          <div className="w-12 h-12 rounded-2xl bg-[#ECFAFF] border border-[#00BFFF]/30 text-[#0091EA] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-[#111827]">
              Cette section a rencontré un problème
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Une erreur d’affichage a été interceptée afin d’éviter une page blanche. Vous pouvez revenir en arrière ou recharger la page.
            </p>
            {this.state.errorMessage && (
              <p className="text-xs font-mono text-[#64748B] bg-[#F5F7FA] border border-[#E2E8F0] rounded-xl px-3 py-2 break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {onReset && (
              <button
                type="button"
                onClick={this.handleReset}
                className="btn-cyan px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <Home className="w-4 h-4" />
                <span>{resetLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="px-5 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm font-semibold text-[#111827] hover:bg-[#F5F7FA] inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recharger la page</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
