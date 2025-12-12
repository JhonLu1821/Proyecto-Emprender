import { Product } from './types';

// Helper to generate reliable images with text
const getImg = (text: string, color: string = '1e293b') => 
    `https://placehold.co/400x400/f1f5f9/${color}?text=${encodeURIComponent(text)}&font=roboto`;

export const INITIAL_PRODUCTS: Product[] = [
    {
        id: '1',
        name: 'Coca Cola Original 1.5L',
        price: 4500,
        category: 'Bebidas',
        imageUrl: getImg('Coca Cola\n1.5L', 'dc2626'),
        stock: 50,
        discount: 0
    },
    {
        id: '2',
        name: 'Gaseosa Postobón Manzana',
        price: 3800,
        category: 'Bebidas',
        imageUrl: getImg('Postobon\nManzana', 'db2777'),
        stock: 50,
        discount: 15 // 15% OFF
    },
    {
        id: '3',
        name: 'Arroz Diana Blanco 500g',
        price: 2100,
        category: 'Granos',
        imageUrl: getImg('Arroz Diana\n500g', '0f172a'),
        stock: 100,
        discount: 0
    },
    {
        id: '4',
        name: 'Aceite Gourmet 1L',
        price: 12000,
        category: 'Despensa',
        imageUrl: getImg('Aceite\nGourmet', 'ca8a04'),
        stock: 20,
        discount: 5 // 5% OFF
    },
    {
        id: '5',
        name: 'Leche Colanta Entera',
        price: 3200,
        category: 'Lácteos',
        imageUrl: getImg('Leche\nColanta', '2563eb'),
        stock: 80,
        discount: 10
    },
    {
        id: '6',
        name: 'Papas Margarita Pollo',
        price: 1800,
        category: 'Snacks',
        imageUrl: getImg('Papas\nMargarita', 'f59e0b'),
        stock: 45,
        discount: 0
    }
];