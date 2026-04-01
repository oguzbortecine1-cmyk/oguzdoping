
import React, { useState, useRef, useMemo } from 'react';
import { UserStats, VocabularyItem, CustomWord, DailyStat, SessionRecord, AvatarConfig } from '../types';
import { BADGE_DEFINITIONS } from '../constants';
import { BookOpen, Activity, Trash2, X, Trophy, MessageSquare, Brain, Upload, FileText, PlayCircle, Filter, Sparkles, Zap, StopCircle, Download, Flame, Star, Hand, MessageCircle, Library, GraduationCap, Feather, Lock, TrendingUp, Calendar, PieChart, History, Clock, ChevronRight, BarChart3, Grip, Search, MoreHorizontal, Heart } from 'lucide-react';
import { categorizeWordsBatch } from '../services/geminiService';

interface DashboardModalProps {
    isOpen: boolean;
    onClose: () => void;
    stats: UserStats;
    sessions: SessionRecord[];
    vocabulary: VocabularyItem[];
    customWords: CustomWord[];
    initialTab?: 'sessions' | 'favorites';
    onDeleteVocab: (id: string) => void;
    onUploadWords: (words: CustomWord[]) => void;
    onUpdateWordList: (words: CustomWord[]) => void;
    onStartPractice: (words: CustomWord[]) => void;
    onResumeSession: (session: SessionRecord) => void;
    onUpdateAvatar: (config: AvatarConfig) => void;
    onUpdateUsername: (name: string) => void;
    onRedeemReferral: (code: string) => boolean;
    referralCode: string;
}

// ... Icon mapper ...

// ... ActivityChart ...

export const DashboardModal: React.FC<DashboardModalProps> = ({
    isOpen, onClose, stats, sessions = [], onResumeSession, initialTab = 'sessions', onDeleteVocab, onUploadWords, onUpdateWordList, onStartPractice, onUpdateAvatar, onUpdateUsername, onRedeemReferral, referralCode
}) => {
    const [activeTab, setActiveTab] = useState<'favorites' | 'sessions'>(initialTab);
    const [favorites, setFavorites] = useState<any[]>([]);

    // Sync initialTab when modal opens
    React.useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
            // Load favorites
            try {
                const saved = localStorage.getItem('lingua_favorites');
                if (saved) {
                    setFavorites(JSON.parse(saved));
                }
            } catch (e) {
                console.error("Failed to load favorites", e);
            }
        }
    }, [isOpen, initialTab]);

    const removeFavorite = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const newFavs = favorites.filter(q => q.id !== id);
        setFavorites(newFavs);
        localStorage.setItem('lingua_favorites', JSON.stringify(newFavs));
    };

    if (!isOpen) return null;

    const renderTabButton = (id: 'favorites' | 'sessions', label: string, Icon: any) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all whitespace-nowrap
                ${activeTab === id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
        >
            <Icon size={14} className={activeTab === id ? 'text-indigo-500' : ''} />
            {label}
        </button>
    );

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            {/* Mobile Simulator Container */}
            <div className="w-full max-w-md h-full max-h-[90vh] bg-[#F2F2F7] rounded-[32px] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">

                {/* Header */}
                <div className="px-5 py-4 bg-white/80 backdrop-blur-xl border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Profilim</h2>
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Seviye {stats.level} • {stats.currentXP} XP</div>
                    </div>
                    <button
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="px-4 py-3 bg-white border-b border-slate-100 overflow-x-auto no-scrollbar">
                    <div className="flex p-1 bg-slate-100 rounded-xl min-w-max gap-1">
                        {renderTabButton('sessions', 'Geçmiş', History)}
                        {renderTabButton('favorites', 'Favoriler', Heart)}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">

                    {/* SESSIONS TAB */}
                    {activeTab === 'sessions' && (
                        <div className="animate-in slide-in-from-right-4 duration-300">
                            {sessions.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                                    <History size={32} className="mb-2 opacity-50" />
                                    <span className="text-sm font-bold">Henüz ders kaydı yok.</span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {sessions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((session) => (
                                        <div key={session.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-full bg-pink-50 flex items-center justify-center text-pink-500">
                                                        <Activity size={16} />
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900">{new Date(session.date).toLocaleDateString('tr-TR')}</div>
                                                        <div className="text-[10px] text-slate-400">{Math.ceil(session.durationSeconds / 60)} dk</div>
                                                    </div>
                                                </div>
                                                {onResumeSession && (
                                                    <button onClick={() => onResumeSession(session)} className="px-3 py-1.5 bg-slate-900 text-white rounded-full text-[10px] font-bold">Devam Et</button>
                                                )}
                                            </div>
                                            <div className="text-xs text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-lg">
                                                {session.summary || "Özet bulunmuyor..."}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* FAVORITES TAB */}
                    {activeTab === 'favorites' && (
                        <div className="animate-in slide-in-from-right-4 duration-300 space-y-4">
                            {favorites.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-48 text-slate-400">
                                    <Star size={32} className="mb-2 opacity-50" />
                                    <span className="text-sm font-bold">Henüz favori soru yok.</span>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {favorites.map((item, idx) => (
                                        <div key={idx} className="bg-white rounded-[24px] shadow-sm border border-slate-100 overflow-hidden relative group">
                                            <button
                                                onClick={(e) => removeFavorite(item.id, e)}
                                                className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center text-red-500 shadow-sm hover:bg-red-50 transition-colors"
                                            >
                                                <Heart size={16} className="fill-current" />
                                            </button>

                                            <div className="h-1.5 w-full bg-slate-100"></div>
                                            <div className="p-5">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="px-2.5 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-500 uppercase">{item.title || 'SORU'}</div>
                                                </div>
                                                {item.questionImage && (
                                                    <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                                                        <img src={item.questionImage} alt="Soru" className="w-full h-auto max-h-[140px] object-contain" />
                                                    </div>
                                                )}
                                                <div className="text-sm text-slate-800 font-medium">
                                                    {item.questionText}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
};
