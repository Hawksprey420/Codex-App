
export type Role = 'Admin' | 'Inventory Officer' | 'Viewer';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  role: Role;
  email: string;
}

export type ItemCondition = 'New' | 'Good' | 'Fair' | 'Poor' | 'Damaged';

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  category: string;
  location: string;
  acquisitionDate: string;
  statusCondition: ItemCondition;
  supplier?: string;
  cost?: number;
  warrantyEndDate?: string;
  photoUrl?: string;
  last30DayUsage: number;
}

export type TransactionType = 'Borrow' | 'Return' | 'Issue-Use' | 'Adjust' | 'Dispose';

export interface Transaction {
  id: string;
  itemId: string;
  itemName: string;
  transactionType: TransactionType;
  quantityAffected: number;
  performedByUserId: string;
  userName: string;
  transactionDate: string;
  notes?: string;
  relatedTransactionId?: string;
}

export interface BorrowRecord {
  id: string;
  itemId: string;
  itemName: string;
  borrowerName: string;
  quantity: number;
  borrowDate: string;
  returnDate?: string;
  status: 'Borrowed' | 'Returned';
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'low_stock' | 'system' | 'alert';
  isRead: boolean;
  createdAt: string;
  userId: string;
}
