import React, { useState, FC } from 'react';
import { UserStats, AvatarItem, AVATAR_HATS, AVATAR_GLASSES, AVATAR_FRAMES, AVATAR_BACKGROUNDS, AVATAR_BASES } from '../types';
import { X, ShoppingBag, Coins, Lock, Check, AlertCircle, Sparkles, Zap } from 'lucide-react';

interface ShopModalProps {
    isOpen: boolean;
    onClose: () => void;
    stats: UserStats;
    onPurchase: (item: AvatarItem) => void;
}

type ShopTab = 'hat' | 'glasses' | 'frame' | 'bg';

const SHOP_TABS: { id: ShopTab; label: string; icon: string }[] = [
    { id: 'hat', label: 'Kostüm', icon: '🎩' },
    { id: 'glasses', label: 'Gözlük', icon: '👓' },
    { id: 'frame', label: 'Çerçeve', icon: '🖼️' },
    { id: 'bg', label: 'Arkaplan', icon: '🎨' },
];

export const ShopModal: FC<ShopModalProps> = ({ isOpen, onClose, stats, onPurchase }) => {
    const [activeTab, setActiveTab] = useState<ShopTab>('hat');
    const [selectedItem, setSelectedItem] = useState<AvatarItem | null>(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [purchaseState, setPurchaseState] = useState<'idle' | 'success' | 'error'>('idle');

    if (!isOpen) return null;

    // Filter items that are "Shop Exclusives" (have a price)
    const getItems = () => {
        let allItems: AvatarItem[] = [];
        switch (activeTab) {
            case 'hat': allItems = AVATAR_HATS; break;
            case 'glasses': allItems = AVATAR_GLASSES; break;
            case 'frame': allItems = AVATAR_FRAMES; break;
            case 'bg': allItems = AVATAR_BACKGROUNDS; break;
        }
        return allItems.filter(item => item.price !== undefined && item.price > 0);
    };

    const items = getItems();

    const handleBuyClick = (item: AvatarItem) => {
        setSelectedItem(item);
        setPurchaseState('idle');
        setIsConfirmOpen(true);
    };

    const confirmPurchase = () => {
        if (!selectedItem || !selectedItem.price) return;

        if (stats.credits >= selectedItem.price) {
            onPurchase(selectedItem);
            setPurchaseState('success');
            setTimeout(() => {
                setIsConfirmOpen(false);
                setSelectedItem(null);
            }, 1500);
        } else {
            setPurchaseState('error');
        }
    };

    return (
        <div className="fullscreen-modal flex items-center justify-center bg-black/40 backdrop-blur-sm z-[60]">
            <div className="w-full max-w-lg h-[90vh] max-h-[800px] bg-slate-50 rounded-[32px] flex flex-col shadow-2xl relative overflow-hidden ring-4 ring-white/20">

                {/* Header */}
                <div className="px-6 py-5 bg-white border-b border-slate-100 flex items-center justify-between shrink-0 z-10">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                            <ShoppingBag size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">Mağaza</h2>
                            <p className="text-xs font-bold text-slate-400 mt-1">Özel Eşyalar</p>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 transition-all active:scale-95"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Credits Display */}
                <div className="bg-slate-900 px-6 py-4 flex items-center justify-between shadow-lg z-10">
                    <div className="flex items-center gap-3 text-white">
                        <div className="w-10 h-10 rounded-full bg-amber-400 flex items-center justify-center shadow-[0_0_15px_rgba(251,191,36,0.5)]">
                            <Coins size={20} className="text-amber-900 fill-current" />
                        </div>
                        <div>
                            <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">Mevcut Kredi</div>
                            <div className="text-2xl font-black">{stats.credits}</div>
                        </div>
                    </div>
                    <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all border border-white/10">
                        + Kredi Kazan
                    </button>
                </div>

                {/* Tabs */}
                <div className="px-4 py-4 overflow-x-auto no-scrollbar shrink-0">
                    <div className="flex gap-2">
                        {SHOP_TABS.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`
                                    px-4 py-3 rounded-2xl font-bold text-sm whitespace-nowrap flex items-center gap-2 transition-all active:scale-95
                                    ${activeTab === tab.id
                                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                        : 'bg-white text-slate-500 hover:bg-indigo-50 border border-slate-100'}
                                `}
                            >
                                <span className="text-lg">{tab.icon}</span>
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Items Grid */}
                <div className="flex-1 overflow-y-auto p-4 pt-0">
                    <div className="grid grid-cols-2 gap-3">
                        {items.length === 0 ? (
                            <div className="col-span-2 py-10 flex flex-col items-center justify-center text-slate-400">
                                <ShoppingBag size={48} className="mb-4 opacity-20" />
                                <p className="font-bold">Bu kategoride ürün yok.</p>
                            </div>
                        ) : (
                            items.map(item => {
                                const isUnlocked = (stats.unlockedItemIds || []).includes(item.id) || (stats.credits >= 999999); // Debug or unlocked logic
                                const price = item.price || 9999;
                                const canAfford = stats.credits >= price;

                                return (
                                    <div
                                        key={item.id}
                                        className={`
                                            bg-white rounded-3xl p-4 border transition-all flex flex-col relative overflow-hidden group
                                            ${isUnlocked
                                                ? 'border-emerald-100 opacity-60'
                                                : canAfford
                                                    ? 'border-slate-100 hover:border-indigo-300 hover:shadow-lg hover:-translate-y-1'
                                                    : 'border-slate-100 opacity-80'}
                                        `}
                                    >
                                        {/* Background Preview */}
                                        {item.category === 'bg' && (
                                            <div
                                                className="absolute inset-0 opacity-20 z-0"
                                                style={{ background: item.color }}
                                            />
                                        )}

                                        <div className="relative z-10 flex-1 flex flex-col items-center mb-3">
                                            <div className="text-5xl mb-3 drop-shadow-md transition-transform group-hover:scale-110 duration-300">
                                                {item.emoji}
                                            </div>
                                            <h3 className="font-black text-slate-900 text-center">{item.name}</h3>
                                            {item.description && (
                                                <p className="text-[10px] text-slate-500 font-medium text-center mt-1">{item.description}</p>
                                            )}
                                        </div>

                                        <div className="relative z-10">
                                            {isUnlocked ? (
                                                <div className="w-full py-2 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center gap-2 font-bold text-xs">
                                                    <Check size={14} strokeWidth={3} />
                                                    Sahipsin
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleBuyClick(item)}
                                                    disabled={!canAfford}
                                                    className={`
                                                        w-full py-2 rounded-xl flex items-center justify-center gap-2 font-bold text-xs transition-all active:scale-95
                                                        ${canAfford
                                                            ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20 hover:bg-slate-800'
                                                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'}
                                                    `}
                                                >
                                                    {canAfford ? <Zap size={12} className="fill-amber-400 text-amber-400" /> : <Lock size={12} />}
                                                    {price} Kredi
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Purchase Confirmation Modal */}
                {isConfirmOpen && selectedItem && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center p-6 bg-white/80 backdrop-blur-md animate-in fade-in duration-200">
                        <div className="w-full max-w-sm bg-white rounded-[32px] shadow-2xl border border-slate-100 p-6 transform scale-100 animate-in zoom-in-95 duration-200">
                            {purchaseState === 'idle' && (
                                <>
                                    <div className="w-20 h-20 mx-auto bg-indigo-50 rounded-full flex items-center justify-center text-4xl mb-4 shadow-inner">
                                        {selectedItem.emoji}
                                    </div>
                                    <h3 className="text-xl font-black text-center text-slate-900 mb-2">Satın Al?</h3>
                                    <p className="text-sm text-slate-500 text-center font-medium mb-6">
                                        <span className="text-slate-900 font-bold">{selectedItem.name}</span> eşyasını almak için <span className="text-amber-500 font-bold">{selectedItem.price} Kredi</span> harcayacaksın.
                                    </p>

                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => setIsConfirmOpen(false)}
                                            className="py-3 bg-slate-100 text-slate-500 rounded-2xl font-bold text-sm hover:bg-slate-200 transition-colors"
                                        >
                                            Vazgeç
                                        </button>
                                        <button
                                            onClick={confirmPurchase}
                                            className="py-3 bg-indigo-600 text-white rounded-2xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                                        >
                                            Satın Al
                                        </button>
                                    </div>
                                </>
                            )}

                            {purchaseState === 'success' && (
                                <div className="text-center py-4">
                                    <div className="w-20 h-20 mx-auto bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                                        <Check size={40} strokeWidth={4} />
                                    </div>
                                    <h3 className="text-xl font-black text-emerald-600 mb-1">Başarılı!</h3>
                                    <p className="text-sm text-slate-400 font-bold">Eşya envanterine eklendi.</p>
                                </div>
                            )}

                            {purchaseState === 'error' && (
                                <div className="text-center py-4">
                                    <div className="w-20 h-20 mx-auto bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                                        <AlertCircle size={40} />
                                    </div>
                                    <h3 className="text-xl font-black text-red-600 mb-1">Yetersiz Kredi</h3>
                                    <p className="text-sm text-slate-400 font-bold">Daha fazla puan toplamalısın!</p>
                                    <button
                                        onClick={() => setIsConfirmOpen(false)}
                                        className="mt-6 py-2 px-6 bg-slate-100 text-slate-600 rounded-xl font-bold text-xs"
                                    >
                                        Tamam
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
