import React from 'react';
import { Trophy, Target, Clock, Zap, Home, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { QuizStats } from '../types/question';
import confetti from 'canvas-confetti';

interface ResultScreenProps {
    stats: QuizStats;
    category: string;
    onRetry: () => void;
    onHome: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
    stats,
    category,
    onRetry,
    onHome,
}) => {
    React.useEffect(() => {
        if (stats.accuracy >= 70) {
            const duration = 3000;
            const animationEnd = Date.now() + duration;
            const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
            function randomInRange(min: number, max: number) {
                return Math.random() * (max - min) + min;
            }
            const interval: any = setInterval(function () {
                const timeLeft = animationEnd - Date.now();
                if (timeLeft <= 0) return clearInterval(interval);
                const particleCount = 50 * (timeLeft / duration);
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
                confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
            }, 250);
        }
    }, [stats.accuracy]);

    const getGrade = () => {
        if (stats.accuracy >= 90) return { text: 'Mükemmel!', color: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-200', emoji: '🏆' };
        if (stats.accuracy >= 70) return { text: 'Harika!', color: 'text-cyan-600', bg: 'bg-cyan-50', ring: 'ring-cyan-200', emoji: '🎉' };
        if (stats.accuracy >= 50) return { text: 'İyi!', color: 'text-orange-600', bg: 'bg-orange-50', ring: 'ring-orange-200', emoji: '👍' };
        return { text: 'Tekrar Dene', color: 'text-red-600', bg: 'bg-red-50', ring: 'ring-red-200', emoji: '💪' };
    };

    const getCategoryLabel = (cat: string) => {
        const labels: Record<string, string> = {
            turkish: 'Türkçe', math: 'Matematik', science: 'Fen Bilimleri',
            social: 'Sosyal Bilgiler', religion: 'Din Kültürü', english: 'İngilizce'
        };
        return labels[cat] || cat;
    };

    const grade = getGrade();

    return (
        <div className="fullscreen-modal flex flex-col bg-white">
            <div className="flex-1 overflow-y-auto no-scrollbar px-6 py-8 flex flex-col items-center">
                {/* Grade Header */}
                <div className="text-center mb-8 animate-scale-in">
                    <div className="text-7xl mb-4">{grade.emoji}</div>
                    <h2 className={`text-3xl font-black ${grade.color} mb-1`}>{grade.text}</h2>
                    <p className="text-slate-400 text-sm font-semibold">{getCategoryLabel(category)} Quiz Tamamlandı</p>
                </div>

                {/* Circular Progress */}
                <div className="relative w-44 h-44 mb-8 animate-scale-in">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle cx="88" cy="88" r="78" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                        <circle
                            cx="88" cy="88" r="78"
                            stroke="url(#resultGrad)"
                            strokeWidth="12" fill="none"
                            strokeDasharray={`${(stats.accuracy / 100) * 490} 490`}
                            strokeLinecap="round"
                            className="transition-all duration-1000"
                        />
                        <defs>
                            <linearGradient id="resultGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#06B6D4" />
                                <stop offset="100%" stopColor="#9333EA" />
                            </linearGradient>
                        </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-black text-slate-900">{Math.round(stats.accuracy)}%</span>
                        <span className="text-xs font-bold text-slate-400 mt-0.5">Başarı</span>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-3 w-full max-w-sm mb-8">
                    <div className="bg-emerald-50 rounded-2xl p-4 text-center">
                        <CheckCircle2 className="text-emerald-500 mx-auto mb-1.5" size={22} />
                        <div className="text-2xl font-black text-emerald-700">{stats.correctAnswers}</div>
                        <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Doğru</div>
                    </div>
                    <div className="bg-red-50 rounded-2xl p-4 text-center">
                        <XCircle className="text-red-400 mx-auto mb-1.5" size={22} />
                        <div className="text-2xl font-black text-red-600">{stats.wrongAnswers}</div>
                        <div className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Yanlış</div>
                    </div>
                    <div className="bg-orange-50 rounded-2xl p-4 text-center">
                        <Clock className="text-orange-400 mx-auto mb-1.5" size={22} />
                        <div className="text-2xl font-black text-orange-600">{Math.round(stats.averageTime / 1000)}s</div>
                        <div className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">Ort. Süre</div>
                    </div>
                    <div className="bg-yellow-50 rounded-2xl p-4 text-center">
                        <Zap className="text-yellow-500 mx-auto mb-1.5" size={22} />
                        <div className="text-2xl font-black text-yellow-600">+{stats.xpEarned}</div>
                        <div className="text-[10px] font-bold text-yellow-500 uppercase tracking-wider">XP</div>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 bg-white border-t border-slate-100 safe-bottom">
                <div className="flex gap-3 max-w-sm mx-auto">
                    <button
                        onClick={onRetry}
                        className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all touch-btn flex items-center justify-center gap-2"
                    >
                        <RotateCcw size={18} />
                        Tekrar
                    </button>
                    <button
                        onClick={onHome}
                        className="flex-1 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-cyan-500/20 transition-all touch-btn flex items-center justify-center gap-2"
                    >
                        <Home size={18} />
                        Ana Sayfa
                    </button>
                </div>
            </div>
        </div>
    );
};
