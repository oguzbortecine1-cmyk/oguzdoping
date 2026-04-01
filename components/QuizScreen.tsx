import React, { useState } from 'react';
import { X, CheckCircle2, XCircle, ChevronRight, BookOpen } from 'lucide-react';
import { Question, QuizProgress, QuizStats } from '../types/question';
import confetti from 'canvas-confetti';

interface QuizScreenProps {
    questions: Question[];
    category: string;
    onClose: () => void;
    onComplete: (stats: QuizStats) => void;
}

export const QuizScreen: React.FC<QuizScreenProps> = ({
    questions,
    category,
    onClose,
    onComplete,
}) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [progress, setProgress] = useState<QuizProgress[]>([]);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [showFeedback, setShowFeedback] = useState(false);
    const [startTime] = useState(Date.now());
    const [questionStartTime, setQuestionStartTime] = useState(Date.now());

    const currentQuestion = questions[currentIndex];
    const isLastQuestion = currentIndex === questions.length - 1;
    const correctSoFar = progress.filter(p => p.isCorrect).length;
    const wrongSoFar = progress.filter(p => !p.isCorrect).length;

    const handleOptionSelect = (optionIndex: number) => {
        if (showFeedback) return;
        setSelectedOption(optionIndex);

        // Auto-submit on select
        const isCorrect = optionIndex === currentQuestion.correctOption;
        const timeSpent = Date.now() - questionStartTime;

        const newProgress: QuizProgress = {
            questionId: currentQuestion.id,
            isCorrect,
            timeSpent,
            selectedOption: optionIndex,
            timestamp: Date.now(),
        };

        setProgress(prev => [...prev, newProgress]);
        setShowFeedback(true);

        if (isCorrect) {
            confetti({
                particleCount: 80,
                spread: 60,
                origin: { y: 0.7 },
            });
        }
    };

    const handleNext = () => {
        if (isLastQuestion) {
            const allProgress = [...progress];
            const correctCount = allProgress.filter(p => p.isCorrect).length;
            const totalTime = allProgress.reduce((sum, p) => sum + p.timeSpent, 0);

            const stats: QuizStats = {
                totalQuestions: questions.length,
                correctAnswers: correctCount,
                wrongAnswers: questions.length - correctCount,
                accuracy: (correctCount / questions.length) * 100,
                averageTime: totalTime / questions.length,
                xpEarned: questions.length * 10,
            };

            onComplete(stats);
        } else {
            setCurrentIndex(currentIndex + 1);
            setSelectedOption(null);
            setShowFeedback(false);
            setQuestionStartTime(Date.now());
        }
    };

    const progressPercentage = ((currentIndex + 1) / questions.length) * 100;

    const getCategoryLabel = (cat: string) => {
        const labels: Record<string, string> = {
            turkish: 'Türkçe', math: 'Matematik', science: 'Fen Bilimleri',
            social: 'Sosyal Bilgiler', religion: 'Din Kültürü', english: 'İngilizce'
        };
        return labels[cat] || cat;
    };

    const getCategoryColor = (cat: string) => {
        const colors: Record<string, string> = {
            turkish: 'bg-orange-500', math: 'bg-blue-500', science: 'bg-emerald-500',
            social: 'bg-sky-500', religion: 'bg-amber-500', english: 'bg-cyan-500'
        };
        return colors[cat] || 'bg-purple-500';
    };

    const getOptionStyle = (idx: number) => {
        if (!showFeedback) {
            if (selectedOption === idx) return 'option-btn selected';
            return 'option-btn';
        }
        if (idx === currentQuestion.correctOption) return 'option-btn correct';
        if (selectedOption === idx && idx !== currentQuestion.correctOption) return 'option-btn wrong';
        return 'option-btn dimmed';
    };

    const getBadgeStyle = (idx: number) => {
        if (!showFeedback) {
            if (selectedOption === idx) return 'option-badge !bg-cyan-100 !text-cyan-700';
            return 'option-badge';
        }
        if (idx === currentQuestion.correctOption) return 'option-badge !bg-emerald-100 !text-emerald-700';
        if (selectedOption === idx && idx !== currentQuestion.correctOption) return 'option-badge !bg-red-100 !text-red-700';
        return 'option-badge';
    };

    return (
        <div className="fullscreen-modal flex flex-col bg-white">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-2xl ${getCategoryColor(category)} flex items-center justify-center`}>
                        <BookOpen size={20} className="text-white" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-slate-900">{getCategoryLabel(category)}</h2>
                        <p className="text-[11px] font-semibold text-slate-400">
                            Soru {currentIndex + 1} / {questions.length}
                        </p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center touch-btn"
                >
                    <X className="text-slate-500" size={20} />
                </button>
            </div>

            {/* Progress Bar */}
            <div className="px-5 pt-3 bg-white">
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-500 rounded-full"
                        style={{ width: `${progressPercentage}%` }}
                    />
                </div>
                <div className="flex justify-between mt-2">
                    <div className="flex items-center gap-3 text-xs font-bold">
                        <span className="text-emerald-600 flex items-center gap-1">
                            <CheckCircle2 size={12} /> {correctSoFar}
                        </span>
                        <span className="text-red-500 flex items-center gap-1">
                            <XCircle size={12} /> {wrongSoFar}
                        </span>
                    </div>
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-5 py-5 no-scrollbar">
                {/* Question Card */}
                <div className="bg-slate-50 rounded-2xl p-5 mb-5 border border-slate-100">
                    <p className="question-text">{currentQuestion.text}</p>
                </div>

                {/* Options */}
                <div className="space-y-3">
                    {currentQuestion.options.map((option, index) => (
                        <button
                            key={index}
                            onClick={() => handleOptionSelect(index)}
                            disabled={showFeedback}
                            className={getOptionStyle(index)}
                        >
                            <div className={getBadgeStyle(index)}>
                                {showFeedback && index === currentQuestion.correctOption
                                    ? <CheckCircle2 size={16} />
                                    : showFeedback && selectedOption === index && index !== currentQuestion.correctOption
                                        ? <XCircle size={16} />
                                        : String.fromCharCode(65 + index)
                                }
                            </div>
                            <span className="flex-1 leading-snug">{option}</span>
                        </button>
                    ))}
                </div>

                {/* Explanation */}
                {showFeedback && currentQuestion.explanation && (
                    <div className="mt-5 p-4 bg-cyan-50 border border-cyan-100 rounded-2xl animate-scale-in">
                        <p className="text-xs font-bold text-cyan-700 mb-1.5 uppercase tracking-wider">Açıklama</p>
                        <p className="text-sm text-slate-700 leading-relaxed font-medium">{currentQuestion.explanation}</p>
                    </div>
                )}
            </div>

            {/* Bottom Action */}
            {showFeedback && (
                <div className="px-5 py-4 bg-white border-t border-slate-100 safe-bottom animate-slide-up">
                    <button
                        onClick={handleNext}
                        className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-base rounded-2xl shadow-lg shadow-cyan-500/20 touch-btn flex items-center justify-center gap-2"
                    >
                        {isLastQuestion ? 'Sonuçları Gör' : 'Sonraki Soru'}
                        <ChevronRight size={20} />
                    </button>
                </div>
            )}
        </div>
    );
};
