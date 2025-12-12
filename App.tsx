import React, { useState } from 'react';
import { User, Product, Order, AppView } from './types';
import { INITIAL_PRODUCTS } from './constants';
import Auth from './components/Auth';
import StoreView from './components/StoreView';
import DistributorView from './components/DistributorView';

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);
    const [view, setView] = useState<AppView>(AppView.LOGIN);
    
    // Global State for data persistence in session
    const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
    const [orders, setOrders] = useState<Order[]>([]);

    const handleLogin = (u: User) => {
        setUser(u);
        setView(u.role === 'store' ? AppView.STORE : AppView.DISTRIBUTOR);
    };

    const handleLogout = () => {
        setUser(null);
        setView(AppView.LOGIN);
    };

    const handleOrderPlace = (order: Order) => {
        setOrders(prev => [order, ...prev]);
    };

    const handleAddProduct = (product: Product) => {
        setProducts(prev => [...prev, product]);
    };

    const handleUpdateProduct = (updatedProduct: Product) => {
        setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    };

    const handleUpdateOrder = (orderId: string, status: any) => {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    };

    return (
        <>
            {view === AppView.LOGIN && <Auth onLogin={handleLogin} />}
            
            {view === AppView.STORE && user && (
                <StoreView 
                    user={user}
                    products={products}
                    onOrderPlace={handleOrderPlace}
                    onLogout={handleLogout}
                />
            )}

            {view === AppView.DISTRIBUTOR && user && (
                <DistributorView 
                    products={products}
                    orders={orders}
                    onAddProduct={handleAddProduct}
                    onUpdateOrder={handleUpdateOrder}
                    onUpdateProduct={handleUpdateProduct}
                    onLogout={handleLogout}
                />
            )}
            
            {/* Overlay button to switch views for demo purposes if needed, usually hidden in prod */}
            {user && (
                <div className="fixed top-16 right-2 z-50 flex flex-col gap-2">
                     <button 
                        onClick={() => setView(view === AppView.STORE ? AppView.DISTRIBUTOR : AppView.STORE)}
                        className="bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-20 hover:opacity-100"
                    >
                        Switch View (Demo)
                    </button>
                </div>
            )}
        </>
    );
};

export default App;