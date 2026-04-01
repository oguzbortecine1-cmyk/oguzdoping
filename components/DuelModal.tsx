
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserStats, AvatarConfig, DEFAULT_AVATAR } from '../types';
import { AvatarRenderer } from './ProfileModal';
import { Question } from '../types/question';
import QuestionService from '../services/questionService';
import { X, Swords, Zap, Trophy, Timer, RotateCcw, Home, Crown, Shield, Target, Check } from 'lucide-react';

interface DuelModalProps {
    isOpen: boolean;
    onClose: () => void;
    onXPEarned: (xp: number) => void;
    stats: UserStats;
    username: string;
}

type DuelPhase = 'lobby' | 'searching' | 'battle' | 'result';

interface DuelQuestion {
    question: Question;
    userAnswer: number | null;
    opponentAnswer: number | null;
    isUserCorrect: boolean | null;
    isOpponentCorrect: boolean | null;
}

const OPPONENT_NAMES = ['Zeynep K.', 'Ahmet Y.', 'Elif M.', 'Burak S.', 'Selin T.', 'Cem D.', 'Deniz A.', 'Merve Ö.'];
const OPPONENT_AVATARS: AvatarConfig[] = [
    { baseId: 'face_star', hatId: 'hat_crown', glassesId: 'none', bgColor: 'linear-gradient(135deg, #f97316, #ec4899)', frameId: 'frame_gold' },
    { baseId: 'face_cool', hatId: 'hat_graduation', glassesId: 'glasses_sun', bgColor: '#3b82f6', frameId: 'frame_silver' },
    { baseId: 'face_fox', hatId: 'none', glassesId: 'none', bgColor: '#10b981', frameId: 'frame_silver' },
    { baseId: 'face_nerd', hatId: 'hat_cap', glassesId: 'glasses_round', bgColor: '#6366f1', frameId: 'none' },
    { baseId: 'face_cat', hatId: 'hat_party', glassesId: 'none', bgColor: 'linear-gradient(135deg, #06b6d4, #6366f1)', frameId: 'none' },
    { baseId: 'face_dog', hatId: 'none', glassesId: 'none', bgColor: '#f59e0b', frameId: 'none' },
    { baseId: 'face_lion', hatId: 'hat_cowboy', glassesId: 'none', bgColor: '#f97316', frameId: 'none' },
    { baseId: 'face_unicorn', hatId: 'none', glassesId: 'none', bgColor: 'linear-gradient(135deg, #ec4899, #8b5cf6)', frameId: 'none' },
];
const QUESTIONS_PER_DUEL = 5;
const TIME_PER_QUESTION = 40;

const RichTextRenderer: React.FC<{ text?: string }> = ({ text }) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*|__.*?__|(?<!_)(?<!\*)_[^_]+?_(?!_))/g);
    return (
        <div className="question-text text-sm leading-relaxed text-slate-800 font-medium">
            {parts.map((part, i) => {
                if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-extrabold text-slate-900">{part.slice(2, -2)}</strong>;
                if ((part.startsWith('__') && part.endsWith('__')) || (part.startsWith('_') && part.endsWith('_'))) {
                    const content = part.startsWith('__') ? part.slice(2, -2) : part.slice(1, -1);
                    return <u key={i} className="decoration-teal-500 decoration-[3px] underline-offset-4 font-bold">{content}</u>;
                }
                return part;
            })}
        </div>
    );
};

export const DuelModal: React.FC<DuelModalProps> = ({ isOpen, onClose, onXPEarned, stats, username }) => {
    const [phase, setPhase] = useState<DuelPhase>('lobby');
    const [questions, setQuestions] = useState<DuelQuestion[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
    const [userScore, setUserScore] = useState(0);
    const [opponentScore, setOpponentScore] = useState(0);
    const [opponentName, setOpponentName] = useState('');
    const [opponentAvatar, setOpponentAvatar] = useState<AvatarConfig>(DEFAULT_AVATAR);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [showFeedback, setShowFeedback] = useState(false);
    const [searchDots, setSearchDots] = useState('');
    const timerRef = useRef<any>(null);
    const feedbackTimeoutRef = useRef<any>(null);

    const userAvatar = stats.avatarConfig || DEFAULT_AVATAR;

    // Cleanup all timers
    const clearAllTimers = useCallback(() => {
        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        if (feedbackTimeoutRef.current) {
            clearTimeout(feedbackTimeoutRef.current);
            feedbackTimeoutRef.current = null;
        }
    }, []);

    // Handle close properly
    const handleClose = useCallback(() => {
        clearAllTimers();
        onClose();
    }, [clearAllTimers, onClose]);

    // Searching animation
    useEffect(() => {
        if (phase !== 'searching') return;
        const interval = setInterval(() => {
            setSearchDots(prev => prev.length >= 3 ? '' : prev + '.');
        }, 500);

        const timeout = setTimeout(() => {
            const idx = Math.floor(Math.random() * OPPONENT_NAMES.length);
            setOpponentName(OPPONENT_NAMES[idx]);
            setOpponentAvatar(OPPONENT_AVATARS[idx]);
            loadQuestions();
            setPhase('battle');
        }, 2500);

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, [phase]);

    // Timer
    useEffect(() => {
        if (phase !== 'battle' || showFeedback) return;

        setTimeLeft(TIME_PER_QUESTION);
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    timerRef.current = null;
                    handleAnswer(-1);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [currentIndex, phase, showFeedback]);

    const loadQuestions = () => {
        const categories: Question['category'][] = ['turkish', 'science', 'social', 'religion'];
        const allQ: Question[] = [];

        categories.forEach(cat => {
            const qs = QuestionService.getQuestionsByCategory(cat, 3);
            allQ.push(...qs);
        });

        const shuffled = allQ.sort(() => 0.5 - Math.random()).slice(0, QUESTIONS_PER_DUEL);

        setQuestions(shuffled.map(q => ({
            question: q,
            userAnswer: null,
            opponentAnswer: null,
            isUserCorrect: null,
            isOpponentCorrect: null,
        })));
    };

    const handleAnswer = useCallback((optionIndex: number) => {
        if (showFeedback || selectedOption !== null) return;

        if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        const current = questions[currentIndex];
        if (!current) return;

        const correctIdx = current.question.correctOption;
        const isCorrect = optionIndex === correctIdx;

        const opponentCorrect = Math.random() < 0.6;
        const opponentChoice = opponentCorrect ? correctIdx : ((correctIdx + 1 + Math.floor(Math.random() * 3)) % (current.question.options?.length || 4));

        setSelectedOption(optionIndex);
        setShowFeedback(true);

        const newQuestions = [...questions];
        newQuestions[currentIndex] = {
            ...current,
            userAnswer: optionIndex,
            opponentAnswer: opponentChoice,
            isUserCorrect: isCorrect,
            isOpponentCorrect: opponentCorrect,
        };
        setQuestions(newQuestions);

        if (isCorrect) setUserScore(prev => prev + 1);
        if (opponentCorrect) setOpponentScore(prev => prev + 1);

        feedbackTimeoutRef.current = setTimeout(() => {
            setShowFeedback(false);
            setSelectedOption(null);
            if (currentIndex + 1 >= QUESTIONS_PER_DUEL) {
                setPhase('result');
            } else {
                setCurrentIndex(prev => prev + 1);
            }
        }, 1800);
    }, [currentIndex, questions, showFeedback, selectedOption]);

    const handleStartSearch = () => {
        setPhase('searching');
        setUserScore(0);
        setOpponentScore(0);
        setCurrentIndex(0);
        setSelectedOption(null);
        setShowFeedback(false);
        setQuestions([]);
    };

    const handlePlayAgain = () => {
        clearAllTimers();
        setPhase('lobby');
    };

    const handleFinish = () => {
        const won = userScore > opponentScore;
        const tie = userScore === opponentScore;
        const xp = won ? 100 : tie ? 50 : 25;
        onXPEarned(xp);
        handleClose();
    };

    const resetState = () => {
        clearAllTimers();
        setPhase('lobby');
        setQuestions([]);
        setCurrentIndex(0);
        setTimeLeft(TIME_PER_QUESTION);
        setUserScore(0);
        setOpponentScore(0);
        setSelectedOption(null);
        setShowFeedback(false);
    };

    useEffect(() => {
        if (!isOpen) resetState();
    }, [isOpen]);

    if (!isOpen) return null;

    const won = userScore > opponentScore;
    const tie = userScore === opponentScore;

    // --- LOBBY (Full Screen Mobile) ---
    if (phase === 'lobby') {
        return (
            <div className="fixed inset-0 z-[70] flex justify-center bg-[#FAFAFA]">
                <div className="w-full max-w-md h-full bg-white flex flex-col shadow-2xl relative overflow-hidden">
                    {/* Gradient Header */}
                    <div className="relative bg-gradient-to-br from-red-500 via-orange-500 to-amber-500 px-6 pt-5 pb-12 text-white overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
                        <div className="absolute bottom-0 left-0 w-36 h-36 bg-white/5 rounded-full blur-2xl -ml-12 -mb-16"></div>

                        {/* Close Button */}
                        <div className="flex items-center justify-between relative z-10 mb-6">
                            <button onClick={handleClose} className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white active:scale-90 transition-transform">
                                <X size={20} />
                            </button>
                            <div className="px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm">
                                <span className="text-xs font-black text-white/90">⚔️ DÜELLO</span>
                            </div>
                        </div>

                        {/* Hero Section */}
                        <div className="relative z-10 text-center">
                            <div className="w-24 h-24 mx-auto mb-4 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-2xl border border-white/20">
                                <Swords size={44} className="text-white drop-shadow-lg" />
                            </div>
                            <h2 className="text-3xl font-black tracking-tight mb-1">Düello Modu</h2>
                            <p className="text-orange-100 text-sm font-medium">Bilgini rakibine karşı test et!</p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto no-scrollbar px-6 -mt-6 relative z-10 pb-6">
                        {/* VS Preview */}
                        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 mb-4">
                            <div className="flex items-center justify-around mb-5">
                                <div className="flex flex-col items-center">
                                    <div className="relative mb-2">
                                        <div className="ring-3 ring-indigo-200 rounded-full">
                                            <AvatarRenderer config={userAvatar} size={56} showFrame={true} />
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-slate-700">{username}</span>
                                    <span className="text-[9px] font-black text-indigo-500 uppercase">SEN</span>
                                </div>

                                <div className="flex flex-col items-center gap-1">
                                    <div className="text-2xl font-black text-slate-200">VS</div>
                                    <Swords size={20} className="text-orange-400" />
                                </div>

                                <div className="flex flex-col items-center">
                                    <div className="relative mb-2">
                                        <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center">
                                            <span className="text-2xl">❓</span>
                                        </div>
                                    </div>
                                    <span className="text-xs font-bold text-slate-400">Rakip</span>
                                    <span className="text-[9px] font-black text-slate-300 uppercase">Aranıyor</span>
                                </div>
                            </div>
                        </div>

                        {/* Info Cards */}
                        <div className="bg-white rounded-3xl shadow-lg border border-slate-100 p-5 space-y-4 mb-4">
                            <div className="flex items-center gap-4">
                                <div className="w-11 h-11 rounded-2xl bg-red-50 flex items-center justify-center text-red-500 flex-shrink-0">
                                    <Target size={20} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-900">5 Soru, 40 Saniye</div>
                                    <div className="text-[10px] text-slate-400">Her soru için süren sınırlı</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-11 h-11 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500 flex-shrink-0">
                                    <Zap size={20} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-900">Karma Dersler</div>
                                    <div className="text-[10px] text-slate-400">Türkçe, Fen, Sosyal, Din</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 flex-shrink-0">
                                    <Trophy size={20} />
                                </div>
                                <div>
                                    <div className="text-sm font-bold text-slate-900">Kazan = 100 XP</div>
                                    <div className="text-[10px] text-slate-400">Berabere 50 XP, Kaybet 25 XP</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom CTA */}
                    <div className="px-6 pb-6 pt-2 bg-gradient-to-t from-white via-white to-transparent">
                        <button
                            onClick={handleStartSearch}
                            className="w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-4.5 rounded-2xl font-bold text-lg shadow-xl shadow-red-500/25 active:scale-[0.97] transition-transform flex items-center justify-center gap-3"
                        >
                            <Swords size={22} /> Rakip Bul
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // --- SEARCHING (Full Screen Mobile) ---
    if (phase === 'searching') {
        return (
            <div className="fixed inset-0 z-[70] flex justify-center bg-[#FAFAFA]">
                <div className="w-full max-w-md h-full bg-white flex flex-col items-center justify-center shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-orange-100/50 rounded-full blur-3xl -mr-32 -mt-32"></div>
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-red-100/50 rounded-full blur-3xl -ml-24 -mb-24"></div>

                    <button onClick={handleClose} className="absolute top-5 left-5 w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 active:scale-90 transition-transform z-10">
                        <X size={20} />
                    </button>

                    <div className="relative z-10 text-center px-10">
                        {/* VS Avatars */}
                        <div className="flex items-center justify-center gap-6 mb-8">
                            <div className="relative">
                                <div className="ring-4 ring-indigo-200 rounded-full">
                                    <AvatarRenderer config={userAvatar} size={64} showFrame={true} />
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center">
                                    <span className="text-[8px] font-black text-white">SEN</span>
                                </div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center animate-pulse shadow-lg shadow-red-500/30">
                                <Swords size={20} className="text-white" />
                            </div>
                            <div className="relative">
                                <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center animate-pulse">
                                    <span className="text-2xl">❓</span>
                                </div>
                            </div>
                        </div>

                        <h3 className="text-2xl font-black text-slate-900 mb-2">Rakip Aranıyor{searchDots}</h3>
                        <p className="text-slate-400 text-sm font-medium">Uygun bir rakip bulunuyor...</p>

                        <div className="mt-8 flex justify-center">
                            <div className="flex gap-2">
                                {[0, 1, 2].map(i => (
                                    <div key={i} className="w-3 h-3 rounded-full bg-orange-400" style={{
                                        animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`
                                    }}></div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- BATTLE (Already full screen) ---
    if (phase === 'battle' && questions[currentIndex]) {
        const current = questions[currentIndex].question;
        const correctIdx = current.correctOption;
        const timerPercent = (timeLeft / TIME_PER_QUESTION) * 100;
        const timerColor = timeLeft <= 10 ? 'bg-red-500' : timeLeft <= 20 ? 'bg-amber-500' : 'bg-emerald-500';

        return (
            <div className="fixed inset-0 z-[70] flex justify-center bg-[#FAFAFA]">
                <div className="w-full max-w-md h-full bg-white flex flex-col shadow-2xl relative overflow-hidden">
                    {/* Battle Header */}
                    <div className="bg-white px-5 pt-4 pb-3 shadow-sm border-b border-slate-100">
                        <div className="flex items-center justify-between mb-3">
                            <button onClick={handleClose} className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 active:scale-90 transition-transform">
                                <X size={18} />
                            </button>
                            <div className="text-xs font-black text-slate-400 uppercase">Soru {currentIndex + 1}/{QUESTIONS_PER_DUEL}</div>
                            <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-black text-white ${timeLeft <= 10 ? 'bg-red-500 animate-pulse' : 'bg-slate-700'}`}>
                                <Timer size={12} /> {timeLeft}s
                            </div>
                        </div>

                        {/* Timer Bar */}
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className={`h-full ${timerColor} rounded-full transition-all duration-1000 ease-linear`} style={{ width: `${timerPercent}%` }}></div>
                        </div>

                        {/* Score with Avatars */}
                        <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-2">
                                <AvatarRenderer config={userAvatar} size={36} showFrame={false} />
                                <div>
                                    <div className="text-[10px] text-slate-400 font-bold">Sen</div>
                                    <div className="text-lg font-black text-indigo-600">{userScore}</div>
                                </div>
                            </div>
                            <div className="px-3 py-1 rounded-xl bg-slate-50">
                                <span className="text-sm font-black text-slate-300">VS</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="text-right">
                                    <div className="text-[10px] text-slate-400 font-bold">{opponentName}</div>
                                    <div className="text-lg font-black text-red-500">{opponentScore}</div>
                                </div>
                                <AvatarRenderer config={opponentAvatar} size={36} showFrame={false} />
                            </div>
                        </div>
                    </div>

                    {/* Question Area */}
                    <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-5 space-y-4 bg-[#FAFAFA]">
                        {/* Question Text + Image */}
                        {(current.text || current.image) && (
                            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
                                {current.image && (
                                    <div className="mb-3 flex justify-center">
                                        <img
                                            src={current.image}
                                            alt="Soru görseli"
                                            className="max-w-full rounded-xl border border-slate-100"
                                            style={{ maxHeight: 220, objectFit: 'contain' }}
                                            onError={(e) => {
                                                (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                                            }}
                                        />
                                    </div>
                                )}
                                {current.text && (
                                    <RichTextRenderer text={current.text} />
                                )}
                            </div>
                        )}

                        {/* Options */}
                        <div className="space-y-3">
                            {(current.options || []).map((opt, idx) => {
                                let btnClass = 'bg-white border-2 border-slate-200 text-slate-700';
                                if (showFeedback) {
                                    if (idx === correctIdx) {
                                        btnClass = 'bg-emerald-50 border-2 border-emerald-400 text-emerald-700';
                                    } else if (idx === selectedOption && idx !== correctIdx) {
                                        btnClass = 'bg-red-50 border-2 border-red-400 text-red-700';
                                    } else {
                                        btnClass = 'bg-slate-50 border-2 border-slate-100 text-slate-400 opacity-50';
                                    }
                                } else if (idx === selectedOption) {
                                    btnClass = 'bg-indigo-50 border-2 border-indigo-400 text-indigo-700';
                                }

                                return (
                                    <button
                                        key={idx}
                                        onClick={() => handleAnswer(idx)}
                                        disabled={showFeedback}
                                        className={`w-full flex items-center gap-3 p-4 rounded-2xl font-semibold text-sm transition-all active:scale-[0.98] ${btnClass}`}
                                    >
                                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black flex-shrink-0 ${showFeedback && idx === correctIdx
                                            ? 'bg-emerald-500 text-white'
                                            : showFeedback && idx === selectedOption && idx !== correctIdx
                                                ? 'bg-red-500 text-white'
                                                : 'bg-slate-100 text-slate-500'
                                            }`}>
                                            {showFeedback && idx === correctIdx ? <Check size={14} /> : String.fromCharCode(65 + idx)}
                                        </div>
                                        <span className="text-left flex-1">{opt}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Feedback */}
                        {showFeedback && (
                            <div className="flex items-center justify-between gap-3">
                                <div className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold ${selectedOption === correctIdx ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                                    {selectedOption === correctIdx ? '✅ Doğru!' : '❌ Yanlış!'}
                                </div>
                                <div className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold ${questions[currentIndex].isOpponentCorrect ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                    <AvatarRenderer config={opponentAvatar} size={20} showFrame={false} />
                                    {questions[currentIndex].isOpponentCorrect ? 'Doğru' : 'Yanlış'}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    // --- RESULT (Full Screen Mobile) ---
    if (phase === 'result') {
        const xpEarned = won ? 100 : tie ? 50 : 25;

        return (
            <div className="fixed inset-0 z-[70] flex justify-center bg-[#FAFAFA]">
                <div className="w-full max-w-md h-full bg-white flex flex-col shadow-2xl relative overflow-hidden">
                    {/* Result Header */}
                    <div className={`relative px-6 pt-8 pb-12 text-white text-center overflow-hidden ${won ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-red-500' : tie ? 'bg-gradient-to-br from-slate-500 to-slate-700' : 'bg-gradient-to-br from-slate-600 to-slate-800'
                        }`}>
                        <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
                        <div className="absolute bottom-0 left-0 w-36 h-36 bg-white/5 rounded-full blur-2xl -ml-12 -mb-16"></div>

                        <div className="relative z-10">
                            {won ? (
                                <>
                                    <div className="animate-float"><Crown size={52} className="mx-auto text-white drop-shadow-lg mb-4" /></div>
                                    <h2 className="text-3xl font-black">Zafer! 🎉</h2>
                                    <p className="text-orange-100 text-sm mt-2 mb-1">Rakibini alt ettin!</p>
                                </>
                            ) : tie ? (
                                <>
                                    <Shield size={52} className="mx-auto text-white drop-shadow-lg mb-4" />
                                    <h2 className="text-3xl font-black">Berabere! 🤝</h2>
                                    <p className="text-slate-200 text-sm mt-2 mb-1">Güçlü bir mücadele oldu!</p>
                                </>
                            ) : (
                                <>
                                    <Shield size={52} className="mx-auto text-white drop-shadow-lg mb-4" />
                                    <h2 className="text-3xl font-black">Yenildin 😤</h2>
                                    <p className="text-slate-300 text-sm mt-2 mb-1">Bir dahaki sefere daha güçlü dönersin!</p>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Result Content */}
                    <div className="flex-1 overflow-y-auto no-scrollbar px-6 -mt-6 relative z-10 pb-4">
                        {/* Scores with Avatars */}
                        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 mb-4">
                            <div className="flex items-center justify-around mb-5">
                                <div className="text-center">
                                    <div className="mb-2">
                                        <div className="ring-3 ring-indigo-200 rounded-full inline-block">
                                            <AvatarRenderer config={userAvatar} size={56} showFrame={true} />
                                        </div>
                                    </div>
                                    <div className="text-xs font-bold text-slate-500">{username}</div>
                                    <div className="text-3xl font-black text-indigo-600">{userScore}</div>
                                </div>
                                <div className="text-2xl font-black text-slate-200">VS</div>
                                <div className="text-center">
                                    <div className="mb-2">
                                        <div className="ring-3 ring-red-200 rounded-full inline-block">
                                            <AvatarRenderer config={opponentAvatar} size={56} showFrame={true} />
                                        </div>
                                    </div>
                                    <div className="text-xs font-bold text-slate-500">{opponentName}</div>
                                    <div className="text-3xl font-black text-red-500">{opponentScore}</div>
                                </div>
                            </div>

                            <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-4 flex items-center justify-center gap-3 border border-amber-100">
                                <Zap size={22} className="text-amber-500" />
                                <span className="text-xl font-black text-amber-600">+{xpEarned} XP</span>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="px-6 pb-6 pt-2 space-y-3 bg-gradient-to-t from-white via-white to-transparent">
                        <button
                            onClick={handlePlayAgain}
                            className="w-full bg-gradient-to-r from-red-500 to-orange-500 text-white py-4 rounded-2xl font-bold text-base shadow-lg shadow-red-500/20 active:scale-95 transition-transform flex items-center justify-center gap-2"
                        >
                            <RotateCcw size={18} /> Tekrar Oyna
                        </button>
                        <button
                            onClick={handleFinish}
                            className="w-full bg-slate-100 text-slate-600 py-3.5 rounded-2xl font-bold text-sm active:scale-95 transition-transform flex items-center justify-center gap-2"
                        >
                            <Home size={16} /> Ana Sayfaya Dön
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};
