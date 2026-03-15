"use client";

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { useCollection, useFirestore, useMemoFirebase, useUser, setDocumentNonBlocking, deleteDocumentNonBlocking, useDoc } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { Loader2, Shield, ShieldAlert, ShieldCheck, Users as UsersIcon, AlertCircle } from 'lucide-react';
import { User } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function RolesPage() {
  const firestore = useFirestore();
  const { user: currentUser } = useUser();

  // Check if current user is admin
  const adminDocRef = useMemoFirebase(() => currentUser ? doc(firestore, 'roles_admins', currentUser.uid) : null, [firestore, currentUser]);
  const { data: adminDoc, isLoading: isAdminCheckLoading } = useDoc(adminDocRef);
  
  // Fetch all user profiles
  const usersRef = useMemoFirebase(() => collection(firestore, 'users'), [firestore]);
  const { data: users, isLoading: usersLoading } = useCollection<User>(usersRef);

  // Fetch membership data from role collections
  const adminsRef = useMemoFirebase(() => collection(firestore, 'roles_admins'), [firestore]);
  const officersRef = useMemoFirebase(() => collection(firestore, 'roles_inventory_officers'), [firestore]);
  const viewersRef = useMemoFirebase(() => collection(firestore, 'roles_viewers'), [firestore]);

  const { data: admins } = useCollection(adminsRef);
  const { data: officers } = useCollection(officersRef);
  const { data: viewers } = useCollection(viewersRef);

  const toggleRole = (userId: string, rolePath: string, isCurrentlyEnabled: boolean) => {
    if (!currentUser) return;

    const roleDocRef = doc(firestore, rolePath, userId);
    
    if (isCurrentlyEnabled) {
      deleteDocumentNonBlocking(roleDocRef);
      toast({
        title: "Role revoked",
        description: `User access has been restricted.`,
      });
    } else {
      // Existence of document grants role. We can store the user's basic info for reference.
      const targetUser = users?.find(u => u.id === userId);
      setDocumentNonBlocking(roleDocRef, {
        id: userId,
        email: targetUser?.email || 'unknown',
        grantedAt: new Date().toISOString(),
        grantedBy: currentUser.uid
      }, { merge: true });
      
      toast({
        title: "Role granted",
        description: `User now has additional privileges.`,
      });
    }
  };

  if (isAdminCheckLoading) {
    return (
      <DashboardLayout>
        <div className="flex h-[50vh] w-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  if (!adminDoc) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
          <div className="h-20 w-20 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
            <AlertCircle className="h-10 w-10 text-destructive" />
          </div>
          <h2 className="text-3xl font-bold">Access Denied</h2>
          <p className="text-muted-foreground max-w-md">
            You do not have administrative privileges to access this page. 
            If you believe this is an error, please contact your organization lead.
          </p>
          <Button asChild className="mt-6">
            <Link href="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">User Roles & Access</h1>
          <p className="text-muted-foreground">Manage organization permissions and administrative access levels.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="pb-2">
            <ShieldCheck className="h-5 w-5 text-primary mb-2" />
            <CardTitle className="text-lg">Admins</CardTitle>
            <CardDescription>Full system control, role management, and audit deletion.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{admins?.length || 0}</div>
          </CardContent>
        </Card>
        
        <Card className="bg-blue-50/50 border-blue-100 dark:bg-blue-900/10 dark:border-blue-900/20">
          <CardHeader className="pb-2">
            <Shield className="h-5 w-5 text-blue-600 mb-2" />
            <CardTitle className="text-lg">Officers</CardTitle>
            <CardDescription>Manage inventory items, log transactions, and run reports.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{officers?.length || 0}</div>
          </CardContent>
        </Card>

        <Card className="bg-slate-50 border-slate-200 dark:bg-slate-900/10 dark:border-slate-800">
          <CardHeader className="pb-2">
            <UsersIcon className="h-5 w-5 text-slate-600 mb-2" />
            <CardTitle className="text-lg">Viewers</CardTitle>
            <CardDescription>Read-only access to inventory and transaction history.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{viewers?.length || 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User Directory</CardTitle>
          <CardDescription>Assign specific roles to registered organization members.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {usersLoading ? (
            <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead className="text-center">Admin</TableHead>
                  <TableHead className="text-center">Officer</TableHead>
                  <TableHead className="text-center">Viewer</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((u) => {
                  const isAdmin = admins?.some(a => a.id === u.id) || false;
                  const isOfficer = officers?.some(o => o.id === u.id) || false;
                  const isViewer = viewers?.some(v => v.id === u.id) || false;

                  return (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{u.firstName} {u.lastName}</span>
                          <span className="text-xs text-muted-foreground">{u.email}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center">
                          <Switch 
                            checked={isAdmin} 
                            onCheckedChange={() => toggleRole(u.id, 'roles_admins', isAdmin)} 
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center">
                          <Switch 
                            checked={isOfficer} 
                            onCheckedChange={() => toggleRole(u.id, 'roles_inventory_officers', isOfficer)} 
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex justify-center">
                          <Switch 
                            checked={isViewer} 
                            onCheckedChange={() => toggleRole(u.id, 'roles_viewers', isViewer)} 
                          />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {u.id === currentUser?.uid && <Badge variant="outline">You</Badge>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="bg-orange-50 border border-orange-100 p-4 rounded-lg flex items-start gap-3 dark:bg-orange-900/10 dark:border-orange-900/20">
        <ShieldAlert className="h-5 w-5 text-orange-600 mt-0.5" />
        <div className="text-sm text-orange-800 dark:text-orange-200">
          <p className="font-bold">Security Tip</p>
          <p>Roles are stored in denormalized collections for maximum performance and security rule independence. Changes take effect instantly across the organization.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
