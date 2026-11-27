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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6F6] dark:bg-[#0D0000] text-[#170000] dark:text-[#F7F2F2] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#170000] border border-[#690000]/20 dark:border-[#AA0000]/30 rounded-xl p-8 space-y-4">
            <p className="text-xs font-mono-tabular tracking-widest uppercase text-[#AA0000] dark:text-[#E84848]">
              Service Notice
            </p>
            <h1 className="text-2xl font-display font-semibold">
              Unable to load this view
            </h1>
            <p className="text-sm text-[#4D2D2D] dark:text-[#C5AAAA] leading-relaxed">
              We encountered a temporary issue while loading this page. Please refresh or return to the homepage to continue browsing.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-4 py-2 bg-[#690000] hover:bg-[#AA0000] text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
