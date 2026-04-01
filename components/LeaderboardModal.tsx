
import React, { useState, useEffect, useMemo } from 'react';
import { UserStats, AvatarConfig, DEFAULT_AVATAR } from '../types';
import { AvatarRenderer } from './ProfileModal';
import { BADGE_DEFINITIONS } from '../constants';
import { X, Trophy, Medal, Crown, TrendingUp, Flame, Star, ChevronUp, ChevronDown } from 'lucide-react';

interface LeaderboardEntry {
    id: string;
    name: string;
    xp: number;
    level: number;
    streak: number;
    avatar: AvatarConfig;
    isCurrentUser: boolean;
    badges: string[];
}

interface LeaderboardModalProps {
    isOpen: boolean;
    onClose: () => void;
    stats: UserStats;
    username: string;
}

// Generate realistic simulated players
const SIMULATED_PLAYERS: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
    { id: 's1', name: 'Zeynep K.', xp: 4850, level: 5, streak: 21, avatar: { baseId: 'face_star', hatId: 'hat_crown', glassesId: 'none', bgColor: 'linear-gradient(135deg, #f97316, #ec4899)', frameId: 'frame_gold' }, badges: ['first_hello', 'solver_25', 'solver_100', 'streak_week', 'session_starter'] },
    { id: 's2', name: 'Ahmet Y.', xp: 3720, level: 4, streak: 14, avatar: { baseId: 'face_cool', hatId: 'hat_graduation', glassesId: 'glasses_sun', bgColor: '#3b82f6', frameId: 'frame_silver' }, badges: ['first_hello', 'solver_25', 'vocab_hunter', 'session_starter'] },
    { id: 's3', name: 'Elif M.', xp: 3100, level: 4, streak: 9, avatar: { baseId: 'face_fox', hatId: 'none', glassesId: 'none', bgColor: '#10b981', frameId: 'frame_silver' }, badges: ['first_hello', 'solver_25', 'streak_week'] },
    { id: 's4', name: 'Burak S.', xp: 2450, level: 3, streak: 7, avatar: { baseId: 'face_nerd', hatId: 'hat_cap', glassesId: 'glasses_round', bgColor: '#6366f1', frameId: 'none' }, badges: ['first_hello', 'solver_25'] },
    { id: 's5', name: 'Selin T.', xp: 1980, level: 2, streak: 12, avatar: { baseId: 'face_cat', hatId: 'hat_party', glassesId: 'none', bgColor: 'linear-gradient(135deg, #06b6d4, #6366f1)', frameId: 'none' }, badges: ['first_hello', 'vocab_hunter'] },
    { id: 's6', name: 'Cem D.', xp: 1500, level: 2, streak: 5, avatar: { baseId: 'face_dog', hatId: 'none', glassesId: 'none', bgColor: '#f59e0b', frameId: 'none' }, badges: ['first_hello'] },
    { id: 's7', name: 'Deniz A.', xp: 1200, level: 2, streak: 3, avatar: { baseId: 'face_smile', hatId: 'none', glassesId: 'none', bgColor: '#f43f5e', frameId: 'none' }, badges: ['first_hello'] },
    { id: 's8', name: 'Merve Ö.', xp: 800, level: 1, streak: 4, avatar: { baseId: 'face_unicorn', hatId: 'none', glassesId: 'none', bgColor: 'linear-gradient(135deg, #ec4899, #8b5cf6)', frameId: 'none' }, badges: [] },
    { id: 's9', name: 'Can B.', xp: 500, level: 1, streak: 2, avatar: { baseId: 'face_lion', hatId: 'hat_cowboy', glassesId: 'none', bgColor: '#f97316', frameId: 'none' }, badges: [] },
    { id: 's10', name: 'Ayşe R.', xp: 250, level: 1, streak: 1, avatar: { baseId: 'face_smile', hatId: 'none', glassesId: 'none', bgColor: '#06b6d4', frameId: 'none' }, badges: [] },
];

const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown size={20} className="text-amber-400 fill-amber-400 drop-shadow-lg" />;
    if (rank === 2) return <Medal size={20} className="text-slate-400 fill-slate-300" />;
    if (rank === 3) return <Medal size={20} className="text-amber-600 fill-amber-700" />;
    return <span className="text-xs font-black text-slate-400">{rank}</span>;
};

const getPodiumColor = (rank: number) => {
    if (rank === 1) return 'from-amber-400 to-yellow-500';
    if (rank === 2) return 'from-slate-300 to-slate-400';
    if (rank === 3) return 'from-amber-600 to-amber-700';
    return 'from-slate-200 to-slate-300';
};

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
    isOpen, onClose, stats, username
}) => {
    const [activeFilter, setActiveFilter] = useState<'weekly' | 'allTime'>('weekly');

    const leaderboard = useMemo(() => {
        const currentUser: LeaderboardEntry = {
            id: 'me',
            name: username,
            xp: activeFilter === 'weekly' ? (stats.weeklyXP || 0) : stats.currentXP,
            level: stats.level,
            streak: stats.currentStreak,
            avatar: stats.avatarConfig || DEFAULT_AVATAR,
            isCurrentUser: true,
            badges: stats.badges,
        };

        const all: LeaderboardEntry[] = [
            ...SIMULATED_PLAYERS.map(p => ({
                ...p,
                isCurrentUser: false,
                xp: activeFilter === 'weekly' ? Math.round(p.xp * 0.15) : p.xp // Simulate weekly XP as 15% of total
            })),
            currentUser
        ];

        return all.sort((a, b) => b.xp - a.xp);
    }, [stats, username, activeFilter]);

    const userRank = leaderboard.findIndex(e => e.isCurrentUser) + 1;
    const top3 = leaderboard.slice(0, 3);
    const rest = leaderboard.slice(3);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md h-full max-h-[90vh] bg-[#F2F2F7] rounded-[32px] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">

                {/* Gradient Header */}
                <div className="relative bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 px-6 pt-5 pb-8 text-white overflow-hidden">
                    <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -ml-8 -mb-12"></div>

                    <div className="flex items-center justify-between relative z-10 mb-4">
                        <div>
                            <h2 className="text-2xl font-black tracking-tight">Liderlik Tablosu</h2>
                            <div className="text-purple-200 text-xs font-bold mt-1">Sıralaman: #{userRank}</div>
                        </div>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex p-1 bg-white/15 backdrop-blur-md rounded-xl relative z-10">
                        {(['weekly', 'allTime'] as const).map(f => (
                            <button
                                key={f}
                                onClick={() => setActiveFilter(f)}
                                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${activeFilter === f ? 'bg-white text-indigo-600 shadow-md' : 'text-white/70 hover:text-white'
                                    }`}
                            >
                                {f === 'weekly' ? 'Bu Hafta' : 'Tüm Zamanlar'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Podium */}
                <div className="px-6 -mt-4 mb-2 relative z-10">
                    <div className="flex items-end justify-center gap-3">
                        {/* 2nd Place */}
                        <div className="flex flex-col items-center flex-1 translate-y-2">
                            <div className="relative mb-2">
                                <AvatarRenderer config={top3[1]?.avatar || DEFAULT_AVATAR} size={48} showFrame={true} />
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-slate-300 flex items-center justify-center shadow-md">
                                    <span className="text-[10px] font-black text-white">2</span>
                                </div>
                            </div>
                            <div className="text-[11px] font-bold text-slate-700 truncate max-w-[70px]">{top3[1]?.name}</div>
                            <div className="text-[9px] font-black text-slate-400">{top3[1]?.xp} XP</div>
                            <div className={`w-full h-16 bg-gradient-to-t ${getPodiumColor(2)} rounded-t-2xl mt-2 shadow-inner`}></div>
                        </div>

                        {/* 1st Place */}
                        <div className="flex flex-col items-center flex-1">
                            <div className="animate-float mb-1">
                                <Crown size={24} className="text-amber-400 fill-amber-400 mx-auto drop-shadow-lg" />
                            </div>
                            <div className="relative mb-2">
                                <div className="ring-4 ring-amber-400/30 rounded-full">
                                    <AvatarRenderer config={top3[0]?.avatar || DEFAULT_AVATAR} size={56} showFrame={true} />
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-400 flex items-center justify-center shadow-md">
                                    <span className="text-[10px] font-black text-white">1</span>
                                </div>
                            </div>
                            <div className="text-xs font-bold text-slate-800 truncate max-w-[80px]">{top3[0]?.name}</div>
                            <div className="text-[10px] font-black text-amber-500">{top3[0]?.xp} XP</div>
                            <div className={`w-full h-24 bg-gradient-to-t ${getPodiumColor(1)} rounded-t-2xl mt-2 shadow-inner relative overflow-hidden`}>
                                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.3),transparent_60%)]"></div>
                            </div>
                        </div>

                        {/* 3rd Place */}
                        <div className="flex flex-col items-center flex-1 translate-y-4">
                            <div className="relative mb-2">
                                <AvatarRenderer config={top3[2]?.avatar || DEFAULT_AVATAR} size={44} showFrame={true} />
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-amber-600 flex items-center justify-center shadow-md">
                                    <span className="text-[10px] font-black text-white">3</span>
                                </div>
                            </div>
                            <div className="text-[11px] font-bold text-slate-700 truncate max-w-[70px]">{top3[2]?.name}</div>
                            <div className="text-[9px] font-black text-slate-400">{top3[2]?.xp} XP</div>
                            <div className={`w-full h-12 bg-gradient-to-t ${getPodiumColor(3)} rounded-t-2xl mt-2 shadow-inner`}></div>
                        </div>
                    </div>
                </div>

                {/* List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar px-4 pb-6 space-y-2">
                    {rest.map((entry, idx) => {
                        const rank = idx + 4;
                        return (
                            <div
                                key={entry.id}
                                className={`flex items-center gap-3 p-3 rounded-2xl transition-all ${entry.isCurrentUser
                                    ? 'bg-indigo-50 border-2 border-indigo-200 shadow-md shadow-indigo-100'
                                    : 'bg-white border border-slate-100 shadow-sm'
                                    }`}
                            >
                                <div className="w-8 text-center">
                                    {getRankIcon(rank)}
                                </div>
                                <AvatarRenderer config={entry.avatar || DEFAULT_AVATAR} size={36} showFrame={false} />
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-sm font-bold truncate ${entry.isCurrentUser ? 'text-indigo-700' : 'text-slate-800'}`}>
                                            {entry.name}
                                            {entry.isCurrentUser && <span className="text-[9px] ml-1.5 px-1.5 py-0.5 bg-indigo-500 text-white rounded-full font-black">SEN</span>}
                                        </span>
                                        {/* Badges Row */}
                                        {entry.badges && entry.badges.length > 0 && (
                                            <div className="flex flex-wrap gap-1 ml-2 -space-x-1">
                                                {entry.badges.map((badgeId, i) => {
                                                    const bDef = BADGE_DEFINITIONS.find(b => b.id === badgeId);
                                                    if (!bDef) return null;
                                                    return (
                                                        <div key={i} className="w-4 h-4 rounded-full bg-white border border-slate-100 flex items-center justify-center text-[10px] shadow-sm relative z-0 hover:z-10 hover:scale-125 transition-transform cursor-help" title={bDef.name}>
                                                            {bDef.emoji}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-0.5">
                                        <span className="text-[10px] text-slate-400 font-bold">Lv.{entry.level}</span>
                                        {entry.streak > 0 && (
                                            <span className="flex items-center gap-0.5 text-[10px] text-orange-400 font-bold">
                                                <Flame size={10} className="fill-current" /> {entry.streak}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className={`text-sm font-black ${entry.isCurrentUser ? 'text-indigo-600' : 'text-slate-700'}`}>{entry.xp.toLocaleString()}</div>
                                    <div className="text-[9px] font-bold text-slate-400 uppercase">XP</div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
