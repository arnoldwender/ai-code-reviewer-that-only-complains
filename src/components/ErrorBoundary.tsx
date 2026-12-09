import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-black text-terminal-orange font-mono flex flex-col items-center justify-center p-6 text-center"
        >
          <p className="text-sm tracking-[2px] uppercase mb-3">
            CRITICAL REVIEWER CRASH
          </p>
          <p className="text-xs text-terminal-dim mb-5 max-w-md">
            Your code broke even our satirical code reviewer. Honestly, impressive.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="border border-terminal-orange px-4 py-2 text-xs tracking-[2px] uppercase text-terminal-orange bg-transparent hover:bg-terminal-orange hover:text-black transition-colors cursor-pointer"
          >
            REBOOT REVIEWER
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
