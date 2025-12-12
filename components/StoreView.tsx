import React, { useState, useEffect, useRef } from 'react';
import { Product, Order, OrderItem } from '../types';
import { createChatSession, connectToLiveAPI, cartToolDeclaration } from '../services/geminiService';
import { pcmToGenAIBlob, base64ToUint8Array, decodeAudioData } from '../utils/audio';
import { LiveServerMessage } from '@google/genai';

interface StoreViewProps {
    products: Product[];
    onOrderPlace: (order: Order) => void;
    user: any;
    onLogout: () => void;
}

// Corporate Logo Component (Small Version)
const ImprovaLogoSmall = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
         <defs>
            <linearGradient id="brandGradientSmall" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
        </defs>
        <path d="M50 5L60 30C75 45 80 60 50 95C20 60 25 45 40 30L50 5Z" fill="url(#brandGradientSmall)" />
    </svg>
);

// --- Advanced Mission Types ---
type MissionType = 'cart_value' | 'view_section' | 'add_items' | 'order_streak';
type Difficulty = 'easy' | 'medium' | 'hard';

interface Mission {
    id: number;
    text: string;
    type: MissionType;
    difficulty: Difficulty;
    target: number;
    progress: number;
    completed: boolean;
    reward: number; // Percentage value
}

const generateMission = (): Mission => {
    const difficulties: Difficulty[] = ['easy', 'easy', 'medium', 'medium', 'hard']; // Weighted randomness
    const difficulty = difficulties[Math.floor(Math.random() * difficulties.length)];
    const id = Date.now();

    let mission: Mission = {
        id,
        difficulty,
        completed: false,
        progress: 0,
        text: '',
        type: 'view_section', // default
        target: 1,
        reward: 0.5
    };

    switch (difficulty) {
        case 'easy':
            mission.reward = 0.5;
            const easyTypes = ['view_section', 'add_items'];
            const eType = easyTypes[Math.floor(Math.random() * easyTypes.length)];
            if (eType === 'view_section') {
                mission.type = 'view_section';
                mission.target = 3;
                mission.text = "Misión Fácil: Explora 3 secciones de la app";
            } else {
                mission.type = 'add_items';
                mission.target = 2;
                mission.text = "Misión Fácil: Agrega 2 productos al carrito";
            }
            break;

        case 'medium':
            mission.reward = 1.0;
            const mediumTypes = ['cart_value', 'add_items'];
            const mType = mediumTypes[Math.floor(Math.random() * mediumTypes.length)];
            if (mType === 'cart_value') {
                mission.type = 'cart_value';
                mission.target = 25000;
                mission.text = "Misión Media: Alcanza $25,000 en el carrito";
            } else {
                mission.type = 'add_items';
                mission.target = 5;
                mission.text = "Misión Media: Llena tu carrito con 5 productos";
            }
            break;

        case 'hard':
            mission.reward = 2.0;
            // "Hard" missions are often accumulable/streaks
            const hardTypes = ['order_streak', 'cart_value'];
            const hType = hardTypes[Math.floor(Math.random() * hardTypes.length)];
            if (hType === 'order_streak') {
                mission.type = 'order_streak';
                mission.target = 2; // Simulating "2 days in a row" or "2 separate orders"
                mission.text = "Reto Difícil: Realiza 2 pedidos acumulables";
            } else {
                mission.type = 'cart_value';
                mission.target = 50000;
                mission.text = "Reto Difícil: Haz una compra grande de $50,000";
            }
            break;
    }

    return mission;
};

const StoreView: React.FC<StoreViewProps> = ({ products, onOrderPlace, user, onLogout }) => {
    const [activeTab, setActiveTab] = useState<'catalog' | 'offers' | 'cart' | 'history' | 'finances'>('catalog');
    const [cart, setCart] = useState<OrderItem[]>([]);
    const [orders, setOrders] = useState<Order[]>([]);
    
    // Voice/Chat State
    const [chatInput, setChatInput] = useState('');
    const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model', text: string }[]>([]);
    const chatSession = useRef<any>(null);

    // Payment Flow
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [paymentStep, setPaymentStep] = useState<'summary' | 'methods'>('summary');
    
    // Details State
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

    // --- Gamification State ---
    const [currentMission, setCurrentMission] = useState<Mission | null>(null);
    const [showMissionReward, setShowMissionReward] = useState(false);
    const [accumulatedDiscount, setAccumulatedDiscount] = useState(0);
    const [missionJustCompleted, setMissionJustCompleted] = useState<Mission | null>(null);

    // Init Logic with LocalStorage for Persistence
    useEffect(() => {
        if (!chatSession.current) {
            chatSession.current = createChatSession("Eres un asistente útil para una aplicación de tienda B2B.");
        }

        // Load saved state if exists
        const savedMission = localStorage.getItem('improva_mission');
        const savedDiscount = localStorage.getItem('improva_discount');

        if (savedMission) {
            setCurrentMission(JSON.parse(savedMission));
        } else {
            const newM = generateMission();
            setCurrentMission(newM);
            localStorage.setItem('improva_mission', JSON.stringify(newM));
        }

        if (savedDiscount) {
            setAccumulatedDiscount(parseFloat(savedDiscount));
        }
    }, []);

    // Save state on change
    useEffect(() => {
        if (currentMission) {
            localStorage.setItem('improva_mission', JSON.stringify(currentMission));
        }
        localStorage.setItem('improva_discount', accumulatedDiscount.toString());
    }, [currentMission, accumulatedDiscount]);

    // Mission Progress Logic
    const updateMission = (type: MissionType, value: number) => {
        if (!currentMission || currentMission.completed) return;

        // Check compatibility
        if (currentMission.type === type) {
            let newProgress = currentMission.progress;

            // Logic for accumulative vs replacement values
            if (type === 'cart_value') {
                // For cart value, we check the current total, not add to it
                newProgress = value; 
            } else {
                // For counters (add items, views, orders), we add
                newProgress = currentMission.progress + value;
            }
            
            // Cap progress at target
            newProgress = Math.min(newProgress, currentMission.target);

            const isComplete = newProgress >= currentMission.target;
            
            const updated = { ...currentMission, progress: newProgress, completed: isComplete };
            setCurrentMission(updated);

            if (isComplete) {
                handleMissionComplete(updated);
            }
        }
    };

    const handleMissionComplete = (mission: Mission) => {
        setMissionJustCompleted(mission);
        setShowMissionReward(true);
        setAccumulatedDiscount(prev => Math.min(prev + mission.reward, 25)); // Cap max discount

        // Generate new mission after delay
        setTimeout(() => {
            setShowMissionReward(false);
            const newM = generateMission();
            setCurrentMission(newM);
            localStorage.setItem('improva_mission', JSON.stringify(newM));
            setMissionJustCompleted(null);
        }, 4000);
    };

    const addToCart = (product: Product, quantity: number) => {
        let newCart: OrderItem[] = [];
        setCart(prev => {
            const existing = prev.find(item => item.product.id === product.id);
            if (existing) {
                newCart = prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item);
            } else {
                newCart = [...prev, { product, quantity }];
            }
            return newCart;
        });
        updateMission('add_items', 1);
    };

    // React to cart changes for value missions
    useEffect(() => {
        const totalVal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
        updateMission('cart_value', totalVal);
    }, [cart]);

    // React to navigation
    useEffect(() => {
        updateMission('view_section', 1);
    }, [activeTab]);

    const initiateCheckout = () => {
        setShowPaymentModal(true);
        setPaymentStep('summary');
    };

    const calculateTotals = () => {
        const subtotal = cart.reduce((sum, item) => {
            const price = item.product.discount 
                ? item.product.price * (1 - item.product.discount / 100) 
                : item.product.price;
            return sum + (price * item.quantity);
        }, 0);
        
        const missionDiscountAmount = subtotal * (accumulatedDiscount / 100);
        const subtotalAfterDiscount = subtotal - missionDiscountAmount;
        const platformFee = subtotalAfterDiscount * 0.03;
        const finalTotal = subtotalAfterDiscount + platformFee;

        return { subtotal, missionDiscountAmount, platformFee, finalTotal };
    };

    const confirmOrder = (status: 'pending' | 'approved') => {
        const { subtotal, missionDiscountAmount, platformFee, finalTotal } = calculateTotals();

        const newOrder: Order = {
            id: Math.random().toString(36).substr(2, 9),
            items: [...cart],
            subtotal,
            discountAmount: missionDiscountAmount,
            platformFee,
            total: finalTotal,
            status: status,
            date: new Date(),
            storeName: user.name,
            storeAddress: user.address || 'Dirección no registrada'
        };
        setOrders([newOrder, ...orders]);
        onOrderPlace(newOrder);
        setCart([]);
        setShowPaymentModal(false);
        setPaymentStep('summary');
        setActiveTab('history');
        
        // Critical: Update streak mission
        updateMission('order_streak', 1);

        setAccumulatedDiscount(0);
    };

    const handleChatSend = async () => {
        if (!chatInput.trim()) return;
        const msg = chatInput;
        setChatHistory(prev => [...prev, { role: 'user', text: msg }]);
        setChatInput('');
        try {
            const result = await chatSession.current.sendMessage({ message: msg });
            setChatHistory(prev => [...prev, { role: 'user', text: msg }, { role: 'model', text: result.text }]);
        } catch (e) { console.error(e); }
    };
    
    const startLiveSession = async () => {}; 
    const stopLiveSession = () => {};

    const totalSpent = orders.reduce((sum, o) => sum + o.total, 0);
    const estimatedRevenue = totalSpent * 1.30;
    const estimatedProfit = estimatedRevenue - totalSpent;
    const { subtotal, missionDiscountAmount, platformFee, finalTotal } = calculateTotals();

    // Helper to get color by difficulty
    const getDiffColor = (d: Difficulty) => {
        switch(d) {
            case 'easy': return 'bg-green-500 border-green-400';
            case 'medium': return 'bg-yellow-500 border-yellow-400';
            case 'hard': return 'bg-red-500 border-red-400';
            default: return 'bg-blue-500';
        }
    };

    const getDiffName = (d: Difficulty) => {
         switch(d) {
            case 'easy': return 'Fácil';
            case 'medium': return 'Medio';
            case 'hard': return 'Difícil';
            default: return '';
        }
    };

    return (
        <div className="h-screen flex flex-col bg-gray-50 pb-16 relative">
             {/* Reward Modal */}
             {showMissionReward && missionJustCompleted && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-[70] animate-fadeIn backdrop-blur-sm">
                    <div className="bg-white p-8 rounded-3xl shadow-2xl text-center transform animate-bounce border-4 border-yellow-400 max-w-sm mx-4 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-300 via-yellow-500 to-yellow-300"></div>
                        <span className="material-icons text-7xl text-yellow-400 mb-4 drop-shadow-lg">emoji_events</span>
                        <h2 className="text-2xl font-black text-gray-800 mb-1 uppercase tracking-wide">¡Misión Completada!</h2>
                        <div className={`text-xs font-bold text-white px-3 py-1 rounded-full inline-block mb-4 ${getDiffColor(missionJustCompleted.difficulty)}`}>
                            Nivel {getDiffName(missionJustCompleted.difficulty)}
                        </div>
                        <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mb-2">
                            +{missionJustCompleted.reward}%
                        </div>
                        <p className="text-gray-500 font-medium text-sm">Descuento añadido a tu bolsa.</p>
                        <p className="text-gray-400 text-xs mt-6 animate-pulse">Generando siguiente reto...</p>
                    </div>
                </div>
            )}

            {/* Header */}
            <header className="bg-gradient-to-r from-blue-900 via-blue-800 to-purple-900 p-3 text-white shadow-lg sticky top-0 z-10">
                <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/10 backdrop-blur-sm rounded-xl flex items-center justify-center border border-white/20">
                            <ImprovaLogoSmall className="w-8 h-8 drop-shadow" />
                        </div>
                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight text-white leading-none">Improva</h1>
                            <div className="flex items-center text-[11px] text-blue-200 mt-1">
                                <span className="material-icons text-[12px] mr-1 text-green-400">store</span>
                                {user.name}
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {accumulatedDiscount > 0 && (
                            <div className="bg-white/10 backdrop-blur-md border border-yellow-400/50 text-yellow-300 text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg flex items-center">
                                <span className="material-icons text-sm mr-1">savings</span>
                                -{accumulatedDiscount.toFixed(1)}% OFF
                            </div>
                        )}
                        <button onClick={onLogout} className="bg-red-500/20 hover:bg-red-500/40 text-red-200 px-2 py-1.5 rounded-lg transition backdrop-blur-sm">
                            <span className="material-icons text-sm">logout</span>
                        </button>
                    </div>
                </div>

                {/* Active Mission Banner */}
                {currentMission && (
                    <div className="bg-black/30 backdrop-blur-md rounded-lg p-2 border border-white/10 relative overflow-hidden">
                        <div className="flex justify-between items-center mb-1 relative z-10">
                            <div className="flex items-center gap-2">
                                <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded text-white ${getDiffColor(currentMission.difficulty)}`}>
                                    {getDiffName(currentMission.difficulty)}
                                </span>
                                <span className="text-[10px] font-medium text-blue-100 truncate max-w-[180px]">
                                    {currentMission.text}
                                </span>
                            </div>
                            <span className="text-[10px] font-bold text-yellow-400">
                                {Math.floor((currentMission.progress / currentMission.target) * 100)}%
                            </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-700/50 rounded-full overflow-hidden relative z-10">
                            <div 
                                className={`h-full transition-all duration-700 ${currentMission.difficulty === 'hard' ? 'bg-gradient-to-r from-red-500 to-orange-500' : 'bg-gradient-to-r from-blue-400 to-cyan-400'}`}
                                style={{ width: `${(currentMission.progress / currentMission.target) * 100}%` }} 
                            />
                        </div>
                        {currentMission.type === 'order_streak' && (
                            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-purple-900/50 to-transparent pointer-events-none" />
                        )}
                    </div>
                )}
            </header>

            {/* Content */}
            <main className="flex-1 overflow-y-auto p-4">
                {activeTab === 'catalog' && (
                    <div className="grid grid-cols-2 gap-4">
                        {products.map(p => (
                            <div key={p.id} className="bg-white rounded-lg shadow-sm hover:shadow-md transition p-3 flex flex-col border border-gray-100 relative overflow-hidden group">
                                {p.discount ? <div className="absolute top-0 right-0 bg-red-600 text-white text-[10px] font-bold px-2 py-1 rounded-bl-lg z-10 shadow-sm">-{p.discount}%</div> : null}
                                <div className="h-28 mb-2 rounded bg-gray-50 flex items-center justify-center overflow-hidden relative">
                                     <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover transition duration-500 group-hover:scale-110" />
                                </div>
                                <h3 className="font-bold text-gray-800 text-sm leading-tight h-10 overflow-hidden line-clamp-2">{p.name}</h3>
                                <div className="mt-auto">
                                    <p className="text-blue-700 font-bold text-lg mb-1">${p.price.toLocaleString()}</p>
                                    <button onClick={() => addToCart(p, 1)} className="w-full bg-blue-600 text-white py-2 rounded font-bold hover:bg-blue-700 transition flex justify-center items-center text-xs shadow-md active:scale-95">
                                        <span className="material-icons text-sm mr-1">add_shopping_cart</span> Agregar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {activeTab === 'cart' && (
                    <div>
                        <h2 className="text-lg font-bold mb-4 text-blue-900 flex items-center gap-2">
                            <span className="material-icons">shopping_cart</span> Carrito
                        </h2>
                        {cart.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 text-gray-400 bg-white rounded-2xl border border-dashed border-gray-300">
                                <span className="material-icons text-6xl mb-4 text-gray-200">remove_shopping_cart</span>
                                <p className="font-medium">Tu carrito está vacío.</p>
                                <button onClick={() => setActiveTab('catalog')} className="mt-4 text-blue-600 font-bold text-sm hover:underline">Ir al catálogo</button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {cart.map((item, idx) => (
                                    <div key={idx} className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                             <div className="font-bold text-gray-400 w-8 text-center bg-gray-50 rounded py-1">x{item.quantity}</div>
                                             <div>
                                                <p className="font-bold text-gray-800 text-sm">{item.product.name}</p>
                                                <p className="text-xs text-gray-500">${item.product.price.toLocaleString()}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-blue-600">${(item.product.price * item.quantity).toLocaleString()}</p>
                                        </div>
                                    </div>
                                ))}
                                
                                <div className="mt-6 bg-white p-5 rounded-2xl shadow-lg border border-gray-200">
                                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                                        <span>Subtotal</span><span>${subtotal.toLocaleString()}</span>
                                    </div>
                                    {accumulatedDiscount > 0 && (
                                        <div className="flex justify-between text-sm text-green-600 mb-2 font-bold bg-green-50 p-2 rounded-lg border border-green-100">
                                            <span className="flex items-center gap-1"><span className="material-icons text-xs">emoji_events</span> Descuento Misiones</span>
                                            <span>-${missionDiscountAmount.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between text-sm text-gray-500 mb-4 pb-2 border-b border-dashed">
                                        <span>Tarifa App (3%)</span><span>+${platformFee.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                                    </div>
                                    <div className="flex justify-between text-xl font-bold text-gray-800 mb-4">
                                        <span>Total</span><span className="text-blue-800">${finalTotal.toLocaleString(undefined, {maximumFractionDigits:0})}</span>
                                    </div>
                                    <button onClick={initiateCheckout} className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold text-lg shadow-xl hover:bg-black transition transform active:scale-[0.98]">
                                        Ir a Pagar
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
                
                {activeTab === 'finances' && (
                     <div className="space-y-6">
                        <h2 className="text-xl font-bold text-blue-900">Balance del Mes</h2>
                        <div className="grid grid-cols-1 gap-4">
                            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-medium">Inversión (Compras)</p>
                                    <p className="text-2xl font-bold text-gray-800">${totalSpent.toLocaleString()}</p>
                                </div>
                                <span className="material-icons text-red-500 bg-red-50 p-3 rounded-lg">trending_down</span>
                            </div>
                            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
                                <div>
                                    <p className="text-gray-500 text-sm font-medium">Ventas Estimadas</p>
                                    <p className="text-2xl font-bold text-blue-600">${estimatedRevenue.toLocaleString()}</p>
                                </div>
                                <span className="material-icons text-blue-500 bg-blue-50 p-3 rounded-lg">point_of_sale</span>
                            </div>
                            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-5 rounded-xl shadow-lg text-white flex items-center justify-between">
                                <div>
                                    <p className="text-green-100 text-sm font-medium">Utilidad Neta (Est.)</p>
                                    <p className="text-3xl font-bold">+${estimatedProfit.toLocaleString()}</p>
                                </div>
                                <span className="material-icons text-white bg-white/20 p-3 rounded-lg">savings</span>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div>
                        <h2 className="text-lg font-bold mb-4 text-blue-900">Historial</h2>
                         {orders.map(order => (
                            <div key={order.id} className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-purple-500 mb-3 hover:shadow-md transition">
                                <div className="flex justify-between mb-2">
                                    <span className="font-bold text-gray-700">#{order.id}</span>
                                    <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase ${order.status === 'pending' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'}`}>{order.status === 'pending' ? 'Pendiente' : 'Pagado'}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                     <button onClick={() => setSelectedOrder(order)} className="text-sm text-blue-600 font-bold hover:underline">Ver Detalles</button>
                                     <p className="font-bold text-gray-800 text-lg">${order.total.toLocaleString(undefined, {maximumFractionDigits:0})}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                {activeTab === 'offers' && <div className="text-center p-10 text-gray-500 flex flex-col items-center"><span className="material-icons text-6xl text-gray-300 mb-4">local_offer</span><p>No hay ofertas disponibles por el momento.</p></div>}
            </main>

            {/* Order Details Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center mb-4 pb-2 border-b">
                            <h3 className="text-xl font-bold text-gray-800">Pedido #{selectedOrder.id}</h3>
                            <button onClick={() => setSelectedOrder(null)}><span className="material-icons text-gray-400 hover:text-red-500">close</span></button>
                        </div>
                        <div className="flex-1 overflow-y-auto mb-4">
                            {selectedOrder.items.map((item, idx) => (
                                <div key={idx} className="flex justify-between text-sm py-3 border-b border-gray-50">
                                    <span className="text-gray-700 font-medium">{item.product.name} <span className="text-gray-400">x{item.quantity}</span></span>
                                    <span className="font-bold text-gray-900">${(item.product.price * item.quantity).toLocaleString()}</span>
                                </div>
                            ))}
                        </div>
                        <div className="bg-gray-50 p-4 rounded-xl space-y-2 text-sm border border-gray-100">
                            <div className="flex justify-between text-gray-600"><span>Subtotal</span><span>${selectedOrder.subtotal.toLocaleString()}</span></div>
                            <div className="flex justify-between text-green-600 font-medium"><span>Descuentos</span><span>-${selectedOrder.discountAmount.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                            <div className="flex justify-between text-gray-500 border-b border-gray-200 pb-2"><span>Tarifa (3%)</span><span>+${selectedOrder.platformFee.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                             <div className="flex justify-between text-xl font-bold text-blue-900 pt-1"><span>Total</span><span>${selectedOrder.total.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                        </div>
                    </div>
                </div>
            )}

            {/* Checkout Payment Modal */}
            {showPaymentModal && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-end sm:items-center justify-center z-50 backdrop-blur-sm">
                    <div className="bg-white w-full sm:w-[400px] rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl animate-slideUp">
                        {paymentStep === 'summary' ? (
                            <>
                                <div className="flex justify-between mb-4 border-b pb-4">
                                     <h3 className="font-bold text-lg">Resumen de Pago</h3>
                                     <button onClick={() => setShowPaymentModal(false)}><span className="material-icons text-gray-400">close</span></button>
                                </div>
                                <div className="space-y-3 mb-6 text-sm">
                                    <div className="flex justify-between"><span className="text-gray-600">Mercancía</span><span className="font-medium">${subtotal.toLocaleString()}</span></div>
                                     {accumulatedDiscount > 0 && <div className="flex justify-between text-green-700 bg-green-50 px-3 py-2 rounded-lg border border-green-100 font-bold"><span>Desc. Misiones ({accumulatedDiscount.toFixed(1)}%)</span><span>-{missionDiscountAmount.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>}
                                    <div className="flex justify-between text-gray-500"><span>Aporte Plataforma (3%)</span><span>+${platformFee.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                                    <div className="flex justify-between text-2xl font-bold text-gray-900 pt-3 border-t"><span>Total</span><span>${finalTotal.toLocaleString(undefined, {maximumFractionDigits:0})}</span></div>
                                </div>
                                <div className="grid gap-3">
                                    <button onClick={() => setPaymentStep('methods')} className="bg-blue-600 text-white p-3.5 rounded-xl font-bold flex justify-between items-center hover:bg-blue-700 transition shadow-lg"><span>Pagar Online (PSE)</span><span className="material-icons text-sm">arrow_forward</span></button>
                                    <button onClick={() => confirmOrder('pending')} className="bg-purple-100 text-purple-700 p-3.5 rounded-xl font-bold flex justify-between items-center hover:bg-purple-200 transition"><span>Solicitar Crédito (15 días)</span><span className="material-icons text-sm">schedule</span></button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-2 mb-6 border-b pb-4">
                                     <button onClick={() => setPaymentStep('summary')} className="material-icons text-gray-500 hover:text-gray-800">arrow_back</button>
                                     <h3 className="font-bold text-lg">Selecciona tu Banco</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-3 mb-4">
                                    <button onClick={() => confirmOrder('approved')} className="p-4 border rounded-xl hover:bg-blue-50 hover:border-blue-500 transition flex flex-col items-center gap-2 group">
                                        <span className="material-icons text-pink-500 text-3xl group-hover:scale-110 transition">account_balance_wallet</span>
                                        <span className="text-xs font-bold text-gray-700">Nequi</span>
                                    </button>
                                    <button onClick={() => confirmOrder('approved')} className="p-4 border rounded-xl hover:bg-blue-50 hover:border-blue-500 transition flex flex-col items-center gap-2 group">
                                        <span className="material-icons text-red-500 text-3xl group-hover:scale-110 transition">phonelink_ring</span>
                                        <span className="text-xs font-bold text-gray-700">Daviplata</span>
                                    </button>
                                    <button onClick={() => confirmOrder('approved')} className="p-4 border rounded-xl hover:bg-blue-50 hover:border-blue-500 transition flex flex-col items-center gap-2 group">
                                        <span className="material-icons text-yellow-500 text-3xl group-hover:scale-110 transition">savings</span>
                                        <span className="text-xs font-bold text-gray-700">Bancolombia</span>
                                    </button>
                                    <button onClick={() => confirmOrder('approved')} className="p-4 border rounded-xl hover:bg-blue-50 hover:border-blue-500 transition flex flex-col items-center gap-2 group">
                                        <span className="material-icons text-blue-700 text-3xl group-hover:scale-110 transition">account_balance</span>
                                        <span className="text-xs font-bold text-gray-700 text-center">Banco de Bogotá</span>
                                    </button>
                                </div>
                                <button onClick={() => confirmOrder('approved')} className="w-full p-3 border rounded-xl hover:bg-gray-50 flex items-center justify-center gap-2 text-sm font-bold text-gray-600">
                                    <span className="material-icons text-gray-400">grid_view</span>
                                    Otros Bancos (PSE)
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
            
             <nav className="fixed bottom-0 w-full bg-white border-t flex justify-between px-6 py-3 text-[10px] font-bold text-gray-400 z-10 shadow-[0_-5px_15px_rgba(0,0,0,0.05)]">
                <button onClick={() => setActiveTab('catalog')} className={`flex flex-col items-center transition ${activeTab === 'catalog' ? 'text-blue-600 scale-105' : 'hover:text-gray-600'}`}><span className="material-icons mb-1 text-xl">storefront</span>Catálogo</button>
                <button onClick={() => setActiveTab('cart')} className={`flex flex-col items-center relative transition ${activeTab === 'cart' ? 'text-blue-600 scale-105' : 'hover:text-gray-600'}`}><span className="material-icons mb-1 text-xl">shopping_cart</span>{cart.length > 0 && <span className="absolute -top-1 -right-2 bg-red-500 text-white rounded-full w-4 h-4 text-[9px] flex items-center justify-center animate-bounce shadow-sm">{cart.length}</span>}Carrito</button>
                <button onClick={() => setActiveTab('finances')} className={`flex flex-col items-center transition ${activeTab === 'finances' ? 'text-blue-600 scale-105' : 'hover:text-gray-600'}`}><span className="material-icons mb-1 text-xl">query_stats</span>Finanzas</button>
                <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center transition ${activeTab === 'history' ? 'text-blue-600 scale-105' : 'hover:text-gray-600'}`}><span className="material-icons mb-1 text-xl">receipt_long</span>Pedidos</button>
            </nav>
        </div>
    );
};

export default StoreView;