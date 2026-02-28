"use client";

import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { MOCK_TRANSACTIONS } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Filter, 
  Download, 
  Search,
  PlusCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function TransactionsPage() {
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Transaction Logbook</h1>
          <p className="text-muted-foreground">Complete audit trail of all inventory movements and stock changes.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" /> Export Log
          </Button>
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
            <PlusCircle className="h-4 w-4" /> New Transaction
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <CardHeader className="bg-card border-b px-6 py-4">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="relative max-w-sm w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by item, user, or ID..." 
                className="pl-9 h-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-10 gap-2">
                <Filter className="h-4 w-4" /> All Types
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-accent/30">
              <TableRow>
                <TableHead className="font-semibold">Transaction ID</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold">Item</TableHead>
                <TableHead className="font-semibold">Quantity</TableHead>
                <TableHead className="font-semibold">Performed By</TableHead>
                <TableHead className="font-semibold">Date & Time</TableHead>
                <TableHead className="font-semibold">Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_TRANSACTIONS.map((tx) => (
                <TableRow key={tx.id} className="hover:bg-accent/10">
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    #{tx.id}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-full ${
                        tx.type === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                        tx.type === 'Adjust' ? 'bg-gray-100 text-gray-600' : 'bg-green-100 text-green-600'
                      }`}>
                        {tx.type === 'Borrow' ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      </div>
                      <span className="text-sm font-medium">{tx.type}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="font-medium">{tx.itemName}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={tx.quantity > 0 ? 'default' : 'secondary'} className={tx.quantity > 0 ? 'bg-green-100 text-green-700 hover:bg-green-100' : ''}>
                      {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">{tx.userName}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-muted-foreground">
                      {mounted ? new Date(tx.timestamp).toLocaleString() : '...'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs italic text-muted-foreground line-clamp-1">{tx.notes}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
