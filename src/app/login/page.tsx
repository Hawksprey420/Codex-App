
"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ShieldCheck, Zap } from 'lucide-react';

export default function LoginPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleQuickLogin = () => {
    initiateAnonymousSignIn(auth);
  };

  return (
    <div className="min-h-screen bg-accent/20 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-primary text-primary-foreground shadow-lg mb-4">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">InventiGov</h1>
          <p className="text-muted-foreground">Smart Inventory for Student Governments</p>
        </div>

        <Card className="border-none shadow-xl">
          <CardHeader>
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>Sign in to manage your organization's physical assets.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={handleQuickLogin} 
              className="w-full h-12 text-lg gap-2"
              disabled={isUserLoading}
            >
              <Zap className="h-5 w-5 fill-current" />
              {isUserLoading ? "Connecting..." : "Quick Access (Demo)"}
            </Button>
            
            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">Coming Soon</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" disabled className="w-full">
                Email Login
              </Button>
              <Button variant="outline" disabled className="w-full">
                SSO Login
              </Button>
            </div>
          </CardContent>
        </Card>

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
