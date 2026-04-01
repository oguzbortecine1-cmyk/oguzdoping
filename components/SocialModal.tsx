import React, { useState, FC } from 'react';
import { UserStats, AvatarConfig, AvatarItem, AVATAR_BASES, AVATAR_HATS, AVATAR_GLASSES, AVATAR_BACKGROUNDS, AVATAR_FRAMES, DEFAULT_AVATAR } from '../types';
import { BADGE_DEFINITIONS } from '../constants';
import { X, Lock, Check, Sparkles, Star, Trophy, Zap, Crown, Edit3, ChevronRight, Medal, Calendar, Gift, Copy, ArrowRight, Flame, User } from 'lucide-react';
import { DailyStat } from '../types';

interface SocialModalProps {
    isOpen: boolean;
    onClose: () => void;
    stats: UserStats;
    username: string;
    onRedeemReferral?: (code: string) => boolean;
    referralCode?: string;
    initialTab?: TabCategory;
}

// --- FRAME STYLES ---
const getFrameStyle = (frameId: string): React.CSSProperties => {
    switch (frameId) {
        case 'frame_silver':
            return { boxShadow: '0 0 0 4px #c0c0c0, 0 0 15px rgba(192,192,192,0.5)' };
        case 'frame_gold':
            return { boxShadow: '0 0 0 4px #fbbf24, 0 0 20px rgba(251,191,36,0.5)' };
        case 'frame_diamond':
            return { boxShadow: '0 0 0 4px #67e8f9, 0 0 25px rgba(103,232,249,0.6), 0 0 50px rgba(103,232,249,0.2)' };
        case 'frame_fire':
            return { boxShadow: '0 0 0 3px #f97316, 0 0 20px rgba(249,115,22,0.6), 0 0 40px rgba(239,68,68,0.3)' };
        case 'frame_rainbow':
            return { boxShadow: '0 0 0 4px transparent', border: '4px solid transparent', backgroundClip: 'padding-box', outline: '4px solid', outlineColor: '#ec4899' };
        default:
            return {};
    }
};

// --- AVATAR RENDERER ---
export const AvatarRenderer: FC<{
    config: AvatarConfig;
    size?: number;
    showFrame?: boolean;
    className?: string;
}> = ({ config, size = 80, showFrame = true, className = '' }) => {
    const cfg = { ...DEFAULT_AVATAR, ...config };
    const base = AVATAR_BASES.find(b => b.id === cfg.baseId) || AVATAR_BASES[0];
    const hat = AVATAR_HATS.find(h => h.id === cfg.hatId);
    const glasses = AVATAR_GLASSES.find(g => g.id === cfg.glassesId);
    const bgItem = AVATAR_BACKGROUNDS.find(b => b.color === cfg.bgColor);
    const isGradient = cfg.bgColor.includes('gradient');
    const frameStyle = showFrame ? getFrameStyle(cfg.frameId) : {};
    const fontSize = size * 0.5;

    // Faces that already have glasses built-in — suppress glasses overlay
    const facesWithGlasses = ['face_cool', 'face_nerd'];
    const suppressGlasses = facesWithGlasses.includes(cfg.baseId);

    return (
        <div
            className={`relative rounded-full flex items-center justify-center overflow-hidden ${className}`}
            style={{
                width: size,
                height: size,
                background: cfg.bgColor,
                ...frameStyle,
            }}
        >
            {/* Base Face */}
            <span style={{ fontSize, lineHeight: 1, position: 'relative', zIndex: 2 }}>
                {base.emoji}
            </span>

            {/* Hat overlay — positioned above the face */}
            {hat && hat.id !== 'none' && (
                <span
                    style={{
                        position: 'absolute',
                        top: size * 0.05,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        fontSize: fontSize * 0.6,
                        zIndex: 3,
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))',
                        lineHeight: 1,
                    }}
                >
                    {hat.emoji}
                </span>
            )}

            {/* Glasses overlay — 2x bigger, suppressed for faces with built-in glasses */}
            {glasses && glasses.id !== 'none' && !suppressGlasses && (
                <span
                    style={{
                        position: 'absolute',
                        top: '42%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        fontSize: fontSize * 0.85,
                        zIndex: 4,
                        filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.2))',
                        lineHeight: 1,
                    }}
                >
                    {glasses.emoji}
                </span>
            )}

            {/* Shine effect */}
            <div
                className="absolute inset-0 rounded-full"
                style={{
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 50%)',
                    zIndex: 5,
                    pointerEvents: 'none',
                }}
            />
        </div>
    );
};

// --- CATEGORY TABS ---
type TabCategory = 'badges' | 'calendar' | 'invite';
const TABS: { id: TabCategory; label: string; icon: string }[] = [
    { id: 'badges', label: 'Rozetler', icon: '🏆' },
    { id: 'calendar', label: 'Takvim', icon: '📅' },
    { id: 'invite', label: 'Davet', icon: '🎁' },
];

const getItemsByCategory = (cat: TabCategory): AvatarItem[] => {
    switch (cat) {
        case 'base': return AVATAR_BASES;
        case 'hat': return AVATAR_HATS;
        case 'glasses': return AVATAR_GLASSES;
        case 'bg': return AVATAR_BACKGROUNDS;
        case 'frame': return AVATAR_FRAMES;
    }
};

// --- XP LEVEL HELPERS ---
const getLevelTitle = (level: number): string => {
    if (level >= 20) return 'Efsane';
    if (level >= 15) return 'Usta';
    if (level >= 10) return 'Uzman';
    if (level >= 7) return 'İleri';
    if (level >= 5) return 'Orta';
    if (level >= 3) return 'Başlangıç';
    return 'Çaylak';
};

const getLevelColor = (level: number): string => {
    if (level >= 15) return 'from-amber-400 to-orange-600';
    if (level >= 10) return 'from-purple-400 to-indigo-600';
    if (level >= 5) return 'from-cyan-400 to-blue-600';
    return 'from-emerald-400 to-teal-600';
};

// --- CALENDAR HELPER ---
const getCalendarDays = (year: number, month: number) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = Sunday
    // Adjust to Monday start (0 = Monday, 6 = Sunday)
    const startDay = firstDay === 0 ? 6 : firstDay - 1;

    const days = [];
    // Empty prefix
    for (let i = 0; i < startDay; i++) days.push(null);
    // Days
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
};

// --- MAIN COMPONENT ---
export const SocialModal: FC<SocialModalProps> = ({
    isOpen,
    onClose,
    stats,
    username,
    onRedeemReferral,
    referralCode,
    initialTab = 'calendar'
}) => {
    const [activeTab, setActiveTab] = useState<TabCategory>(initialTab);

    // Sync tab when opening
    React.useEffect(() => {
        if (isOpen) setActiveTab(initialTab);
    }, [isOpen, initialTab]);
    const [referralInput, setReferralInput] = useState('');
    const [referralStatus, setReferralStatus] = useState<'idle' | 'success' | 'error' | 'loading'>('idle');
    const [referralMsg, setReferralMsg] = useState('');

    if (!isOpen) return null;

    const xp = stats.currentXP;
    const level = stats.level;
    const xpForNextLevel = level * 1000;
    const xpProgress = ((xp % 1000) / 1000) * 100;

    const handleInviteRedeem = () => {
        if (!onRedeemReferral) return;
        if (referralInput.trim().length < 3) return;

        setReferralStatus('loading');
        // Simulate verify
        setTimeout(() => {
            const success = onRedeemReferral(referralInput.trim());
            if (success) {
                setReferralStatus('success');
                setReferralMsg('Tebrikler! 100 Kredi kazandın.');
                setReferralInput('');
            } else {
                setReferralStatus('error');
                setReferralMsg('Geçersiz veya kullanılmış kod.');
            }
        }, 800);
    };

    const copyReferralCode = () => {
        if (referralCode) {
            navigator.clipboard.writeText(referralCode);
            // Optionally show toast
        }
    };

    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const currentDay = today.getDate();
    const calendarDays = getCalendarDays(currentYear, currentMonth);
    const monthNames = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

    // Count unlocked items
    const totalItems = [...AVATAR_BASES, ...AVATAR_HATS, ...AVATAR_GLASSES, ...AVATAR_BACKGROUNDS, ...AVATAR_FRAMES].length;
    const unlockedItems = [...AVATAR_BASES, ...AVATAR_HATS, ...AVATAR_GLASSES, ...AVATAR_BACKGROUNDS, ...AVATAR_FRAMES].filter(i => i.requiredXP <= xp).length;

    return (
        <div className="fullscreen-modal flex items-center justify-center bg-black/20">
            <div className="w-full max-w-md h-full bg-white flex flex-col shadow-2xl relative">
                {/* Header */}
                <div className="relative z-10 px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-lg font-black text-slate-900 tracking-tight">Profilim</h2>
                    <button
                        onClick={onClose}
                        className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 transition-all active:scale-95"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto no-scrollbar">

                    {/* Profile Hero Card */}
                    <div className="mx-5 mt-5 rounded-[28px] overflow-hidden relative">
                        {/* Gradient Background */}
                        <div
                            className={`bg-gradient-to-br ${getLevelColor(level)} p-6 pb-8`}
                        >
                            {/* Decorative circles */}
                            <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -ml-8 -mb-8" />

                            <div className="relative z-10 flex flex-col items-center">
                                {/* Avatar with animation */}
                                <div className="relative mb-4">
                                    <div className="animate-float">
                                        <AvatarRenderer config={stats.avatarConfig || DEFAULT_AVATAR} size={120} showFrame={true} />
                                    </div>
                                    {/* Level Badge */}
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white px-3 py-1 rounded-full shadow-lg flex items-center gap-1">
                                        <Star size={12} className="text-amber-500 fill-current" />
                                        <span className="text-xs font-black text-slate-900">LV.{level}</span>
                                    </div>
                                </div>

                                {/* Username */}
                                <div className="flex items-center gap-2 mb-1">
                                    <h3 className="text-2xl font-black text-white drop-shadow-sm">{username}</h3>
                                </div>

                                <span className="text-white/70 text-xs font-bold uppercase tracking-wider mb-4">
                                    {getLevelTitle(level)}
                                </span>

                                {/* XP Progress */}
                                <div className="w-full max-w-[200px]">
                                    <div className="flex justify-between mb-1">
                                        <span className="text-[10px] font-bold text-white/60">{xp} XP</span>
                                        <span className="text-[10px] font-bold text-white/60">{xpForNextLevel} XP</span>
                                    </div>
                                    <div className="h-2 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                                        <div
                                            className="h-full bg-white rounded-full transition-all duration-500"
                                            style={{ width: `${xpProgress}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Stats Row */}
                    <div className="flex gap-3 px-5 mt-5">
                        <div className="flex-1 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                            <div className="w-8 h-8 rounded-xl bg-amber-50 flex items-center justify-center mb-2">
                                <Trophy size={16} className="text-amber-500" />
                            </div>
                            <div className="text-xl font-black text-slate-900">{stats.currentStreak}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Seri</div>
                        </div>
                        <div className="flex-1 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                            <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center mb-2">
                                <Check size={16} className="text-emerald-500" />
                            </div>
                            <div className="text-xl font-black text-slate-900">{stats.sessionsCompleted}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ders</div>
                        </div>
                        <div className="flex-1 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
                            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center mb-2">
                                <Sparkles size={16} className="text-purple-500" />
                            </div>
                            <div className="text-xl font-black text-slate-900">{unlockedItems}/{totalItems}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Açılan</div>
                        </div>
                    </div>

                    {/* Customization Section */}
                    <div className="px-5 mt-6">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-base font-bold text-slate-900">Sosyal ve Başarılar</h3>
                            <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 rounded-full">
                                <Zap size={12} className="text-amber-500" />
                                <span className="text-xs font-black text-amber-600">{xp} XP</span>
                            </div>
                        </div>

                        {/* Category Tabs */}
                        <div className="flex gap-1.5 mb-4 pb-1">
                            {TABS.map(tab => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-2xl text-[11px] font-bold transition-all active:scale-95 ${activeTab === tab.id
                                        ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20'
                                        : 'bg-slate-100 text-slate-500'
                                        }`}
                                >
                                    <span className="text-lg leading-none">{tab.icon}</span>
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Items Grid / Badges List */}
                        {activeTab === 'badges' ? (
                            <div className="space-y-3 pb-8">
                                {BADGE_DEFINITIONS.map(badge => {
                                    const isUnlocked = stats.badges.includes(badge.id);
                                    // Calculate progress
                                    let current = 0;
                                    if (badge.conditionType === 'totalMessages') current = stats.totalMessages;
                                    else if (badge.conditionType === 'vocabularyCount') current = stats.vocabularyCount;
                                    else if (badge.conditionType === 'sessionsCompleted') current = stats.sessionsCompleted;
                                    else if (badge.conditionType === 'storiesCompleted') current = stats.storiesCompleted;
                                    else if (badge.conditionType === 'currentStreak') current = stats.maxStreak; // Use maxStreak for badge calculation usually
                                    else if (badge.conditionType === 'totalGamePoints') current = stats.totalGamePoints;

                                    const progress = Math.min(100, Math.round((current / badge.threshold) * 100));

                                    return (
                                        <div key={badge.id} className={`bg-white border rounded-2xl p-4 flex items-center gap-4 ${isUnlocked ? 'border-amber-200 shadow-sm' : 'border-slate-100 grayscale opacity-80'}`}>
                                            <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl shadow-inner ${isUnlocked ? 'bg-amber-100' : 'bg-slate-100'}`}>
                                                {badge.emoji}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center justify-between mb-1">
                                                    <h4 className={`text-sm font-bold truncate ${isUnlocked ? 'text-slate-900' : 'text-slate-500'}`}>{badge.name}</h4>
                                                    {isUnlocked && <Medal size={14} className="text-amber-500 fill-amber-500" />}
                                                </div>
                                                <p className="text-xs text-slate-500 mb-2">{badge.description}</p>

                                                <div className="flex items-center gap-2">
                                                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full rounded-full ${isUnlocked ? 'bg-amber-400' : 'bg-slate-300'}`}
                                                            style={{ width: `${progress}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-[10px] font-bold text-slate-400 min-w-[30px] text-right">
                                                        {isUnlocked ? 'KAZANDIN' : `${current}/${badge.threshold}`}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : activeTab === 'calendar' ? (
                            <div className="pb-8">
                                <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                                    <div className="flex items-center justify-between mb-4">
                                        <h4 className="text-lg font-black text-slate-800">{monthNames[currentMonth]} {currentYear}</h4>
                                        <div className="flex items-center gap-1 bg-amber-50 px-3 py-1 rounded-full">
                                            <Flame size={14} className="text-amber-500 fill-amber-500" />
                                            <span className="text-xs font-bold text-amber-700">{stats.currentStreak} Gün Seri</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-7 gap-1 mb-2 text-center">
                                        {['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map(d => (
                                            <span key={d} className="text-[10px] font-bold text-slate-400 uppercase">{d}</span>
                                        ))}
                                    </div>
                                    <div className="grid grid-cols-7 gap-1.5">
                                        {calendarDays.map((day, idx) => {
                                            if (day === null) return <div key={`empty-${idx}`} />;

                                            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                            const hasActivity = stats.dailyActivity.some(d => d.date === dateStr);
                                            const isToday = day === currentDay;

                                            // Future days check might be needed if we don't rely only on dailyActivity
                                            const isFuture = day > currentDay && currentMonth === today.getMonth() && currentYear === today.getFullYear();

                                            return (
                                                <div
                                                    key={day}
                                                    className={`
                                                        aspect-square rounded-xl flex items-center justify-center text-xs font-bold relative
                                                        ${isToday ? 'border-2 border-indigo-500 text-indigo-700' : ''}
                                                        ${hasActivity
                                                            ? 'bg-emerald-500 text-white shadow-emerald-200 shadow-md'
                                                            : isFuture ? 'bg-slate-50 text-slate-300' : 'bg-slate-100 text-slate-400'}
                                                    `}
                                                >
                                                    {day}
                                                    {hasActivity && <Check size={10} className="absolute bottom-1 right-1 opacity-50" strokeWidth={3} />}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-4 flex flex-col gap-2">
                                        <div className="flex items-center gap-3 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
                                            <div className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm">
                                                <Zap size={16} className="text-amber-500 fill-amber-500" />
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-700">Toplam Aktivite</div>
                                                <div>{stats.dailyActivity.length} gün giriş yapıldı</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : activeTab === 'invite' ? (
                            <div className="pb-8 space-y-5">
                                {/* My Code Section */}
                                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 text-white relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
                                    <div className="relative z-10 flex flex-col items-center text-center">
                                        <h4 className="text-lg font-black mb-1">Arkadaşını Davet Et</h4>
                                        <p className="text-white/80 text-xs font-medium mb-4">Her arkadaşın için 100 Kredi kazan!</p>

                                        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 w-full flex items-center justify-between gap-3 mb-2 border border-white/20">
                                            <div className="flex flex-col items-start">
                                                <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">Davet Kodun</span>
                                                <span className="text-2xl font-black tracking-widest font-mono">{referralCode || '...'}</span>
                                            </div>
                                            <button
                                                onClick={copyReferralCode}
                                                className="w-10 h-10 rounded-xl bg-white text-indigo-600 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                                            >
                                                <Copy size={20} />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-2 text-[10px] font-bold bg-black/20 px-3 py-1 rounded-full">
                                            <User size={12} />
                                            <span>{stats.referralCount} Kişi Davet Ettin</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Redeem Code Section */}
                                <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
                                    <h4 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-2">
                                        <Gift size={16} className="text-pink-500" /> Kod Kullan
                                    </h4>

                                    {stats.redeemedReferral ? (
                                        <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl flex items-center gap-3 border border-emerald-100">
                                            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                                                <Check size={16} strokeWidth={3} />
                                            </div>
                                            <div className="text-xs font-bold">
                                                Tebrikler! Davet kodu ödülünü zaten aldın.
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={referralInput}
                                                    onChange={e => setReferralInput(e.target.value.toUpperCase())}
                                                    placeholder="L1NGU4..."
                                                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:font-normal"
                                                    disabled={referralStatus === 'loading' || referralStatus === 'success'}
                                                />
                                                <button
                                                    onClick={handleInviteRedeem}
                                                    disabled={referralInput.length < 3 || referralStatus === 'loading' || referralStatus === 'success'}
                                                    className="bg-indigo-600 text-white px-4 rounded-xl font-bold shadow-lg shadow-indigo-200 active:scale-95 transition-all disabled:opacity-50 disabled:shadow-none"
                                                >
                                                    {referralStatus === 'loading' ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <ArrowRight size={20} />}
                                                </button>
                                            </div>

                                            {referralStatus === 'success' && (
                                                <p className="text-xs font-bold text-emerald-500 flex items-center gap-1 animate-in slide-in-from-left-2">
                                                    <Check size={12} /> {referralMsg}
                                                </p>
                                            )}
                                            {referralStatus === 'error' && (
                                                <p className="text-xs font-bold text-red-500 flex items-center gap-1 animate-in slide-in-from-left-2">
                                                    <X size={12} /> {referralMsg}
                                                </p>
                                            )}

                                            <p className="text-[10px] text-slate-400 leading-relaxed">
                                                Arkadaşının davet kodunu girerek anında 100 Kredi kazanabilirsin. Bu ödül sadece bir kez alınabilir.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
};
