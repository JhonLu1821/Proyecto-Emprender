import React, { useState } from 'react';
import { User } from '../types';

interface AuthProps {
    onLogin: (user: User) => void;
}

// Corporate Logo Component (SVG)
const ImprovaLogo = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 100 100" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="brandGradient" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="50%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#db2777" />
            </linearGradient>
        </defs>
        <path d="M50 5L60 30C75 45 80 60 50 95C20 60 25 45 40 30L50 5Z" fill="url(#brandGradient)" />
        <path d="M50 5L40 30C35 40 35 55 50 65" stroke="white" strokeWidth="2" strokeOpacity="0.3" />
    </svg>
);

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
    const [isRegistering, setIsRegistering] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    
    // Form States
    const [name, setName] = useState('');
    const [idNumber, setIdNumber] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [role, setRole] = useState<'store' | 'distributor'>('store');

    const handleLoginSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && email) {
            onLogin({ name, idNumber: idNumber || '000', email, role });
        }
    };

    const handleRegisterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (name && idNumber && email && address) {
            setIsVerifying(true);
            setTimeout(() => {
                setIsVerifying(false);
                onLogin({ name, idNumber, email, address, role: 'store' });
            }, 3000);
        }
    };

    if (isVerifying) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-900 text-white">
                <ImprovaLogo className="h-24 w-24 animate-bounce mb-6" />
                <h2 className="text-2xl font-bold mb-2">Verificando Tienda...</h2>
                <p className="text-gray-400 text-center max-w-md px-4">
                    Validando credenciales y antecedentes comerciales en la red Improva.
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-4">
            <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md relative overflow-hidden">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-100 rounded-bl-full -mr-8 -mt-8 opacity-50"></div>
                
                <div className="text-center mb-8 relative z-10">
                    <div className="mx-auto mb-4 w-24 h-24 bg-gray-50 rounded-2xl flex items-center justify-center shadow-inner">
                        <ImprovaLogo className="w-16 h-16 drop-shadow-lg" />
                    </div>
                    <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-purple-600 to-pink-600 mb-1">Improva</h1>
                    <p className="text-gray-400 text-xs font-bold tracking-widest uppercase">Potencia tu negocio</p>
                </div>

                <div className="flex bg-gray-100 p-1 rounded-xl mb-6 relative z-10">
                    <button 
                        onClick={() => { setIsRegistering(false); setRole('store'); }}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${!isRegistering ? 'bg-white shadow-md text-blue-700' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                        Entrar
                    </button>
                    <button 
                        onClick={() => { setIsRegistering(true); setRole('store'); }}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${isRegistering ? 'bg-white shadow-md text-purple-600' : 'text-gray-400 hover:text-gray-600'}`}
                    >
                        Registrarse
                    </button>
                </div>

                {isRegistering ? (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4 animate-fadeIn relative z-10">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Nombre Tienda</label>
                            <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Ej. Autoservicio El Sol" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">NIT / Cédula</label>
                            <input required type="text" value={idNumber} onChange={e => setIdNumber(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Ej. 900.123.456" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Correo</label>
                            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" placeholder="tienda@gmail.com" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Dirección</label>
                            <input required type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Dirección del local" />
                        </div>

                        <button type="submit" className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3.5 rounded-xl font-bold shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5 mt-2">
                            Crear Cuenta
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleLoginSubmit} className="space-y-4 animate-fadeIn relative z-10">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Correo Electrónico</label>
                            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="usuario@correo.com" />
                        </div>
                         <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Nombre</label>
                            <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-3 bg-gray-50 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Tu nombre" />
                        </div>
                        
                        <div className="flex gap-3 pt-2 mb-4">
                            <button type="button" onClick={() => setRole('store')} className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition ${role === 'store' ? 'border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}>
                                Tienda
                            </button>
                            <button type="button" onClick={() => setRole('distributor')} className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition ${role === 'distributor' ? 'border-purple-500 bg-purple-50 text-purple-700 ring-1 ring-purple-500' : 'border-gray-200 text-gray-400 hover:bg-gray-50'}`}>
                                Distribuidora
                            </button>
                        </div>

                        <button type="submit" className="w-full bg-gray-900 text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-black transition transform hover:-translate-y-0.5">
                            Iniciar Sesión
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Auth;