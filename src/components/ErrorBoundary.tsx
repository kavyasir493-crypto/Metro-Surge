import React from 'react';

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
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center p-6 bg-[#081226] text-white text-center">
          <div className="max-w-sm w-full bg-[#0b1936] border-2 border-amber-400/50 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h1 className="font-display text-xl font-extrabold text-amber-300">
              Metro Surge Paused
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Something went wrong while loading this screen. Reload to continue your run.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-glossy-yellow w-full py-3 rounded-2xl text-slate-950 font-display font-black text-sm cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
