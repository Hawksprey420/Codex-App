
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Filter, 
  Download, 
  Search,
  PlusCircle,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCollection, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { InventoryItem, Transaction, TransactionType } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

const transactionSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  type: z.enum(['Borrow', 'Return', 'Issue-Use', 'Adjust', 'Dispose']),
  quantity: z.coerce.number().int().refine(n => n !== 0, { message: "Quantity cannot be zero." }),
  notes: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

export default function TransactionsPage() {
  const [mounted, setMounted] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const firestore = useFirestore();
  const { user } = useUser();

  const transactionsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'transactions');
  }, [firestore, user]);

  const itemsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'items');
  }, [firestore, user]);

  const { data: transactions, isLoading: txLoading } = useCollection<Transaction>(transactionsRef);
  const { data: items, isLoading: itemsLoading } = useCollection<InventoryItem>(itemsRef);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      itemId: "",
      type: "Borrow",
      quantity: -1,
      notes: "",
    },
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredTransactions = transactions?.filter(tx => 
    tx.itemName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.id?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  function onSubmit(values: TransactionFormValues) {
    if (!transactionsRef || !user) return;

    const selectedItem = items?.find(i => i.id === values.itemId);
    if (!selectedItem) return;

    const newTransaction = {
      itemId: values.itemId,
      itemName: selectedItem.name,
      type: values.type,
      quantity: values.quantity,
      userId: user.uid,
      userName: user.displayName || user.email || "Unknown User",
      timestamp: new Date().toISOString(),
      notes: values.notes || "",
    };

    // 1. Log the transaction
    addDocumentNonBlocking(transactionsRef, newTransaction);

    // 2. Update item quantity
    const itemDocRef = doc(firestore, 'items', values.itemId);
    const newQuantity = (selectedItem.quantity || 0) + values.quantity;
    
    updateDocumentNonBlocking(itemDocRef, {
      quantity: Math.max(0, newQuantity)
    });

    setIsDialogOpen(false);
    form.reset();
    
    toast({
      title: "Transaction recorded",
      description: `Successfully logged ${values.type} for ${selectedItem.name}.`,
    });
  }

  // Helper to adjust default quantity based on type
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === 'type') {
        const type = value.type;
        if (type === 'Borrow' || type === 'Dispose' || type === 'Issue-Use') {
          form.setValue('quantity', -1);
        } else if (type === 'Return') {
          form.setValue('quantity', 1);
        }
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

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
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <PlusCircle className="h-4 w-4" /> New Transaction
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Record New Transaction</DialogTitle>
                <DialogDescription>
                  Log equipment usage or inventory adjustments. Quantity is relative (e.g., -1 for borrowing).
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                  <FormField
                    control={form.control}
                    name="itemId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Item</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select an inventory item" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {items?.map(item => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.name} ({item.quantity} in stock)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Transaction Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Borrow">Borrow</SelectItem>
                              <SelectItem value="Return">Return</SelectItem>
                              <SelectItem value="Issue-Use">Issue/Use</SelectItem>
                              <SelectItem value="Adjust">Adjust</SelectItem>
                              <SelectItem value="Dispose">Dispose</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity Affected</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Notes</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Add details (e.g., borrower name, event name, or reason for adjustment)" 
                            className="resize-none"
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-4">
                    <Button type="submit" className="w-full">Log Transaction</Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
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
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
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
          {txLoading ? (
            <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-4" />
              <p>Loading transactions...</p>
            </div>
          ) : (
            <>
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
                  {filteredTransactions.map((tx) => (
                    <TableRow key={tx.id} className="hover:bg-accent/10">
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        #{tx.id.slice(-6).toUpperCase()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`p-1.5 rounded-full ${
                            tx.type === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                            tx.type === 'Adjust' ? 'bg-gray-100 text-gray-600' : 
                            tx.type === 'Dispose' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
                          }`}>
                            {tx.quantity < 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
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
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {mounted && tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '...'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs italic text-muted-foreground line-clamp-1 max-w-[200px]">{tx.notes}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredTransactions.length === 0 && (
                <div className="p-12 text-center">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                  <p className="text-muted-foreground font-medium">No transactions found.</p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
