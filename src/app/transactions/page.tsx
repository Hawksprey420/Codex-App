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
  ArrowRight,
  Filter, 
  Download, 
  Search,
  PlusCircle,
  Loader2,
  AlertCircle,
  X,
  History,
  RotateCcw,
  Eye,
  Info,
  Calendar,
  User,
  Package,
  ClipboardList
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
} from "@/components/form";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCollection, useFirestore, useMemoFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { InventoryItem, Transaction } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { useSearchParams, useRouter } from 'next/navigation';
import { Separator } from '@/components/ui/separator';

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
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [activeTransaction, setActiveTransaction] = useState<Transaction | null>(null);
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

  const activeItemInfo = useMemo(() => {
    if (!activeTransaction || !items) return null;
    return items.find(i => i.id === activeTransaction.itemId);
  }, [activeTransaction, items]);

  const deepAuditItemName = useMemo(() => {
    if (!filterItemId || !items) return null;
    return items.find(i => i.id === filterItemId)?.name;
  }, [filterItemId, items]);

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
        description: `Cannot ${values.type.toLowerCase()} this item.`,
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
      description: `Logged ${values.type} for ${selectedItem.name}.`,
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
      notes: `Quick return for #${tx.id.slice(-6).toUpperCase()}`,
    };

    addDocumentNonBlocking(transactionsRef, newTransaction);

    const itemDocRef = doc(firestore, 'items', tx.itemId);
    updateDocumentNonBlocking(itemDocRef, {
      quantity: (selectedItem.quantity || 0) + returnQuantity
    });

    toast({
      title: "Item Returned",
      description: `Recorded return for ${selectedItem.name}.`,
    });
  };

  const handleOpenDetails = (tx: Transaction) => {
    setActiveTransaction(tx);
    setIsSheetOpen(true);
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
    if (!isDialogOpen && !isSheetOpen) {
      const timer = setTimeout(() => {
        document.body.style.pointerEvents = 'auto';
        document.body.classList.remove('no-scroll');
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isDialogOpen, isSheetOpen]);

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Logbook</h1>
          <p className="text-sm text-muted-foreground">Complete audit trail of all movements.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button variant="outline" className="flex-1 sm:flex-none gap-2">
            <Download className="h-4 w-4" /> <span className="hidden sm:inline">Export</span>
          </Button>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="flex-1 sm:flex-none gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <PlusCircle className="h-4 w-4" /> New Log
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] w-[95vw] max-h-[90vh] overflow-y-auto p-4 md:p-6">
              <DialogHeader>
                <DialogTitle>Record Transaction</DialogTitle>
                <DialogDescription>
                  Log stock changes or equipment usage.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-2">
                  <FormField
                    control={form.control}
                    name="itemId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Item</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select item" />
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
                          <FormLabel>Type</FormLabel>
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
                          <FormLabel>Quantity</FormLabel>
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
                            placeholder="Reason or borrower name..." 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-2">
                    <Button type="submit" className="w-full h-11">
                      Log Transaction
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-none shadow-sm overflow-hidden">
        <CardHeader className="bg-card border-b px-4 md:px-6 py-4">
          <div className="flex flex-col lg:flex-row gap-4 justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search logs..." 
                className="pl-9 h-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-10 gap-2 shrink-0", typeFilter !== 'all' && "bg-primary/5 border-primary/30")}>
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
                    <TableHead className="hidden sm:table-cell font-semibold w-[80px]">ID</TableHead>
                    <TableHead className="font-semibold">Type</TableHead>
                    <TableHead className="font-semibold">Item</TableHead>
                    <TableHead className="font-semibold text-center">Qty</TableHead>
                    <TableHead className="hidden md:table-cell font-semibold">User</TableHead>
                    <TableHead className="hidden lg:table-cell font-semibold">Time</TableHead>
                    <TableHead className="w-[100px] md:w-[140px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.map((tx) => (
                    <TableRow key={tx.id} className="hover:bg-accent/10">
                      <TableCell className="hidden sm:table-cell font-mono text-[10px] text-muted-foreground">
                        #{tx.id.slice(-6).toUpperCase()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <div className={`p-1 rounded-full ${
                            tx.transactionType === 'Borrow' ? 'bg-blue-100 text-blue-600' : 
                            tx.transactionType === 'Adjust' ? 'bg-gray-100 text-gray-600' : 
                            tx.transactionType === 'Dispose' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'
                          }`}>
                            {tx.quantityAffected < 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          </div>
                          <span className="text-[11px] md:text-xs font-medium">{tx.transactionType}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-xs md:text-sm truncate max-w-[80px] sm:max-w-[120px]">{tx.itemName}</span>
                          <span className="text-[9px] md:text-[10px] italic text-muted-foreground truncate max-w-[80px] sm:max-w-[120px]">{tx.notes}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={tx.quantityAffected > 0 ? 'default' : 'secondary'} className={`text-[10px] px-1 h-5 ${tx.quantityAffected > 0 ? 'bg-green-100 text-green-700 hover:bg-green-100' : ''}`}>
                          {tx.quantityAffected > 0 ? `+${tx.quantityAffected}` : tx.quantityAffected}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-xs truncate max-w-[100px] block">{tx.userName}</span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                          {mounted && tx.transactionDate ? new Date(tx.transactionDate).toLocaleDateString() : '...'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                            onClick={() => handleOpenDetails(tx)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          
                          {tx.transactionType === 'Borrow' && !returnedBorrowIds.has(tx.id) && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="hidden sm:flex h-8 gap-1 text-[11px] text-primary hover:text-primary hover:bg-primary/10 px-2"
                              onClick={() => handleQuickReturn(tx)}
                            >
                              <RotateCcw className="h-3 w-3" /> <span className="hidden md:inline">Return</span>
                            </Button>
                          )}
                          {tx.transactionType === 'Borrow' && returnedBorrowIds.has(tx.id) && (
                            <Badge variant="outline" className="hidden sm:flex bg-green-50 text-green-700 border-green-200 text-[9px] h-5 px-1.5">
                              Ret.
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredTransactions.length === 0 && (
                <div className="p-12 text-center">
                  <AlertCircle className="h-10 w-10 text-muted-foreground mx-auto mb-4 opacity-20" />
                  <p className="text-muted-foreground font-medium text-sm">No logs found.</p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Sheet open={isSheetOpen} onOpenChange={(open) => {
        setIsSheetOpen(open);
        if (!open) {
          setTimeout(() => {
            document.body.style.pointerEvents = 'auto';
          }, 300);
        }
      }}>
        <SheetContent className="w-full sm:max-w-[500px] overflow-y-auto p-4 md:p-6">
          {activeTransaction && (
            <>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-xl flex items-center gap-2">
                  <Info className="h-5 w-5 text-primary" />
                  Transaction Details
                </SheetTitle>
                <SheetDescription>
                  Full audit log for event #{activeTransaction.id.slice(-6).toUpperCase()}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-6">
                <div className="p-4 rounded-xl bg-accent/20 border border-accent/30 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <Badge className={cn(
                        "mb-2 text-[10px] h-5",
                        activeTransaction.transactionType === 'Borrow' && "bg-blue-100 text-blue-700",
                        activeTransaction.transactionType === 'Return' && "bg-green-100 text-green-700",
                        activeTransaction.transactionType === 'Dispose' && "bg-red-100 text-red-700",
                        activeTransaction.transactionType === 'Adjust' && "bg-slate-100 text-slate-700",
                        activeTransaction.transactionType === 'Issue-Use' && "bg-orange-100 text-orange-700",
                      )}>
                        {activeTransaction.transactionType}
                      </Badge>
                      <h3 className="text-lg font-bold">{activeTransaction.itemName}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">Change</p>
                      <p className={cn(
                        "text-base font-bold",
                        activeTransaction.quantityAffected > 0 ? "text-green-600" : "text-orange-600"
                      )}>
                        {activeTransaction.quantityAffected > 0 ? `+${activeTransaction.quantityAffected}` : activeTransaction.quantityAffected} units
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">Date:</span>
                      <span className="text-muted-foreground">{new Date(activeTransaction.transactionDate).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">By:</span>
                      <span className="text-muted-foreground">{activeTransaction.userName}</span>
                    </div>
                    <div className="flex flex-col gap-1 text-xs">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-medium">Notes:</span>
                      </div>
                      <p className="text-muted-foreground bg-white/50 p-2 rounded-lg border border-accent italic mt-1 leading-relaxed">
                        {activeTransaction.notes || "No notes."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row gap-2">
                  <Button asChild className="flex-1 h-10 gap-2" variant="outline">
                    <a href={`/inventory?searchTerm=${activeTransaction.itemName}`}>
                      Go to Asset <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button className="flex-1 h-10 bg-primary" onClick={() => setIsSheetOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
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
