import { InventoryItem, Transaction, BorrowRecord, User } from './types';
import { PlaceHolderImages } from './placeholder-images';

export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Admin User', role: 'Admin', email: 'admin@inventigov.edu' },
  { id: 'u2', name: 'Officer Sarah', role: 'Inventory Officer', email: 'sarah@inventigov.edu' },
  { id: 'u3', name: 'Auditor Mark', role: 'Viewer', email: 'mark@inventigov.edu' },
];

export const MOCK_ITEMS: InventoryItem[] = [
  {
    id: 'itm-1',
    name: 'Epson Pro Projector',
    quantity: 5,
    category: 'Electronics',
    location: 'Storage Room A',
    dateOfPurchase: '2023-05-15T00:00:00Z',
    statusCondition: 'Good',
    supplier: 'Tech Solutions Inc.',
    cost: 1200,
    warrantyEndDate: '2025-05-15T00:00:00Z',
    photoUrl: PlaceHolderImages.find(img => img.id === 'projector')?.imageUrl,
    last30DayUsage: 12
  },
  {
    id: 'itm-2',
    name: 'Ergonomic Office Chair',
    quantity: 25,
    category: 'Furniture',
    location: 'Council Office',
    dateOfPurchase: '2022-10-10T00:00:00Z',
    statusCondition: 'Fair',
    cost: 150,
    last30DayUsage: 2
  },
  {
    id: 'itm-3',
    name: 'JBL PartyBox Speaker',
    quantity: 2,
    category: 'Audio',
    location: 'Student Lounge',
    dateOfPurchase: '2024-01-20T00:00:00Z',
    statusCondition: 'New',
    supplier: 'Audio World',
    cost: 450,
    warrantyEndDate: '2026-01-20T00:00:00Z',
    photoUrl: PlaceHolderImages.find(img => img.id === 'speaker')?.imageUrl,
    last30DayUsage: 25
  },
  {
    id: 'itm-4',
    name: 'MacBook Air M2',
    quantity: 8,
    category: 'Electronics',
    location: 'Main Office',
    dateOfPurchase: '2023-08-05T00:00:00Z',
    statusCondition: 'Good',
    cost: 999,
    photoUrl: PlaceHolderImages.find(img => img.id === 'laptop')?.imageUrl,
    last30DayUsage: 45
  }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    itemId: 'itm-1',
    itemName: 'Epson Pro Projector',
    type: 'Borrow',
    quantity: 1,
    userId: 'u2',
    userName: 'Officer Sarah',
    timestamp: '2024-03-20T10:30:00Z',
    notes: 'Borrowed for Debate Club event.'
  },
  {
    id: 't2',
    itemId: 'itm-2',
    itemName: 'Ergonomic Office Chair',
    type: 'Adjust',
    quantity: -2,
    userId: 'u1',
    userName: 'Admin User',
    timestamp: '2024-03-19T14:20:00Z',
    notes: 'Damaged chairs removed from inventory.'
  }
];

export const MOCK_BORROW_RECORDS: BorrowRecord[] = [
  {
    id: 'br-1',
    itemId: 'itm-1',
    itemName: 'Epson Pro Projector',
    borrowerName: 'John Doe (Debate Club)',
    quantity: 1,
    borrowDate: '2024-03-20T10:30:00Z',
    status: 'Borrowed'
  },
  {
    id: 'br-2',
    itemId: 'itm-4',
    itemName: 'MacBook Air M2',
    borrowerName: 'Sarah Smith (SG President)',
    quantity: 1,
    borrowDate: '2024-03-15T09:00:00Z',
    status: 'Borrowed'
  }
];