
"use client";

import React, { useState, useMemo, useEffect } from 'react';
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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  FileDown, 
  Eye,
  Trash2,
  Edit2,
  Package,
  Loader2,
  Calendar,
  Building,
  DollarSign,
  History,
  Info
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem
} from '@/components/ui/dropdown-menu';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Image from 'next/image';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { InventoryItem, ItemCondition, Transaction } from '@/lib/types';
import { toast } from '@/hooks/use-toast';
import { useCollection, useFirestore, useMemoFirebase, addDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking, useUser } from '@/firebase';
import { collection, doc, query, where } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

const itemSchema = z.object({
  name: z.string().min(2, { message: "Item name must be at least 2 characters." }),
  category: z.string().min(1, { message: "Please select a category." }),
  quantity: z.coerce.number().min(0, { message: "Quantity cannot be negative." }),
  location: z.string().min(2, { message: "Location is required." }),
  statusCondition: z.enum(["New", "Good", "Fair", "Poor", "Damaged"]),
  supplier: z.string().optional(),
  cost: z.coerce.number().optional(),
  warrantyEndDate: z.string().optional(),
});

type ItemFormValues = z.infer<typeof itemSchema>;

export default function InventoryPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [conditionFilter, setConditionFilter] = useState('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);
  const [itemToView, setItemToView] = useState<InventoryItem | null>(null);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  const itemsRef = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'items');
  }, [firestore, user]);

  const { data: items, isLoading } = useCollection<InventoryItem>(itemsRef);

  // Fetch transactions for selected item
  const selectedItemTxQuery = useMemoFirebase(() => {
    if (!user || !itemToView) return null;
    return query(collection(firestore, 'transactions'), where('itemId', '==', itemToView.id));
  }, [firestore, user, itemToView]);

  const { data: itemTransactions, isLoading: txLoading } = useCollection<Transaction>(selectedItemTxQuery);

  const categories = useMemo(() => {
    if (!items) return [];
    const cats = new Set(items.map(item => item.category));
    return Array.from(cats).sort();
  }, [items]);

  const form = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: "",
      category: "",
      quantity: 1,
      location: "",
      statusCondition: "New",
      supplier: "",
      cost: 0,
      warrantyEndDate: "",
    },
  });

  // Reset form when editing
  useEffect(() => {
    if (itemToEdit) {
      form.reset({
        name: itemToEdit.name,
        category: itemToEdit.category,
        quantity: itemToEdit.quantity,
        location: itemToEdit.location,
        statusCondition: itemToEdit.statusCondition,
        supplier: itemToEdit.supplier || "",
        cost: itemToEdit.cost || 0,
        warrantyEndDate: itemToEdit.warrantyEndDate || "",
      });
    } else {
      form.reset({
        name: "",
        category: "",
        quantity: 1,
        location: "",
        statusCondition: "New",
        supplier: "",
        cost: 0,
        warrantyEndDate: "",
      });
    }
  }, [itemToEdit, form]);

  const filteredItems = items?.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    const matchesCondition = conditionFilter === 'all' || item.statusCondition === conditionFilter;

    return matchesSearch && matchesCategory && matchesCondition;
  }) || [];

  function onSubmit(values: ItemFormValues) {
    if (!itemsRef) return;

    if (itemToEdit) {
      const docRef = doc(firestore, 'items', itemToEdit.id);
      updateDocumentNonBlocking(docRef, {
        ...values,
      });
      toast({
        title: "Item updated",
        description: `${values.name} has been updated.`,
      });
      setItemToEdit(null);
    } else {
      const newItem = {
        ...values,
        dateOfPurchase: new Date().toISOString(),
        last30DayUsage: 0,
      };
      addDocumentNonBlocking(itemsRef, newItem);
      toast({
        title: "Item added",
        description: `${values.name} has been added to the inventory.`,
      });
    }
    
    setIsAddDialogOpen(false);
    form.reset();
  }

  const handleDelete = (id: string) => {
    const docRef = doc(firestore, 'items', id);
    deleteDocumentNonBlocking(docRef);
    toast({
      title: "Item deleted",
      description: "The item has been removed from inventory.",
    });
  };

  const activeFiltersCount = (categoryFilter !== 'all' ? 1 : 0) + (conditionFilter !== 'all' ? 1 : 0);

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Inventory</h1>
          <p className="text-muted-foreground">Manage and track student government physical assets.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <FileDown className="h-4 w-4" /> Export
          </Button>
          
          <Dialog open={isAddDialogOpen || !!itemToEdit} onOpenChange={(open) => {
            if (!open) {
              setIsAddDialogOpen(false);
              setItemToEdit(null);
            } else {
              setIsAddDialogOpen(true);
            }
          }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" /> Add Item
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{itemToEdit ? 'Edit Item' : 'Add New Inventory Item'}</DialogTitle>
                <DialogDescription>
                  {itemToEdit ? 'Update the details for this asset.' : 'Enter the details of the new asset below.'}
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Item Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Projector, Laptop..." {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Electronics" {...field} />
                          </FormControl>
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
                    name="location"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Storage Location</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Room 402, Storage A" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="statusCondition"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="New">New</SelectItem>
                            <SelectItem value="Good">Good</SelectItem>
                            <SelectItem value="Fair">Fair</SelectItem>
                            <SelectItem value="Poor">Poor</SelectItem>
                            <SelectItem value="Damaged">Damaged</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="supplier"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Supplier (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="cost"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cost (Optional)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter className="pt-4">
                    <Button type="submit" className="w-full">
                      {itemToEdit ? 'Save Changes' : 'Save Item'}
                    </Button>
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
                placeholder="Search items, categories, or locations..." 
                className="pl-9 h-10 border-muted-foreground/20"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-10 gap-2 border-muted-foreground/20", activeFiltersCount > 0 && "bg-primary/5 border-primary/30")}>
                    <Filter className="h-4 w-4" /> 
                    Filters
                    {activeFiltersCount > 0 && (
                      <Badge variant="secondary" className="ml-1 h-5 w-5 p-0 flex items-center justify-center rounded-full bg-primary text-primary-foreground">
                        {activeFiltersCount}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Filter by Category</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={categoryFilter} onValueChange={setCategoryFilter}>
                    <DropdownMenuRadioItem value="all">All Categories</DropdownMenuRadioItem>
                    {categories.map(cat => (
                      <DropdownMenuRadioItem key={cat} value={cat}>{cat}</DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Filter by Condition</DropdownMenuLabel>
                  <DropdownMenuRadioGroup value={conditionFilter} onValueChange={setConditionFilter}>
                    <DropdownMenuRadioItem value="all">All Conditions</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="New">New</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Good">Good</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Fair">Fair</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Poor">Poor</DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="Damaged">Damaged</DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem 
                    className="text-center justify-center font-medium text-primary"
                    onClick={() => {
                      setCategoryFilter('all');
                      setConditionFilter('all');
                    }}
                  >
                    Reset Filters
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-4" />
              <p>Loading inventory...</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-accent/30">
                  <TableRow>
                    <TableHead className="w-[80px]"></TableHead>
                    <TableHead className="font-semibold">Item Name</TableHead>
                    <TableHead className="font-semibold">Category</TableHead>
                    <TableHead className="font-semibold text-center">Stock</TableHead>
                    <TableHead className="font-semibold">Location</TableHead>
                    <TableHead className="font-semibold">Condition</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map((item) => (
                    <TableRow key={item.id} className="hover:bg-accent/10 transition-colors group">
                      <TableCell>
                        <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center overflow-hidden border">
                          {item.photoUrl ? (
                            <Image 
                              src={item.photoUrl} 
                              alt={item.name} 
                              width={48} 
                              height={48} 
                              className="object-cover"
                              data-ai-hint="inventory item"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{item.name}</span>
                          <span className="text-xs text-muted-foreground">ID: {item.id.slice(-6).toUpperCase()}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-normal border-muted-foreground/30">
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`font-bold ${item.quantity < 10 ? 'text-orange-600' : ''}`}>
                          {item.quantity}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{item.location}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`
                          ${item.statusCondition === 'New' ? 'bg-green-50 text-green-700' : ''}
                          ${item.statusCondition === 'Good' ? 'bg-blue-50 text-blue-700' : ''}
                          ${item.statusCondition === 'Fair' ? 'bg-orange-50 text-orange-700' : ''}
                          ${item.statusCondition === 'Poor' || item.statusCondition === 'Damaged' ? 'bg-red-50 text-red-700' : ''}
                        `}>
                          {item.statusCondition}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="gap-2" onClick={() => setItemToView(item)}>
                              <Eye className="h-4 w-4" /> View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2" onClick={() => setItemToEdit(item)}>
                              <Edit2 className="h-4 w-4" /> Edit Item
                            </DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDelete(item.id)}>
                              <Trash2 className="h-4 w-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filteredItems.length === 0 && (
                <div className="p-12 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
                  <p className="text-muted-foreground font-medium">No items found matching your filters.</p>
                  <Button variant="link" onClick={() => {
                    setSearchTerm('');
                    setCategoryFilter('all');
                    setConditionFilter('all');
                  }}>Clear all filters</Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Item Details Sheet */}
      <Sheet open={!!itemToView} onOpenChange={(open) => !open && setItemToView(null)}>
        <SheetContent className="sm:max-w-[600px] overflow-y-auto">
          {itemToView && (
            <>
              <SheetHeader className="mb-6">
                <SheetTitle className="text-2xl flex items-center gap-2">
                  <Info className="h-6 w-6 text-primary" />
                  Item Information
                </SheetTitle>
                <SheetDescription>
                  Full profile and activity log for {itemToView.name}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-8">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="w-full md:w-1/3 aspect-square rounded-xl bg-accent/30 flex items-center justify-center overflow-hidden border">
                    {itemToView.photoUrl ? (
                      <Image 
                        src={itemToView.photoUrl} 
                        alt={itemToView.name} 
                        width={200} 
                        height={200} 
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <Package className="h-12 w-12 text-muted-foreground/40" />
                    )}
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <h3 className="text-xl font-bold">{itemToView.name}</h3>
                      <Badge variant="outline" className="mt-1">{itemToView.category}</Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Stock Status</p>
                        <p className={`text-lg font-bold ${itemToView.quantity < 10 ? 'text-orange-600' : 'text-green-600'}`}>
                          {itemToView.quantity} units
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Condition</p>
                        <Badge variant="secondary">{itemToView.statusCondition}</Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Building className="h-4 w-4" />
                      <span>{itemToView.location}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-primary" />
                      Procurement Info
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Initial Cost</span>
                        <span className="font-medium">{itemToView.cost ? `$${itemToView.cost.toLocaleString()}` : 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Supplier</span>
                        <span className="font-medium">{itemToView.supplier || 'Not specified'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Purchase Date</span>
                        <span className="font-medium">
                          {mounted && itemToView.dateOfPurchase ? new Date(itemToView.dateOfPurchase).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-semibold flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      Maintenance
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Warranty Until</span>
                        <span className="font-medium text-orange-600">
                          {mounted && itemToView.warrantyEndDate ? new Date(itemToView.warrantyEndDate).toLocaleDateString() : 'Expired/None'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Usage (30d)</span>
                        <span className="font-medium">{itemToView.last30DayUsage} times used</span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-semibold flex items-center gap-2">
                    <History className="h-4 w-4 text-primary" />
                    Transaction History
                  </h4>
                  
                  {txLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : itemTransactions && itemTransactions.length > 0 ? (
                    <div className="space-y-3">
                      {itemTransactions.slice(0, 5).map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg bg-accent/20 border border-accent/30">
                          <div className="flex items-center gap-3">
                            <Badge variant="outline" className="h-6 text-[10px]">
                              {tx.transactionType || tx.type}
                            </Badge>
                            <div>
                              <p className="text-sm font-medium leading-none">{tx.userName}</p>
                              <p className="text-[10px] text-muted-foreground mt-1">
                                {mounted && (tx.transactionDate || tx.timestamp) ? new Date(tx.transactionDate || tx.timestamp!).toLocaleString() : '...'}
                              </p>
                            </div>
                          </div>
                          <Badge className={tx.quantityAffected! > 0 ? 'bg-green-50 text-green-700' : 'bg-orange-50 text-orange-700'}>
                            {tx.quantityAffected! > 0 ? `+${tx.quantityAffected}` : tx.quantityAffected}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-center text-muted-foreground py-8">No transaction logs for this item yet.</p>
                  )}
                </div>

                <div className="pt-6 flex gap-3">
                  <Button className="flex-1 gap-2" variant="outline" onClick={() => {
                    setItemToEdit(itemToView);
                    setItemToView(null);
                  }}>
                    <Edit2 className="h-4 w-4" /> Edit Profile
                  </Button>
                  <Button className="flex-1 gap-2 bg-primary" onClick={() => setItemToView(null)}>
                    Done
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
