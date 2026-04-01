import React, { useState } from 'react';
import { api } from '../services/api';
import { Sparkles, User, Key, ArrowRight, Loader2 } from 'lucide-react';

interface LoginPageProps {
    onLoginSuccess: (user: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            if (isLogin) {
                const res = await api.login(username, password);
                if (res.success) {
                    onLoginSuccess(res.user);
                } else {
                    setError(res.message);
                }
            } else {
                const res = await api.register(username, password);
                if (res.success) {
                    setIsLogin(true);
                    setError('Kayıt başarılı! Şimdi giriş yapın.');
                } else {
                    setError(res.message);
                }
            }
        } catch (err) {
            setError('Bağlantı hatası. Backend çalışıyor mu?');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-['Outfit']">
            <div className="w-full max-w-md bg-white rounded-[32px] shadow-xl overflow-hidden relative">

                {/* Header Decoration */}
                <div className="absolute top-0 inset-x-0 h-32 bg-gradient-to-br from-cyan-500 to-blue-600"></div>
                <div className="absolute top-20 left-1/2 -translate-x-1/2 w-20 h-20 bg-white rounded-2xl shadow-lg flex items-center justify-center rotate-3">
                    <Sparkles size={32} className="text-cyan-600 fill-cyan-100" />
                </div>

                <div className="pt-44 pb-8 px-8">
                    <h2 className="text-2xl font-black text-center text-slate-900 mb-1">
                        {isLogin ? 'Tekrar Hoş Geldin' : 'Aramıza Katıl'}
                    </h2>
                    <p className="text-center text-slate-400 text-sm font-medium mb-8">
                        {isLogin ? 'Öğrenme yolculuğuna devam et.' : 'Yeni bir başlangıç yap.'}
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Kullanıcı Adı</label>
                            <div className="relative">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><User size={18} /></div>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    className="w-full bg-slate-50 border-none rounded-2xl pl-11 pr-4 py-3.5 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-slate-300"
                                    placeholder="Adın nedir?"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-400 uppercase ml-1">Şifre</label>
                            <div className="relative">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"><Key size={18} /></div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-slate-50 border-none rounded-2xl pl-11 pr-4 py-3.5 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-slate-300"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        {error && (
                            <div className={`text-xs font-bold text-center p-3 rounded-xl ${error.includes('başarılı') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-500'}`}>
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-slate-900 text-white rounded-2xl py-4 font-bold text-sm shadow-xl shadow-slate-900/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 mt-4"
                        >
                            {loading ? <Loader2 size={18} className="animate-spin" /> : <>{isLogin ? 'Giriş Yap' : 'Kayıt Ol'} <ArrowRight size={18} /></>}
                        </button>
                    </form>

                    <div className="mt-6 text-center">
                        <button
                            onClick={() => { setIsLogin(!isLogin); setError(''); }}
                            className="text-xs font-bold text-slate-400 hover:text-cyan-600 transition-colors"
                        >
                            {isLogin ? 'Hesabın yok mu? Kayıt Ol' : 'Zaten hesabın var mı? Giriş Yap'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
