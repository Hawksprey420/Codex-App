"use client";

import React, { useState } from 'react';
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
  Package
} from 'lucide-react';
import { MOCK_ITEMS } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import Image from 'next/image';

export default function InventoryPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  const filteredItems = MOCK_ITEMS.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" /> Add Item
          </Button>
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
              <Button variant="outline" size="sm" className="h-10 gap-2 border-muted-foreground/20">
                <Filter className="h-4 w-4" /> Filters
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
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
                          data-ai-hint="inventory item photo"
                        />
                      ) : (
                        <Package className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-xs text-muted-foreground">ID: {item.id}</span>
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
                      ${item.statusCondition === 'Poor' ? 'bg-red-50 text-red-700' : ''}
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
                        <DropdownMenuItem className="gap-2">
                          <Eye className="h-4 w-4" /> View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2">
                          <Edit2 className="h-4 w-4" /> Edit Item
                        </DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-destructive">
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
              <p className="text-muted-foreground font-medium">No items found matching your search.</p>
              <Button variant="link" onClick={() => setSearchTerm('')}>Clear search filters</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
