import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[ELYA AI UI ErrorBoundary]:', error);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-screen flex items-center justify-center p-6 elya-canvas-bg text-[#FFFFFF]">
          <div className="max-w-md w-full rounded-2xl bg-[#101B3D] border border-[rgba(8,199,214,0.24)] p-6 space-y-4 text-center">
            <div className="w-11 h-11 mx-auto rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold">Something went wrong</h1>
              <p className="text-xs text-[#B8C6D9] leading-relaxed">
                {this.state.message}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-1">
              <Button variant="primary" size="sm" onClick={this.handleReload}>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
