'use client';

import { useEffect, useRef } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

/**
 * A component that listens for globally emitted 'permission-error' events.
 * Surfaces errors via a clean toast notification instead of a full-page crash.
 * Includes throttling to prevent "toast storms" from recursive errors.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();
  const lastErrorTime = useRef<number>(0);
  const lastErrorPath = useRef<string>('');

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      const { method, path } = error.request;
      const now = Date.now();
      
      // Prevent spamming toasts for the same error (throttle: 3 seconds for same path/method)
      if (path === lastErrorPath.current && (now - lastErrorTime.current < 3000)) {
        return;
      }

      lastErrorTime.current = now;
      lastErrorPath.current = path;

      // Clean up the path for the end-user display
      const displayPath = path.replace('/databases/(default)/documents/', '');

      toast({
        variant: "destructive",
        title: "Access Denied",
        description: `Your current role does not permit a ${method.toUpperCase()} operation on "${displayPath}".`,
        duration: 5000,
      });

      // Keep technical details in console for developers
      console.warn('Firestore Security Denial:', error.message, error.request);
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  return null;
}
