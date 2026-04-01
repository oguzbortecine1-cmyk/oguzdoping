import React, { useState, FC } from 'react';
import confetti from 'canvas-confetti';
import { UserStats, AvatarConfig, AvatarItem, AVATAR_BASES, AVATAR_HATS, AVATAR_GLASSES, AVATAR_BACKGROUNDS, AVATAR_FRAMES, DEFAULT_AVATAR } from '../types';
import { BADGE_DEFINITIONS } from '../constants';
import { X, Lock, Check, Sparkles, Star, Trophy, Zap, Crown, Edit3, ChevronRight, Medal, Calendar, Gift, Copy, ArrowRight, Flame, User } from 'lucide-react';
import { DailyStat } from '../types';

interface ProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    stats: UserStats;
    username: string;
    onUpdateAvatar: (config: AvatarConfig) => void;
    onUpdateUsername: (name: string) => void;
    onRedeemReferral?: (code: string) => boolean; // Returns success
    referralCode?: string;
    initialTab?: TabCategory;
}

// --- FRAME STYLES ---
const getFrameClass = (frameId: string): string => {
    switch (frameId) {
        case 'frame_silver': return ''; // Static style is fine
        case 'frame_gold': return 'animate-frame-gold';
        case 'frame_diamond': return 'animate-frame-diamond';
        case 'frame_emerald': return 'animate-frame-emerald';
        case 'frame_fire': return 'animate-frame-fire';
        case 'frame_neon': return 'animate-frame-neon';
        case 'frame_rainbow': return 'animate-frame-rainbow';
        case 'frame_legendary': return 'animate-frame-gold'; // Re-use gold pulse for now or add specific
        case 'frame_cyber': return 'animate-frame-cyber';
        case 'frame_angel': return 'animate-frame-diamond'; // Reuse diamond pulse
        case 'frame_demon': return 'animate-frame-fire'; // Reuse fire pulse
        case 'frame_nature': return 'animate-frame-emerald'; // Reuse emerald flow
        case 'frame_ice': return 'animate-frame-diamond'; // Reuse diamond pulse
        case 'frame_lightning': return 'animate-frame-gold'; // Reuse gold pulse
        case 'frame_royal': return 'animate-frame-royal';
        case 'frame_tech': return 'animate-frame-emerald'; // Reuse emerald flow
        default: return '';
    }
};

const getFrameStyle = (frameId: string): React.CSSProperties => {
    switch (frameId) {
        case 'frame_silver':
            return { boxShadow: '0 0 0 4px #c0c0c0, 0 0 15px rgba(192,192,192,0.5)' };
        case 'frame_gold':
            return { boxShadow: '0 0 0 4px #fbbf24' };
        case 'frame_diamond':
            return { boxShadow: '0 0 0 4px #67e8f9' };
        case 'frame_fire':
            return { boxShadow: '0 0 0 3px #f97316' };
        case 'frame_rainbow':
            return { border: '4px solid #ec4899' };
        case 'frame_emerald':
            return { boxShadow: '0 0 0 3px #10b981' };
        case 'frame_neon':
            return { boxShadow: '0 0 0 3px #d946ef' };
        case 'frame_legendary':
            return { boxShadow: '0 0 0 4px #fbbf24' };
        case 'frame_cyber':
            return { boxShadow: '0 0 0 3px #0ea5e9', border: '2px solid #0ea5e9' };
        case 'frame_angel':
            return { boxShadow: '0 0 0 4px #f8fafc' };
        case 'frame_demon':
            return { boxShadow: '0 0 0 4px #ef4444' };
        case 'frame_nature':
            return { boxShadow: '0 0 0 4px #65a30d' };
        case 'frame_ice':
            return { boxShadow: '0 0 0 4px #bae6fd' };
        case 'frame_lightning':
            return { boxShadow: '0 0 0 3px #eab308' };
        case 'frame_royal':
            return { boxShadow: '0 0 0 4px #7c3aed' };
        case 'frame_tech':
            return { boxShadow: '0 0 0 3px #14b8a6', border: '2px dashed #14b8a6' };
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

    // Get frame styles
    const frameStyle = showFrame ? getFrameStyle(cfg.frameId) : {};
    const frameClass = showFrame ? getFrameClass(cfg.frameId) : '';

    const fontSize = size * 0.5;

    // Faces that already have glasses built-in — suppress glasses overlay
    const facesWithGlasses = ['face_cool', 'face_nerd'];
    const suppressGlasses = facesWithGlasses.includes(cfg.baseId);

    return (
        <div
            className={`relative rounded-full flex items-center justify-center ${frameClass} ${className}`}
            style={{
                width: size,
                height: size,
                ...frameStyle,
            }}
        >
            {/* Inner Content with Overflow Hidden */}
            <div
                className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center"
                style={{ background: cfg.bgColor }}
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
                            ...glasses.style // Apply custom styles (filters, transforms)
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
        </div>
    );
};

// --- CATEGORY TABS ---
type TabCategory = 'base' | 'hat' | 'glasses' | 'bg' | 'frame';
const TABS: { id: TabCategory; label: string; icon: string }[] = [
    { id: 'base', label: 'Yüz', icon: '😊' },
    { id: 'hat', label: 'Şapka', icon: '🎩' },
    { id: 'glasses', label: 'Gözlük', icon: '👓' },
    { id: 'bg', label: 'Arkaplan', icon: '🎨' },
    { id: 'frame', label: 'Çerçeve', icon: '💎' },
];

const getItemsByCategory = (cat: TabCategory): AvatarItem[] => {
    switch (cat) {
        case 'base': return AVATAR_BASES;
        case 'hat': return AVATAR_HATS;
        case 'glasses': return AVATAR_GLASSES;
        case 'bg': return AVATAR_BACKGROUNDS;
        case 'frame': return AVATAR_FRAMES;
        default: return [];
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

// --- MAIN COMPONENT ---
export const ProfileModal: FC<ProfileModalProps> = ({
    isOpen,
    onClose,
    stats,
    username,
    onUpdateAvatar,
    onUpdateUsername,
    initialTab = 'base'
}) => {
    const [activeTab, setActiveTab] = useState<TabCategory>(initialTab);

    // Sync tab when opening
    React.useEffect(() => {
        if (isOpen && ['base', 'hat', 'glasses', 'bg', 'frame'].includes(initialTab)) {
            setActiveTab(initialTab);
        } else if (isOpen) {
            setActiveTab('base');
        }
    }, [isOpen, initialTab]);

    const [tempConfig, setTempConfig] = useState<AvatarConfig>(
        stats.avatarConfig || DEFAULT_AVATAR
    );
    const [isEditingName, setIsEditingName] = useState(false);
    const [tempName, setTempName] = useState(username);

    if (!isOpen) return null;

    const xp = stats.currentXP;
    const level = stats.level;
    const xpForNextLevel = level * 1000;
    const xpProgress = ((xp % 1000) / 1000) * 100;
    const items = getItemsByCategory(activeTab);

    const isSelected = (item: AvatarItem) => {
        switch (item.category) {
            case 'base': return tempConfig.baseId === item.id;
            case 'hat': return tempConfig.hatId === item.id;
            case 'glasses': return tempConfig.glassesId === item.id;
            case 'bg': return tempConfig.bgColor === (item.color || '');
            case 'frame': return tempConfig.frameId === item.id;
        }
    };

    const selectItem = (item: AvatarItem) => {
        const unlockedByXP = item.requiredXP <= xp;

        // ALWAYS PREVIEW: Update tempConfig for visual feedback
        const newConfig = { ...tempConfig };
        switch (item.category) {
            case 'base': newConfig.baseId = item.id; break;
            case 'hat': newConfig.hatId = item.id; break;
            case 'glasses': newConfig.glassesId = item.id; break;
            case 'bg': newConfig.bgColor = item.color || '#6366f1'; break;
            case 'frame': newConfig.frameId = item.id; break;
        }
        setTempConfig(newConfig);

        // Condition: Fully unlocked by XP -> Save immediately
        if (unlockedByXP) {
            onUpdateAvatar(newConfig);
            return;
        }

        // Condition: Locked -> Just preview (no save)
    };

    const handleSaveName = () => {
        if (tempName.trim().length > 0) {
            onUpdateUsername(tempName.trim());
        }
        setIsEditingName(false);
    };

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
                                        <AvatarRenderer config={tempConfig} size={120} showFrame={true} />
                                    </div>
                                    {/* Level Badge */}
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-white px-3 py-1 rounded-full shadow-lg flex items-center gap-1">
                                        <Star size={12} className="text-amber-500 fill-current" />
                                        <span className="text-xs font-black text-slate-900">LV.{level}</span>
                                    </div>
                                </div>

                                {/* Username */}
                                <div className="flex items-center gap-2 mb-1">
                                    {isEditingName ? (
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="text"
                                                value={tempName}
                                                onChange={e => setTempName(e.target.value)}
                                                onBlur={handleSaveName}
                                                onKeyDown={e => e.key === 'Enter' && handleSaveName()}
                                                autoFocus
                                                maxLength={20}
                                                className="bg-white/20 text-white text-center text-xl font-black px-3 py-1 rounded-xl outline-none placeholder-white/50 border border-white/30 backdrop-blur-sm"
                                                placeholder="İsmin..."
                                            />
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setIsEditingName(true)}
                                            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                                        >
                                            <h3 className="text-2xl font-black text-white drop-shadow-sm">{username}</h3>
                                            <Edit3 size={14} className="text-white/70" />
                                        </button>
                                    )}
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
                        <div className="px-5 mt-6 pb-6">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-base font-bold text-slate-900">Avatarını Özelleştir</h3>
                                <div className="flex items-center gap-1.5">
                                    <div className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 rounded-full">
                                        <Zap size={12} className="text-amber-500" />
                                        <span className="text-xs font-black text-amber-600">{xp} XP</span>
                                    </div>
                                    <div className="flex items-center gap-1 px-2.5 py-1 bg-yellow-50 rounded-full">
                                        <span className="text-xs">🪙</span>
                                        <span className="text-xs font-black text-yellow-600">{stats.credits}</span>
                                    </div>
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

                            {/* Avatar Items Grid */}
                            <div className="grid grid-cols-3 gap-3">
                                {items.map(item => {
                                    const unlockedByXP = item.requiredXP <= xp;
                                    const locked = !unlockedByXP;

                                    const selected = isSelected(item);
                                    const isBgItem = item.category === 'bg';

                                    return (
                                        <button
                                            key={item.id}
                                            onClick={() => selectItem(item)}
                                            // disabled={locked} // Allow clicking locked items for preview
                                            className={`relative aspect-square rounded-2xl flex flex-col items-center justify-center transition-all active:scale-95 border-2 ${selected
                                                ? 'border-indigo-500 bg-indigo-50 shadow-lg shadow-indigo-500/20 scale-105 z-10'
                                                : locked
                                                    ? 'border-slate-100 bg-slate-50 opacity-90'
                                                    : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-md'
                                                }`}
                                        >
                                            {/* Selection Indicator */}
                                            {selected && (
                                                <div className="absolute -top-2 -right-2 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center z-10 shadow-md border-2 border-white">
                                                    <Check size={12} className="text-white" strokeWidth={3} />
                                                </div>
                                            )}

                                            {/* Item Visual */}
                                            {isBgItem && item.color ? (
                                                <div
                                                    className="w-10 h-10 rounded-xl mb-1 shadow-inner border border-black/5"
                                                    style={{ background: item.color }}
                                                />
                                            ) : (
                                                <span
                                                    className="text-3xl mb-1 drop-shadow-sm transition-transform hover:scale-110"
                                                    style={item.style} // Apply custom styles for preview grid too
                                                >
                                                    {item.emoji}
                                                </span>
                                            )}

                                            <span className="text-[9px] font-bold text-slate-500 leading-tight text-center px-1 truncate w-full">
                                                {item.name}
                                            </span>

                                            {/* Lock Overlay */}
                                            {locked && (
                                                <div className="absolute inset-0 rounded-2xl bg-white/50 backdrop-blur-[1px] flex flex-col items-center justify-center border border-slate-100">
                                                    <Lock size={12} className="text-slate-400 mb-0.5" />
                                                    <span className="text-[9px] font-black text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-full shadow-sm">
                                                        {item.requiredXP.toLocaleString()} XP
                                                    </span>
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>


            </div>
        </div>
    );
};
