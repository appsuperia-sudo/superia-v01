import { useCallback, useState } from "react";

interface ErrorInfo {
  message: string;
  stack?: string;
  timestamp: Date;
}

export function useErrorBoundary() {
  const [error, setError] = useState<ErrorInfo | null>(null);

  const captureError = useCallback((error: Error, context?: string) => {
    const errorInfo: ErrorInfo = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date()
    };
    
    setError(errorInfo);
    
    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error(`Error${context ? ` in ${context}` : ''}:`, error);
    }
    
    return errorInfo;
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const retry = useCallback((callback: () => void) => {
    try {
      clearError();
      callback();
    } catch (err) {
      captureError(err as Error, 'retry');
    }
  }, [clearError, captureError]);

  return { error, captureError, clearError, retry };
}