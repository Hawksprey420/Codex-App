
"use client";

import React, { useState, useEffect, useMemo, Suspense } from 'react';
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
  AlertCircle,
  X,
  History,
  RotateCcw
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
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem,
  DropdownMenuLabel, 
  DropdownMenuRadioGroup, 
  DropdownMenuRadioItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCollection, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { InventoryItem, Transaction } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { useSearchParams, useRouter } from 'next/navigation';

const transactionSchema = z.object({
  itemId: z.string().min(1, { message: "Please select an item." }),
  type: z.enum(['Borrow', 'Return', 'Issue-Use', 'Adjust', 'Dispose']),
  quantity: z.coerce.number().int().refine(n => n !== 0, { message: "Quantity cannot be zero." }),
  notes: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

function TransactionsContent() {
  const [mounted, setMounted] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  
  const searchParams = useSearchParams();
  const router = useRouter();
  const filterItemId = searchParams.get('itemId');

  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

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

  const deepAuditItemName = useMemo(() => {
    if (!filterItemId || !items) return null;
    return items.find(i => i.id === filterItemId)?.name;
  }, [filterItemId, items]);

  // Track which borrow IDs have already been returned
  const returnedBorrowIds = useMemo(() => {
    if (!transactions) return new Set<string>();
    return new Set(
      transactions
        .filter(tx => tx.transactionType === 'Return' && tx.relatedTransactionId)
        .map(tx => tx.relatedTransactionId as string)
    );
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    if (!transactions) return [];
    
    return transactions.filter(tx => {
      const matchesSearch = 
        tx.itemName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.id?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = typeFilter === 'all' || tx.transactionType === typeFilter;
      const matchesDeepAudit = !filterItemId || tx.itemId === filterItemId;

      return matchesSearch && matchesType && matchesDeepAudit;
    }).sort((a, b) => {
      const dateA = new Date(a.transactionDate).getTime();
      const dateB = new Date(b.transactionDate).getTime();
      return dateB - dateA;
    });
  }, [transactions, searchTerm, typeFilter, filterItemId]);

  function onSubmit(values: TransactionFormValues) {
    if (!transactionsRef || !user) return;

    const selectedItem = items?.find(i => i.id === values.itemId);
    if (!selectedItem) return;

    const isStockReducing = ['Borrow', 'Issue-Use', 'Dispose'].includes(values.type);
    if (isStockReducing && (selectedItem.quantity + values.quantity) < 0) {
      toast({
        variant: "destructive",
        title: "Insufficient Stock",
        description: `Cannot ${values.type.toLowerCase()} this item. Current stock is ${selectedItem.quantity}, but you're trying to remove ${Math.abs(values.quantity)} units.`,
      });
      return;
    }

    const newTransaction = {
      itemId: values.itemId,
      itemName: selectedItem.name,
      transactionType: values.type, 
      quantityAffected: values.quantity, 
      performedByUserId: user.uid, 
      userName: user.displayName || user.email || "Unknown User",
      transactionDate: new Date().toISOString(),
      notes: values.notes || "",
    };

    addDocumentNonBlocking(transactionsRef, newTransaction);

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

  const handleQuickReturn = (tx: Transaction) => {
    if (!transactionsRef || !user || !items) return;
    
    const selectedItem = items.find(i => i.id === tx.itemId);
    if (!selectedItem) return;

    const returnQuantity = Math.abs(tx.quantityAffected);

    const newTransaction = {
      itemId: tx.itemId,
      itemName: selectedItem.name,
      transactionType: 'Return',
      quantityAffected: returnQuantity, 
      performedByUserId: user.uid,
      userName: user.displayName || user.email || "Unknown User",
      transactionDate: new Date().toISOString(),
      relatedTransactionId: tx.id,
      notes: `Quick return for borrow event #${tx.id.slice(-6).toUpperCase()}`,
    };

    addDocumentNonBlocking(transactionsRef, newTransaction);

    const itemDocRef = doc(firestore, 'items', tx.itemId);
    updateDocumentNonBlocking(itemDocRef, {
      quantity: (selectedItem.quantity || 0) + returnQuantity
    });

    toast({
      title: "Item Returned",
      description: `Successfully recorded return for ${selectedItem.name}.`,
    });
  };

  const clearDeepAudit = () => {
    const params = new URLSearchParams(searchParams);
    params.delete('itemId');
    router.replace(`/transactions?${params.toString()}`);
  };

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

  useEffect(() => {
    if (!isDialogOpen) {
      const timer = setTimeout(() => {
        document.body.style.pointerEvents = 'auto';
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isDialogOpen]);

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
                            {items?.map(item => {
                              const selectedType = form.watch('type');
                              const isStockReducing = ['Borrow', 'Issue-Use', 'Dispose'].includes(selectedType);
                              const isDisabled = isStockReducing && item.quantity === 0;
                              
                              return (
                                <SelectItem key={item.id} value={item.id} disabled={isDisabled}>
                                  {item.name} ({item.quantity} in stock)
                                  {isDisabled && " - Out of Stock"}
                                </SelectItem>
                              );
                            })}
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
                          <Input 
                            placeholder="Add details (e.g., borrower name, event name, or reason for adjustment)" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-4">
                    <Button 
                      type="submit" 
                      className="w-full"
                    >
                      Log Transaction
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filterItemId && (
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center">
                <History className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="font-bold text-sm">Deep Audit Mode</h4>
                <p className="text-xs text-muted-foreground italic">
                  Showing full transaction history for: <span className="text-primary font-bold not-italic">{deepAuditItemName || 'Loading item...'}</span>
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={clearDeepAudit} className="gap-2 text-muted-foreground hover:text-primary">
              <X className="h-4 w-4" /> Exit Audit
            </Button>
          </CardContent>
        </Card>
      )}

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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-10 gap-2", typeFilter !== 'all' && "bg-primary/5 border-primary/30")}>
                    <Filter className="h-4 w-4" /> 
                    {typeFilter === 'all' ? 'All Types' : typeFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={typeFilter} onValueChange={setTypeFilter}>
                    <DropdownMenuRadioItem value="all">All Types</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Borrow">Borrow</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Return">Return</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Issue-Use">Issue/Use</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Adjust">Adjust</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Dispose">Dispose</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-center justify-center font-medium text-primary"
                    onClick={() => setTypeFilter('all')}
                  >
                    Clear Filter
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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
                    <TableHead className="w-[120px]"></TableHead>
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
                            tx.transactionType === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                            tx.transactionType === 'Adjust' ? 'bg-gray-100 text-gray-600' : 
                            tx.transactionType === 'Dispose' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'
                          }`}>
                            {tx.quantityAffected < 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          </div>
                          <span className="text-sm font-medium">{tx.transactionType}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{tx.itemName}</span>
                          <span className="text-[10px] italic text-muted-foreground truncate max-w-[150px]">{tx.notes}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={tx.quantityAffected > 0 ? 'default' : 'secondary'} className={tx.quantityAffected > 0 ? 'bg-green-100 text-green-700 hover:bg-green-100' : ''}>
                          {tx.quantityAffected > 0 ? `+${tx.quantityAffected}` : tx.quantityAffected}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{tx.userName}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {mounted && tx.transactionDate ? new Date(tx.transactionDate).toLocaleString() : '...'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {tx.transactionType === 'Borrow' && !returnedBorrowIds.has(tx.id) && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                            onClick={() => handleQuickReturn(tx)}
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Return
                          </Button>
                        )}
                        {tx.transactionType === 'Borrow' && returnedBorrowIds.has(tx.id) && (
                          <div className="flex items-center justify-end text-green-600">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              Returned
                            </Badge>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredTransactions.length === 0 && (
                <div className="p-12 text-center">
                  <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                  <p className="text-muted-foreground font-medium">No transactions found matching your criteria.</p>
                  <Button variant="link" onClick={() => {
                    setSearchTerm('');
                    setTypeFilter('all');
                    if (filterItemId) clearDeepAudit();
                  }}>Reset search and filters</Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

export default function TransactionsPage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}>
      <TransactionsContent />
    </Suspense>
  );
}
