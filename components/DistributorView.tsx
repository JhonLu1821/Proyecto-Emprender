import React, { useState } from 'react';
import { Product, Order } from '../types';
import { generateProductImage, editProductImage } from '../services/geminiService';

interface DistributorViewProps {
    products: Product[];
    orders: Order[];
    onAddProduct: (product: Product) => void;
    onUpdateOrder: (orderId: string, status: any) => void;
    onUpdateProduct: (product: Product) => void;
    onLogout: () => void;
}

// Corporate Logo (Small)
const ImprovaLogoSidebar = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
         <defs>
            <linearGradient id="brandGradientSide" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
        </defs>
        <path d="M50 5L60 30C75 45 80 60 50 95C20 60 25 45 40 30L50 5Z" fill="url(#brandGradientSide)" />
    </svg>
);

const DistributorView: React.FC<DistributorViewProps> = ({ products, orders, onAddProduct, onUpdateOrder, onUpdateProduct, onLogout }) => {
    const [activeSection, setActiveSection] = useState<'orders' | 'inventory' | 'studio' | 'finances'>('orders');
    const [newProductName, setNewProductName] = useState('');
    const [newProductPrice, setNewProductPrice] = useState('');
    const [newProductImage, setNewProductImage] = useState('');
    const [genImageSize, setGenImageSize] = useState<'1K' | '2K' | '4K'>('1K');
    const [isGenerating, setIsGenerating] = useState(false);
    const [selectedProductForEdit, setSelectedProductForEdit] = useState<Product | null>(null);
    const [editMode, setEditMode] = useState<'image' | 'price' | null>(null);
    const [editPrompt, setEditPrompt] = useState('');
    const [editPriceValue, setEditPriceValue] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    // --- Financial Calculations ---
    // 1. Paid Orders
    const paidOrders = orders.filter(o => o.status === 'approved' || o.status === 'delivered');
    const totalProcessedVolume = paidOrders.reduce((sum, o) => sum + o.total, 0);
    const totalPlatformFees = paidOrders.reduce((sum, o) => sum + (o.platformFee || 0), 0);
    const netDistributorReceived = totalProcessedVolume - totalPlatformFees;

    // 2. Pending Orders
    const pendingOrders = orders.filter(o => o.status === 'pending');
    const pendingVolume = pendingOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingFees = pendingOrders.reduce((sum, o) => sum + (o.platformFee || 0), 0);
    const netPending = pendingVolume - pendingFees;

    // 3. Total Estimated (Projected)
    const totalEstimatedEarnings = netDistributorReceived + netPending;

    const handleGenerateImage = async () => {
        if (!newProductName) return alert("Ingrese el nombre del producto");
        setIsGenerating(true);
        try {
            const base64 = await generateProductImage(newProductName, genImageSize);
            if (base64) setNewProductImage(base64);
        } catch (e) { alert("Error generando imagen"); } finally { setIsGenerating(false); }
    };

    const handleAddProduct = () => {
        const product: Product = {
            id: Math.random().toString(36).substr(2, 9),
            name: newProductName,
            price: Number(newProductPrice),
            imageUrl: newProductImage || `https://placehold.co/400x400/png?text=${encodeURIComponent(newProductName)}`,
            stock: 100,
            category: 'General',
            discount: 0
        };
        onAddProduct(product);
        setNewProductName(''); setNewProductPrice(''); setNewProductImage(''); alert("Producto agregado");
    };

    const handleEditImage = async () => {
        if (!selectedProductForEdit || !editPrompt) return;
        setIsEditing(true);
        try {
            let imageToEdit = selectedProductForEdit.imageUrl;
            if (!imageToEdit.startsWith('data:image')) { alert("Solo se pueden editar imágenes IA."); setIsEditing(false); return; }
            const newImage = await editProductImage(imageToEdit, editPrompt);
            if (newImage) {
                onUpdateProduct({ ...selectedProductForEdit, imageUrl: newImage });
                setSelectedProductForEdit(null); setEditMode(null); setEditPrompt('');
            }
        } catch (e) { alert("Error editando imagen"); } finally { setIsEditing(false); }
    };

    const handleEditPrice = () => {
        if (!selectedProductForEdit || !editPriceValue) return;
        onUpdateProduct({ ...selectedProductForEdit, price: Number(editPriceValue) });
        setSelectedProductForEdit(null); setEditMode(null); setEditPriceValue('');
    };

    const openEditModal = (product: Product, mode: 'image' | 'price') => {
        setSelectedProductForEdit(product);
        setEditMode(mode);
        if (mode === 'price') setEditPriceValue(product.price.toString());
    };

    return (
        <div className="min-h-screen flex bg-gray-50">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r shadow-lg flex flex-col z-20">
                <div className="p-6 border-b bg-blue-700 flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shrink-0 shadow-inner">
                         <ImprovaLogoSidebar className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white">Improva</h1>
                        <p className="text-[10px] text-blue-200 uppercase tracking-wider">Distribuidor</p>
                    </div>
                </div>
                <nav className="flex-1 p-4 space-y-2">
                    <button onClick={() => setActiveSection('orders')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${activeSection === 'orders' ? 'bg-blue-100 text-blue-800 font-bold border-l-4 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>
                        <span className="material-icons mr-3">inbox</span> Pedidos
                    </button>
                    <button onClick={() => setActiveSection('finances')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${activeSection === 'finances' ? 'bg-blue-100 text-blue-800 font-bold border-l-4 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>
                        <span className="material-icons mr-3">attach_money</span> Finanzas
                    </button>
                    <button onClick={() => setActiveSection('inventory')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${activeSection === 'inventory' ? 'bg-blue-100 text-blue-800 font-bold border-l-4 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>
                        <span className="material-icons mr-3">inventory_2</span> Inventario
                    </button>
                    <button onClick={() => setActiveSection('studio')} className={`w-full text-left px-4 py-3 rounded-lg flex items-center transition ${activeSection === 'studio' ? 'bg-blue-100 text-blue-800 font-bold border-l-4 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>
                        <span className="material-icons mr-3">auto_fix_high</span> Estudio IA
                    </button>
                </nav>
                <div className="p-4 border-t">
                    <button onClick={onLogout} className="w-full text-left px-4 py-3 rounded-lg flex items-center text-red-600 hover:bg-red-50 transition font-medium">
                        <span className="material-icons mr-3">logout</span> Cerrar Sesión
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-y-auto">
                {activeSection === 'finances' && (
                    <div>
                        <h2 className="text-2xl font-bold mb-6 text-blue-900">Estado Financiero Mensual</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-green-500">
                                <p className="text-gray-500 font-medium text-sm">Ventas Netas Cobradas</p>
                                <p className="text-3xl font-bold text-gray-800">${netDistributorReceived.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                <p className="text-xs text-green-600 mt-1">Disponible en Banco</p>
                            </div>
                            <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-orange-500">
                                <p className="text-gray-500 font-medium text-sm">Por Cobrar (Crédito)</p>
                                <p className="text-3xl font-bold text-gray-800">${netPending.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                <p className="text-xs text-orange-600 mt-1">Pendiente (neto de tarifas)</p>
                            </div>
                            
                             {/* Card 3: Total Estimated (Restored) */}
                            <div className="bg-gradient-to-br from-blue-700 to-purple-800 text-white p-6 rounded-xl shadow-lg relative overflow-hidden">
                                <span className="material-icons absolute -right-4 -bottom-4 text-9xl text-white opacity-10">savings</span>
                                <p className="text-blue-100 font-medium text-sm mb-1">Ganancias Totales Estimadas</p>
                                <p className="text-4xl font-bold mb-1">${totalEstimatedEarnings.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                <p className="text-xs text-blue-200">Proyección Total (Cobradas + Pendientes)</p>
                            </div>
                        </div>

                        <div className="bg-white p-6 rounded-xl shadow-sm">
                            <h3 className="font-bold text-gray-800 mb-4">Desglose de Tarifas de Plataforma</h3>
                            <div className="flex justify-between items-center py-3 border-b border-gray-100">
                                <span className="text-gray-600">Retenido en Pagos Online</span>
                                <span className="font-bold text-red-500">-${totalPlatformFees.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                            </div>
                            <div className="flex justify-between items-center py-3">
                                <span className="text-gray-600">Pendiente de descontar (Créditos)</span>
                                <span className="font-bold text-gray-400">-${pendingFees.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                            </div>
                        </div>
                    </div>
                )}

                {activeSection === 'orders' && (
                    <div>
                        <h2 className="text-2xl font-bold mb-6 text-blue-900">Gestión de Pedidos</h2>
                        <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-100">
                            <table className="w-full text-left">
                                <thead className="bg-blue-50 text-blue-800 border-b border-blue-100">
                                    <tr>
                                        <th className="p-4">ID</th>
                                        <th className="p-4">Tienda</th>
                                        <th className="p-4">Total Orden</th>
                                        <th className="p-4">Neto (97%)</th>
                                        <th className="p-4">Estado</th>
                                        <th className="p-4">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {orders.map(order => (
                                        <tr key={order.id} className="hover:bg-gray-50">
                                            <td className="p-4 font-mono text-sm">{order.id}</td>
                                            <td className="p-4"><div className="font-medium">{order.storeName}</div><div className="text-xs text-gray-500">{order.storeAddress}</div></td>
                                            <td className="p-4 font-bold text-gray-600">${order.total.toLocaleString(undefined, {maximumFractionDigits:0})}</td>
                                            <td className="p-4 font-bold text-green-700">${(order.total - (order.platformFee || 0)).toLocaleString(undefined, {maximumFractionDigits:0})}</td>
                                            <td className="p-4 text-sm font-bold uppercase">{order.status}</td>
                                            <td className="p-4">
                                                {order.status === 'pending' && (
                                                    <div className="flex gap-2">
                                                        <button onClick={() => onUpdateOrder(order.id, 'approved')} className="bg-green-500 text-white p-1 rounded"><span className="material-icons">check</span></button>
                                                        <button onClick={() => onUpdateOrder(order.id, 'rejected')} className="bg-red-500 text-white p-1 rounded"><span className="material-icons">close</span></button>
                                                    </div>
                                                )}
                                                <button onClick={() => setSelectedOrder(order)} className="text-blue-600 ml-2"><span className="material-icons">visibility</span></button>
                                            </td>
                                        </tr>
                                    ))}
                                    {orders.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">Sin pedidos.</td></tr>}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeSection === 'inventory' && (
                    <div>
                         <h2 className="text-2xl font-bold mb-6 text-blue-900">Inventario</h2>
                         <div className="bg-white p-6 rounded-xl shadow-sm mb-6">
                            <div className="grid grid-cols-2 gap-4">
                                <input value={newProductName} onChange={e=>setNewProductName(e.target.value)} placeholder="Nombre Producto" className="border p-2 rounded" />
                                <input value={newProductPrice} onChange={e=>setNewProductPrice(e.target.value)} placeholder="Precio" type="number" className="border p-2 rounded" />
                                <button onClick={handleAddProduct} className="col-span-2 bg-blue-600 text-white p-2 rounded font-bold">Agregar Producto</button>
                            </div>
                         </div>
                         <div className="grid grid-cols-4 gap-4">
                             {products.map(p => (
                                 <div key={p.id} className="bg-white p-4 rounded shadow text-center">
                                     <img src={p.imageUrl} className="h-24 mx-auto mb-2 object-contain" />
                                     <p className="font-bold">{p.name}</p>
                                     <p>${p.price.toLocaleString()}</p>
                                     <div className="flex justify-center gap-2 mt-2">
                                         <button onClick={() => openEditModal(p, 'price')} className="text-xs bg-gray-100 p-1 rounded">Precio</button>
                                         <button onClick={() => openEditModal(p, 'image')} className="text-xs bg-blue-100 p-1 rounded">IA</button>
                                     </div>
                                 </div>
                             ))}
                         </div>
                    </div>
                )}

                 {activeSection === 'studio' && <div className="flex flex-col items-center justify-center h-64 text-center"><span className="material-icons text-6xl text-blue-300">palette</span><h2 className="text-xl font-bold mt-2">Estudio de Imagen</h2><p className="text-gray-500">Usa el botón "IA" en el inventario para editar.</p></div>}
            </main>

             {selectedOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
                    <div className="bg-white w-96 p-6 rounded-lg shadow-xl">
                        <h3 className="font-bold mb-4 border-b pb-2">Pedido #{selectedOrder.id}</h3>
                        <div className="max-h-60 overflow-y-auto mb-4 space-y-2">
                            {selectedOrder.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm"><span>{item.product.name} x{item.quantity}</span><span className="font-bold">${(item.product.price * item.quantity).toLocaleString()}</span></div>
                            ))}
                        </div>
                        <div className="bg-gray-100 p-3 rounded text-sm space-y-1 mb-4">
                            <div className="flex justify-between text-gray-500"><span>Subtotal:</span><span>${selectedOrder.subtotal?.toLocaleString()}</span></div>
                            <div className="flex justify-between text-gray-500"><span>Plataforma (3%):</span><span>-${selectedOrder.platformFee?.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                            <div className="flex justify-between font-bold text-green-700 border-t border-gray-300 pt-1"><span>Tu Neto:</span><span>${(selectedOrder.total - (selectedOrder.platformFee||0)).toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                        </div>
                        <button onClick={() => setSelectedOrder(null)} className="w-full bg-gray-200 py-2 rounded font-bold hover:bg-gray-300">Cerrar</button>
                    </div>
                </div>
            )}
             {selectedProductForEdit && editMode && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
                    <div className="bg-white w-96 p-6 rounded-lg">
                         <h3 className="font-bold mb-4">{editMode === 'price' ? 'Editar Precio' : 'Editar Imagen'}</h3>
                         {editMode === 'price' ? <input value={editPriceValue} onChange={e=>setEditPriceValue(e.target.value)} className="border w-full p-2 mb-4" type="number" /> : <textarea value={editPrompt} onChange={e=>setEditPrompt(e.target.value)} className="border w-full p-2 mb-4 h-24" placeholder="Prompt IA..." />}
                         <div className="flex gap-2">
                             <button onClick={() => {if(editMode==='price') handleEditPrice(); else handleEditImage();}} className="flex-1 bg-blue-600 text-white py-2 rounded">Guardar</button>
                             <button onClick={() => {setSelectedProductForEdit(null); setEditMode(null);}} className="flex-1 bg-gray-200 py-2 rounded">Cancelar</button>
                         </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DistributorView;