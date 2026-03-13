"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { initiateAnonymousSignIn, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Package, ShieldCheck, Zap, Mail, Lock, UserPlus, LogIn } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function LoginPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleQuickLogin = () => {
    initiateAnonymousSignIn(auth);
  };

  const handleEmailAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    if (authMode === 'signin') {
      initiateEmailSignIn(auth, email, password);
    } else {
      initiateEmailSignUp(auth, email, password);
    }
  };

  return (
    <div className="min-h-screen bg-accent/20 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary text-primary-foreground shadow-lg mb-4">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">Codex</h1>
          <p className="text-muted-foreground">Smart Inventory for Student Governments</p>
        </div>

        <Tabs defaultValue="signin" className="w-full" onValueChange={(v) => setAuthMode(v as 'signin' | 'signup')}>
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="signin">Sign In</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
          
          <Card className="border-none shadow-xl">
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
                      className="pl-10"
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
                      className="pl-10"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full h-11 gap-2"
                  disabled={isUserLoading}
                >
                  {authMode === 'signin' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {isUserLoading ? "Authenticating..." : (authMode === 'signin' ? "Sign In" : "Sign Up")}
                </Button>
              </form>

              <div className="relative py-6">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-muted" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
              </div>

              <Button 
                onClick={handleQuickLogin} 
                variant="outline"
                className="w-full h-11 gap-2 border-primary/20 hover:bg-primary/5"
                disabled={isUserLoading}
              >
                <Zap className="h-4 w-4 text-primary fill-primary" />
                Quick Access (Demo)
              </Button>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <p className="text-xs text-center text-muted-foreground px-8">
                By clicking continue, you agree to our Terms of Service and Privacy Policy.
              </p>
            </CardFooter>
          </Card>
        </Tabs>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="space-y-1">
            <div className="mx-auto h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Secure</p>
          </div>
          <div className="space-y-1">
            <div className="mx-auto h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-sm">
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Fast</p>
          </div>
          <div className="space-y-1">
            <div className="mx-auto h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-sm">
              <Package className="h-4 w-4 text-primary" />
            </div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Accurate</p>
          </div>
        </div>
      </div>
    </div>
  );
}
