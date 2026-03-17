"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp, initiateGoogleSignIn } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Package, ShieldCheck, Zap, Mail, Lock, UserPlus, LogIn, Info, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [localLoading, setLocalLoading] = useState(false);

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleQuickLogin = async () => {
    setLocalLoading(true);
    try {
      await initiateAnonymousSignIn(auth);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Guest Login Failed",
        description: error.message || "An unexpected error occurred.",
      });
      setLocalLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLocalLoading(true);
    try {
      await initiateGoogleSignIn(auth);
      // Success will be handled by the useEffect redirect
    } catch (error: any) {
      // If the user closes the popup or it's blocked, we reset the loading state
      console.error("Google Auth Error:", error);
      
      let errorMessage = error.message || "Could not complete Google sign-in.";
      
      if (error.code === 'auth/popup-blocked') {
        errorMessage = "The login popup was blocked by your browser. Please allow popups for this site.";
      } else if (error.code === 'auth/unauthorized-domain') {
        errorMessage = "This domain is not authorized for Firebase Auth. Please add it to 'Authorized domains' in the Firebase Console.";
      } else if (error.code === 'auth/popup-closed-by-user') {
        errorMessage = "The login window was closed before finishing. Please try again.";
      }

      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: errorMessage,
      });
      setLocalLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLocalLoading(true);
    try {
      if (authMode === 'signin') {
        await initiateEmailSignIn(auth, email, password);
      } else {
        await initiateEmailSignUp(auth, email, password);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: authMode === 'signin' ? "Sign In Failed" : "Sign Up Failed",
        description: error.message || "Check your credentials and try again.",
      });
      setLocalLoading(false);
    }
  };

  const isPending = isUserLoading || localLoading;

  return (
    <div className="min-h-screen bg-accent/20 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary text-primary-foreground shadow-lg mb-4">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">Codex</h1>
          <p className="text-muted-foreground">Smart Inventory for Organizations</p>
        </div>

        <Tabs defaultValue="signin" className="w-full" onValueChange={(v) => setAuthMode(v as 'signin' | 'signup')}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
          
          <Card className="border-none shadow-xl bg-card">
            <CardHeader>
              <CardTitle>{authMode === 'signin' ? 'Welcome Back' : 'Create Account'}</CardTitle>
              <CardDescription>
                {authMode === 'signin' 
                  ? "Sign in to manage your organization's physical assets." 
                  : "Join Codex to start tracking inventory for your group."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEmailAuth} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="name@example.com" 
                      className="pl-10 h-11"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="password" 
                      type="password" 
                      placeholder="••••••••" 
                      className="pl-10 h-11"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full h-11 gap-2 text-primary-foreground"
                  disabled={isPending}
                >
                  {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : (authMode === 'signin' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />)}
                  {isPending ? "Authenticating..." : (authMode === 'signin' ? "Sign In" : "Sign Up")}
                </Button>
              </form>

              <div className="relative py-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-muted" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground font-medium">Or continue with</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <Button 
                  onClick={handleGoogleLogin} 
                  variant="outline"
                  className="w-full h-11 gap-2 border-primary/20 hover:bg-primary/5 transition-colors"
                  disabled={isPending}
                >
                  {localLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  )}
                  Google
                </Button>
                <Button 
                  onClick={handleQuickLogin} 
                  variant="outline"
                  className="w-full h-11 gap-2 border-primary/20 hover:bg-primary/5 transition-colors"
                  disabled={isPending}
                >
                  {isUserLoading ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Zap className="h-4 w-4 text-primary fill-primary" />}
                  Guest Access
                </Button>
              </div>

              <div className="bg-primary/5 p-4 rounded-xl flex items-start gap-3 border border-primary/10">
                <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                <p className="text-[11px] text-muted-foreground leading-normal">
                  <strong>Tip:</strong> Use <span className="text-primary font-bold">Guest Access</span> to instantly explore the dashboard and inventory management tools without creating an account.
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 pt-0 pb-6">
              <p className="text-[10px] text-center text-muted-foreground px-8">
                By clicking continue, you agree to our Terms of Service and Privacy Policy.
              </p>
            </CardFooter>
          </Card>
        </Tabs>

        <div className="grid grid-cols-3 gap-4 text-center pb-8">
          <div className="space-y-1">
            <div className="mx-auto h-9 w-9 rounded-full bg-card flex items-center justify-center shadow-sm border border-border/50">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Secure</p>
          </div>
          <div className="space-y-1">
            <div className="mx-auto h-9 w-9 rounded-full bg-card flex items-center justify-center shadow-sm border border-border/50">
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Fast</p>
          </div>
          <div className="space-y-1">
            <div className="mx-auto h-9 w-9 rounded-full bg-card flex items-center justify-center shadow-sm border border-border/50">
              <Package className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Accurate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
