'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

/**
 * A component that listens for globally emitted 'permission-error' events.
 * Instead of throwing the error (which triggers the Next.js error overlay),
 * it displays a destructive toast to notify the user/developer of the issue
 * without halting the application's execution.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      // Surface the error via a toast instead of throwing to prevent app "crashes".
      // This keeps the UI interactive while notifying the developer of security rule denials.
      toast({
        variant: "destructive",
        title: "Firestore Permission Error",
        description: error.message,
        duration: 10000, // Display for 10 seconds to allow for reading/copying context
      });
    };

    errorEmitter.on('permission-error', handleError);

    // Unsubscribe on unmount to prevent memory leaks.
    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  // This component renders nothing visually on its own.
  return null;
}
