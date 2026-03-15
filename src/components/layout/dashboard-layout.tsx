
"use client";

import * as React from "react";
import { 
  LayoutDashboard, 
  Package, 
  History, 
  FileText, 
  Lightbulb, 
  Users,
  LogOut,
  Bell,
  ChevronRight,
  Loader2,
  Shield,
  ShieldCheck,
  User as UserIcon,
  AlertTriangle,
  Clock
} from "lucide-react";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarHeader, 
  SidebarMenu, 
  SidebarMenuButton, 
  SidebarMenuItem, 
  SidebarProvider, 
  SidebarTrigger,
  SidebarInset
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useUser, useAuth, useFirestore, useDoc, useCollection, useMemoFirebase, setDocumentNonBlocking, updateDocumentNonBlocking } from "@/firebase";
import { signOut } from "firebase/auth";
import { doc, getDoc, collection } from "firebase/firestore";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { InventoryItem } from "@/lib/types";

const NAVIGATION = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Inventory", href: "/inventory", icon: Package },
  { name: "Transactions", href: "/transactions", icon: History },
  { name: "Reports", href: "/reports", icon: FileText },
  { name: "AI Advisor", href: "/advisor", icon: Lightbulb },
  { name: "User Roles", href: "/roles", icon: Users, adminOnly: true },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  // Role checks
  const adminRef = useMemoFirebase(() => user ? doc(firestore, 'roles_admins', user.uid) : null, [firestore, user]);
  const officerRef = useMemoFirebase(() => user ? doc(firestore, 'roles_inventory_officers', user.uid) : null, [firestore, user]);
  const viewerRef = useMemoFirebase(() => user ? doc(firestore, 'roles_viewers', user.uid) : null, [firestore, user]);

  const { data: adminDoc } = useDoc(adminRef);
  const { data: officerDoc } = useDoc(officerRef);
  const { data: viewerDoc } = useDoc(viewerRef);

  // Auto-notification for low stock
  const itemsRef = useMemoFirebase(() => collection(firestore, 'items'), [firestore]);
  const { data: items } = useCollection<InventoryItem>(itemsRef);
  const lowStockItems = React.useMemo(() => items?.filter(i => i.quantity < 10) || [], [items]);

  const displayRoles = React.useMemo(() => {
    const r = [];
    if (adminDoc) r.push('Admin');
    if (officerDoc) r.push('Officer');
    if (viewerDoc) r.push('Viewer');
    return r.length > 0 ? r.join(', ') : 'No Role';
  }, [adminDoc, officerDoc, viewerDoc]);

  // Bootstrap user
  React.useEffect(() => {
    if (user && firestore) {
      const userRef = doc(firestore, 'users', user.uid);
      const isDaven = user.email === 'davenvillar@gmail.com';

      getDoc(userRef).then(snap => {
        if (!snap.exists()) {
          const names = (user.displayName || "Guest User").split(' ');
          setDocumentNonBlocking(userRef, {
            id: user.uid,
            firstName: names[0] || 'Guest',
            lastName: names.slice(1).join(' ') || 'User',
            email: user.email || 'anonymous@codex.app',
            role: isDaven ? 'Admin' : 'Viewer'
          }, { merge: true });
        }
      });

      if (isDaven) {
        const adminRoleRef = doc(firestore, 'roles_admins', user.uid);
        getDoc(adminRoleRef).then(snap => {
          if (!snap.exists()) {
            setDocumentNonBlocking(adminRoleRef, {
              id: user.uid,
              email: user.email,
              grantedAt: new Date().toISOString(),
              grantedBy: 'system-bootstrap'
            }, { merge: true });
          }
        });
      }
    }
  }, [user, firestore]);

  React.useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  if (isUserLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  const filteredNavigation = NAVIGATION.filter(item => !item.adminOnly || adminDoc);

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
        <Sidebar variant="inset" className="border-r">
          <SidebarHeader className="h-16 flex items-center px-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="bg-primary p-1.5 rounded-lg shadow-sm">
                <Package className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold tracking-tight">Codex</span>
            </Link>
          </SidebarHeader>
          <SidebarContent className="px-2">
            <SidebarMenu>
              {filteredNavigation.map((item) => (
                <SidebarMenuItem key={item.name}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={pathname === item.href}
                    tooltip={item.name}
                    className="h-11 px-4"
                  >
                    <Link href={item.href}>
                      <item.icon className="h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
          <SidebarFooter className="p-4">
            <div className="bg-accent/50 p-4 rounded-xl border border-accent">
              <p className="text-xs font-semibold text-accent-foreground mb-2 uppercase tracking-wider">Access Level</p>
              <div className="flex items-center gap-2">
                {adminDoc ? <ShieldCheck className="h-4 w-4 text-primary" /> : <UserIcon className="h-4 w-4 text-muted-foreground" />}
                <span className="text-sm font-bold truncate">{displayRoles}</span>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <SidebarInset className="flex flex-col h-full bg-background">
          <header className="h-16 border-b bg-card flex items-center justify-between px-6 shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="md:hidden" />
              <div className="hidden md:block">
                <h2 className="text-lg font-semibold capitalize">
                  {pathname.split('/').pop()?.replace('-', ' ') || 'Dashboard'}
                </h2>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <ThemeToggle />
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-9 w-9">
                    <Bell className="h-5 w-5" />
                    {lowStockItems.length > 0 && (
                      <span className="absolute top-2 right-2 h-2 w-2 bg-primary rounded-full ring-2 ring-card" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 p-0">
                  <DropdownMenuLabel className="p-4 border-b">
                    System Notifications
                  </DropdownMenuLabel>
                  <ScrollArea className="h-64">
                    {lowStockItems.length > 0 ? (
                      <div className="p-2 space-y-2">
                        {lowStockItems.map(item => (
                          <div key={item.id} className="p-3 rounded-lg bg-orange-50 border border-orange-100 flex items-start gap-3">
                            <AlertTriangle className="h-4 w-4 text-orange-600 mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-orange-900">Low Stock Alert</p>
                              <p className="text-[11px] text-orange-800">{item.name} has only {item.quantity} units remaining.</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-8 text-center text-muted-foreground">
                        <Clock className="h-8 w-8 mx-auto mb-2 opacity-20" />
                        <p className="text-xs">No active alerts</p>
                      </div>
                    )}
                  </ScrollArea>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="p-3 justify-center text-xs font-bold text-primary" asChild>
                    <Link href="/inventory">View Full Inventory</Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="h-8 w-px bg-border mx-1" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-9 gap-2 pl-1 pr-2">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
                        {user.displayName?.charAt(0) || user.email?.charAt(0).toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium hidden sm:inline-block">
                      {user.isAnonymous ? 'Guest User' : user.displayName || user.email?.split('@')[0]}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">Profile Settings</Link>
                  </DropdownMenuItem>
                  {adminDoc && (
                    <DropdownMenuItem asChild>
                      <Link href="/roles">Manage Access</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="mx-auto max-w-7xl space-y-8">
              {children}
            </div>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
