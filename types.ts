export interface Product {
    id: string;
    name: string;
    price: number;
    category: string;
    imageUrl: string;
    stock: number;
    description?: string;
    discount?: number; // Percentage, e.g., 10 for 10% off
}

export interface OrderItem {
    product: Product;
    quantity: number;
}

export interface Order {
    id: string;
    items: OrderItem[];
    subtotal: number;      // Raw sum of items
    discountAmount: number;// Amount saved by missions/offers
    platformFee: number;   // 3% fee
    total: number;         // Final amount paid
    status: 'pending' | 'approved' | 'rejected' | 'shipped' | 'delivered';
    date: Date;
    storeName: string;
    storeAddress?: string;
}

export interface User {
    name: string;
    idNumber: string;
    email: string;
    role: 'store' | 'distributor';
    address?: string;
}

export enum AppView {
    LOGIN = 'LOGIN',
    STORE = 'STORE',
    DISTRIBUTOR = 'DISTRIBUTOR'
}