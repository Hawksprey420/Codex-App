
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
  Package, 
  ArrowUpRight, 
  ArrowDownRight, 
  AlertTriangle, 
  RefreshCcw,
  History,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { InventoryItem, Transaction } from '@/lib/types';

const usageData = [
  { name: 'Mon', usage: 12 },
  { name: 'Tue', usage: 19 },
  { name: 'Wed', usage: 32 },
  { name: 'Thu', usage: 25 },
  { name: 'Fri', usage: 45 },
  { name: 'Sat', usage: 15 },
  { name: 'Sun', usage: 8 },
];

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  
  const itemsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'items');
  }, [firestore, user]);

  const transactionsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'transactions');
  }, [firestore, user]);
  
  const { data: items, isLoading: itemsLoading } = useCollection<InventoryItem>(itemsRef);
  const { data: transactions, isLoading: txLoading } = useCollection<Transaction>(transactionsRef);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  const lowStockItems = items?.filter(item => item.quantity < 10) || [];
  const totalItems = items?.length || 0;
  const categoriesCount = new Set(items?.map(i => i.category)).size;
  const recentTx = transactions?.slice(0, 5) || [];
  
  return (
    <DashboardLayout>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{itemsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : totalItems}</div>
            <p className="text-xs text-muted-foreground">Across {categoriesCount} categories</p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Currently Borrowed</CardTitle>
            <History className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">Items out with students</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{itemsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : lowStockItems.length}</div>
            <p className="text-xs text-orange-500 font-medium">Needs immediate attention</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Recent Activity</CardTitle>
            <RefreshCcw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{txLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : transactions?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Total logged transactions</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4 shadow-sm border-none bg-card">
          <CardHeader>
            <CardTitle>Inventory Usage Trends</CardTitle>
            <CardDescription>Daily item check-outs and usage activity.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usageData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: '#fff7ed'}}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="usage" radius={[4, 4, 0, 0]}>
                  {usageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.usage > 30 ? '#FFA500' : '#FFD699'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Quick Low-Stock View</CardTitle>
            <CardDescription>Items with quantity below 10 units.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {itemsLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : lowStockItems.length > 0 ? (
                lowStockItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-accent/50 flex items-center justify-center font-bold text-xs">
                        {item.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.category}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100">
                        {item.quantity} units
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-center text-muted-foreground py-8">All stock levels are healthy.</p>
              )}
              <Button asChild variant="outline" className="w-full mt-4">
                <Link href="/inventory">View All Inventory</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Latest logs from the inventory system.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {txLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : recentTx.length > 0 ? (
                recentTx.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full ${
                        tx.type === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                        tx.type === 'Adjust' ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-600'
                      }`}>
                        {tx.type === 'Borrow' ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">
                          {tx.userName || 'Unknown User'} <span className="text-muted-foreground font-normal">{tx.type?.toLowerCase()}ed</span> {tx.itemName || 'Item'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {mounted && tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '...'}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline">{tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}</Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-center text-muted-foreground py-8">No recent activity found.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
