
"use client";

import React, { useState, useEffect } from 'react';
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
import { 
  useCollection, 
  useFirestore, 
  useMemoFirebase, 
  useUser, 
  setDocumentNonBlocking, 
  deleteDocumentNonBlocking, 
  useDoc 
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { 
  Loader2, 
  Shield, 
  ShieldAlert, 
  ShieldCheck, 
  Users as UsersIcon, 
  AlertCircle,
  Trash2,
  MoreVertical
} from 'lucide-react';
import { User } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function RolesPage() {
  const firestore = useFirestore();
  const { user: currentUser } = useUser();
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // AGGRESSIVE UI FIX: Ensure pointer events are ALWAYS restored when modal is closed
  useEffect(() => {
    if (!userToDelete) {
      const timer = setTimeout(() => {
        document.body.style.pointerEvents = 'auto';
        document.body.style.overflow = 'auto';
        document.body.classList.remove('no-scroll');
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [userToDelete]);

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

  const handleDeleteUser = (userId: string) => {
    if (!currentUser) return;
    if (userId === currentUser.uid) {
      toast({
        variant: "destructive",
        title: "Action Prohibited",
        description: "You cannot delete your own administrative profile.",
      });
      return;
    }

    // 1. Delete profile
    const userProfileRef = doc(firestore, 'users', userId);
    deleteDocumentNonBlocking(userProfileRef);

    // 2. Cleanup role collections
    const rolePaths = ['roles_admins', 'roles_inventory_officers', 'roles_viewers'];
    rolePaths.forEach(path => {
      const roleRef = doc(firestore, path, userId);
      deleteDocumentNonBlocking(roleRef);
    });

    setUserToDelete(null);
    toast({
      title: "User deleted",
      description: "Profile and all associated roles have been removed.",
    });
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
          <CardDescription>Assign specific roles or remove access for organization members.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {usersLoading ? (
            <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead className="text-center">Admin</TableHead>
                  <TableHead className="text-center">Officer</TableHead>
                  <TableHead className="text-center">Viewer</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users?.map((u) => {
                  const isAdmin = admins?.some(a => a.id === u.id) || false;
                  const isOfficer = officers?.some(o => o.id === u.id) || false;
                  const isViewer = viewers?.some(v => v.id === u.id) || false;
                  const isSelf = u.id === currentUser?.uid;

                  return (
                    <TableRow key={u.id} className="hover:bg-accent/5">
                      <TableCell>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{u.firstName} {u.lastName}</span>
                            {isSelf && <Badge variant="secondary" className="text-[10px] h-4">You</Badge>}
                          </div>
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
                        {!isSelf && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem 
                                className="text-destructive focus:text-destructive"
                                onSelect={(e) => {
                                  e.preventDefault(); // CRITICAL: Prevent dropdown selection from fighting the alert dialog
                                  setUserToDelete(u);
                                }}
                              >
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete User
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will remove {userToDelete?.firstName}'s profile and revoke all organizational access levels. 
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => userToDelete && handleDeleteUser(userToDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Profile
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="bg-orange-50 border border-orange-100 p-4 rounded-lg flex items-start gap-3 dark:bg-orange-900/10 dark:border-orange-900/20">
        <ShieldAlert className="h-5 w-5 text-orange-600 mt-0.5" />
        <div className="text-sm text-orange-800 dark:text-orange-200">
          <p className="font-bold">Security Note</p>
          <p>Deleting a user profile removes their internal data and permissions but does not delete their Firebase Authentication account. To fully remove an account, an administrator must use the Firebase Console.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
