
"use client";

import React, { useState, useEffect, useMemo } from 'react';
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
  Loader2,
  PieChart as PieChartIcon
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import { collection } from 'firebase/firestore';
import { InventoryItem, Transaction } from '@/lib/types';
import { subDays, format, isSameDay, startOfDay, parseISO } from 'date-fns';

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

  // Calculate stats
  const lowStockItems = useMemo(() => items?.filter(item => item.quantity < 10) || [], [items]);
  const totalItems = items?.length || 0;
  
  const categoryData = useMemo(() => {
    if (!items) return [];
    const counts: Record<string, number> = {};
    items.forEach(item => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [items]);

  const usageTrendData = useMemo(() => {
    if (!transactions) return [];
    
    // Create an array for the last 7 days with 0 counts initially
    const days = Array.from({ length: 7 }).map((_, i) => {
      const date = subDays(new Date(), 6 - i);
      return { 
        date,
        name: format(date, 'EEE'), 
        usage: 0 
      };
    });

    // Populate counts from transactions
    transactions.forEach(tx => {
      const txDateStr = tx.transactionDate || tx.timestamp;
      if (!txDateStr) return;
      
      const txDate = typeof txDateStr === 'string' ? parseISO(txDateStr) : new Date(txDateStr);
      
      days.forEach(day => {
        if (isSameDay(startOfDay(txDate), startOfDay(day.date))) {
          day.usage += 1;
        }
      });
    });
    
    return days;
  }, [transactions]);

  const borrowedCount = useMemo(() => {
    if (!transactions) return 0;
    const borrows = transactions.filter(tx => (tx.transactionType || tx.type) === 'Borrow').length;
    const returns = transactions.filter(tx => (tx.transactionType || tx.type) === 'Return').length;
    return Math.max(0, borrows - returns);
  }, [transactions]);

  const COLORS = ['#F59E0B', '#3B82F6', '#10B981', '#6366F1', '#EC4899'];
  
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
            <p className="text-xs text-muted-foreground">In active inventory</p>
          </CardContent>
        </Card>
        
        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-blue-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Estimated Out</CardTitle>
            <History className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{txLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : borrowedCount}</div>
            <p className="text-xs text-muted-foreground">Borrowed items</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow border-l-4 border-l-orange-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{itemsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : lowStockItems.length}</div>
            <p className="text-xs text-orange-500 font-medium">Under 10 units</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Weekly Activity</CardTitle>
            <RefreshCcw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{txLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : transactions?.length || 0}</div>
            <p className="text-xs text-muted-foreground">Logged transactions</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4 shadow-sm border-none bg-card">
          <CardHeader>
            <CardTitle>System Activity Trend</CardTitle>
            <CardDescription>Daily transaction volume over the last 7 days.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {mounted && usageTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={usageTrendData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f1" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    cursor={{fill: '#fff7ed'}}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="usage" radius={[4, 4, 0, 0]}>
                    {usageTrendData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.usage > 5 ? '#FFA500' : '#FFD699'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground opacity-20" />
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Category Distribution</CardTitle>
            <CardDescription>Inventory spread across departments.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center">
            {mounted && categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-muted-foreground">
                <PieChartIcon className="h-12 w-12 mx-auto mb-2 opacity-20" />
                <p className="text-sm">No data for distribution</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest logs from the inventory system.</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/transactions">View All</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {txLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
              ) : transactions && transactions.length > 0 ? (
                transactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/30 transition-colors border border-transparent hover:border-accent">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full ${
                        (tx.transactionType || tx.type) === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                        (tx.transactionType || tx.type) === 'Adjust' ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-600'
                      }`}>
                        {(tx.quantityAffected || tx.quantity) < 0 ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-sm font-medium leading-none">
                          <span className="font-bold">{tx.userName}</span> 
                          <span className="text-muted-foreground mx-1">performed</span>
                          <span className="text-primary">{(tx.transactionType || tx.type)}</span>
                          <span className="text-muted-foreground mx-1">on</span>
                          {tx.itemName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {mounted && (tx.transactionDate || tx.timestamp) ? new Date(tx.transactionDate || tx.timestamp!).toLocaleString() : '...'}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className={(tx.quantityAffected || tx.quantity) > 0 ? 'border-green-200 text-green-700' : 'border-orange-200 text-orange-700'}>
                      {(tx.quantityAffected || tx.quantity) > 0 ? `+${tx.quantityAffected || tx.quantity}` : tx.quantityAffected || tx.quantity}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-center text-muted-foreground py-8 italic">No recent activity found.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
