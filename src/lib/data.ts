
import { InventoryItem, Transaction, BorrowRecord, User } from './types';
import { PlaceHolderImages } from './placeholder-images';

export const MOCK_USERS: User[] = [
  { id: 'u1', firstName: 'Admin', lastName: 'User', role: 'Admin', email: 'admin@codex.app' },
  { id: 'u2', firstName: 'Sarah', lastName: 'Officer', role: 'Inventory Officer', email: 'sarah@codex.app' },
  { id: 'u3', firstName: 'Mark', lastName: 'Auditor', role: 'Viewer', email: 'mark@codex.app' },
];

export const MOCK_ITEMS: InventoryItem[] = [
  {
    id: 'itm-1',
    name: 'Epson Pro Projector',
    quantity: 5,
    category: 'Electronics',
    location: 'Storage Room A',
    acquisitionDate: '2023-05-15T00:00:00Z',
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
    location: 'Main Office',
    acquisitionDate: '2022-10-10T00:00:00Z',
    statusCondition: 'Fair',
    cost: 150,
    last30DayUsage: 2
  }
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    itemId: 'itm-1',
    itemName: 'Epson Pro Projector',
    transactionType: 'Borrow',
    quantityAffected: -1,
    performedByUserId: 'u2',
    userName: 'Sarah Officer',
    transactionDate: '2024-03-20T10:30:00Z',
    notes: 'Borrowed for event.'
  },
  {
    id: 't2',
    itemId: 'itm-2',
    itemName: 'Ergonomic Office Chair',
    transactionType: 'Adjust',
    quantityAffected: -2,
    performedByUserId: 'u1',
    userName: 'Admin User',
    transactionDate: '2024-03-19T14:20:00Z',
    notes: 'Damaged chairs removed.'
  }
];
