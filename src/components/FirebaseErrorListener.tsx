'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

/**
 * A component that listens for globally emitted 'permission-error' events.
 * Surfaces errors via a clean toast notification instead of a full-page crash.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      const { method, path } = error.request;
      // Clean up the path for the end-user display
      const displayPath = path.replace('/databases/(default)/documents/', '');

      toast({
        variant: "destructive",
        title: "Access Denied",
        description: `Your current role does not permit a ${method.toUpperCase()} operation on "${displayPath}".`,
        duration: 8000,
      });

      // Keep the full technical details in the console for the developer/AI
      console.warn('Firestore Security Denial:', error.message, error.request);
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  return null;
}
