import React, { useState, useEffect, useRef } from 'react';
import { X, Volume2, CheckCircle, XCircle, Loader2, Mic, Brain, BarChart2, User, Bot } from 'lucide-react';
import { AppSettings } from '../types';
import { sendMessageToGemini, generateSpeechFromText, resetHistory, getActiveApiKey } from '../services/geminiService';
import { decodeAudioData, decodeBase64 } from '../utils/audioUtils';

interface YKSQuizModalProps {
    isOpen: boolean;
    onClose: () => void;
    settings: AppSettings;
}

interface Question {
    id: number;
    question: string;
    options: string[];
}

interface Answer {
    id: number;
    correct: string;
    explanation: string;
}

export const YKSQuizModal: React.FC<YKSQuizModalProps> = ({ isOpen, onClose, settings }) => {
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Answer[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [score, setScore] = useState(0);
    const [aiExplanation, setAiExplanation] = useState('');
    const [isExplaining, setIsExplaining] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [showResults, setShowResults] = useState(false);
    const [hasStarted, setHasStarted] = useState(false);
    const [displayedText, setDisplayedText] = useState('');
    const [targetText, setTargetText] = useState('');

    // Audio ref to stop playback when closing or changing questions
    const audioContextRef = useRef<AudioContext | null>(null);
    const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

    useEffect(() => {
        if (isOpen) {
            loadQuestionsAndAnswers();
        } else {
            stopAudio();
            handleRestart();
            setHasStarted(false); // Reset start state on close
        }
        return () => {
            stopAudio();
        };
    }, [isOpen]);

    // Typewriter Effect
    useEffect(() => {
        if (!targetText) {
            setDisplayedText('');
            return;
        }

        // Hızlıca gösterip sesle senkronize olmaya çalışalım
        let index = 0;
        const speed = 40;

        const intervalId = setInterval(() => {
            setDisplayedText((prev) => {
                if (index < targetText.length) {
                    const char = targetText.charAt(index);
                    index++;
                    return prev + char;
                } else {
                    clearInterval(intervalId);
                    return prev;
                }
            });
        }, speed);

        return () => clearInterval(intervalId);
    }, [targetText]);

    const initAudio = async () => {
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;

            if (!audioContextRef.current) {
                audioContextRef.current = new AudioContextClass();
            }

            if (audioContextRef.current.state === 'suspended') {
                await audioContextRef.current.resume();
            }

            // iOS Safari için "sessiz" bir ses çalma hilesi
            const buffer = audioContextRef.current.createBuffer(1, 1, 22050);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContextRef.current.destination);
            source.start(0);

            console.log("Audio Context initialized and unlocked.");
        } catch (e) {
            console.error("Audio init error:", e);
        }
    };

    const handleStartTest = async () => {
        await initAudio(); // Kullanıcı butona bastığı an sesi aç
        setHasStarted(true);
    };

    const stopAudio = () => {
        if (sourceNodeRef.current) {
            try {
                sourceNodeRef.current.stop();
            } catch (e) {
                // Ignore errors if already stopped
            }
            sourceNodeRef.current = null;
        }
        setIsListening(false);
    };

    const loadQuestionsAndAnswers = async () => {
        try {
            // Load questions
            const questionsResponse = await fetch('/sorular.txt');
            const questionsText = await questionsResponse.text();
            const parsedQuestions = parseQuestions(questionsText);
            setQuestions(parsedQuestions);

            // Load answers
            const answersResponse = await fetch('/cevaplar.txt');
            const answersText = await answersResponse.text();
            const parsedAnswers = parseAnswers(answersText);
            setAnswers(parsedAnswers);
        } catch (error) {
            console.error('Error loading questions:', error);
        }
    };

    const parseQuestions = (text: string): Question[] => {
        // "X." formatındaki soru numaralarına göre böl
        const questionBlocks = text.split(/(?=\n\d+\.)/g).filter(block => block.trim());

        return questionBlocks.map((block, index) => {
            const lines = block.trim().split('\n');
            const options: string[] = [];
            let questionText = "";

            // Satır satır incele. Şık mı yoksa soru metni mi?
            let isParsingOptions = false;

            lines.forEach((line, i) => {
                if (i === 0) {
                    // İlk satır kesinlikle soru numarasıyla başlıyor, temizle
                    questionText += line.replace(/^\d+\.\s*/, '').trim();
                    return;
                }

                const trimmedLine = line.trim();
                // Şık kontrolü: "A)", "B)", "A.", "B." şeklinde başlayabilir
                if (/^[A-E][).]\s/.test(trimmedLine)) {
                    isParsingOptions = true;
                    options.push(trimmedLine);
                } else {
                    if (isParsingOptions) {
                        // Eğer şıklara başladıysak ve bu satır bir şık değilse,
                        // muhtemelen bir önceki şıkkın devamıdır.
                        if (options.length > 0) {
                            options[options.length - 1] += " " + trimmedLine;
                        }
                    } else {
                        // Henüz şıklara gelmedik, soru metninin devamı
                        questionText += "\n" + trimmedLine;
                    }
                }
            });

            return { id: index + 1, question: questionText.trim(), options };
        });
    };

    const parseAnswers = (text: string): Answer[] => {
        // Cevapları da benzer şekilde sayı ve nokta ile böl
        const answerBlocks = text.split(/(?=\n\d+\.)/g).filter(block => block.trim());

        return answerBlocks.map((block, index) => {
            const lines = block.trim().split('\n');
            const correctLine = lines[0].trim(); // "1. C"
            const correct = correctLine.split('.').pop()?.trim() || ''; // Sadece "C"

            // Açıklama kısmı: İlk satır hariç diğerleri
            let explanation = lines.slice(1).join(' ').trim();
            // "Açıklama:" prefixini kaldır
            explanation = explanation.replace(/^Açıklama:\s*/i, '');

            return { id: index + 1, correct, explanation };
        });
    };

    /**
     * Helper to render text with <u> tags as underlined elements
     */
    const renderFormattedText = (text: string) => {
        if (!text.includes('<u>')) return text;

        const parts = text.split(/(<u>.*?<\/u>)/g);

        return parts.map((part, index) => {
            if (part.startsWith('<u>') && part.endsWith('</u>')) {
                const content = part.replace('<u>', '').replace('</u>', '');
                return (
                    <span key={index} className="underline decoration-orange-500 decoration-2 font-bold text-orange-100">
                        {content}
                    </span>
                );
            }
            return <span key={index}>{part}</span>;
        });
    };

    const handleAnswerSelect = async (option: string) => {
        if (isAnswered) return;

        // Option stringinden sadece harfi al (örn: "A) ..." -> "A")
        const selectedOptionLetter = option.charAt(0);
        setSelectedAnswer(selectedOptionLetter);
        setIsAnswered(true);

        const currentAnswer = answers[currentQuestionIndex];
        const isCorrect = selectedOptionLetter === currentAnswer.correct;

        if (isCorrect) {
            setScore(prev => prev + 1);
        } else {
            // Yanlış cevap - AI ile CANLI açıklama yap
            await explainWithAI(selectedOptionLetter, currentAnswer);
        }
    };

    const speakFallback = (text: string) => {
        // Tarayıcı yerel sesini kullan (Yedek Sistem)
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'tr-TR';
            // Türkçe ses bulmaya çalış
            const voices = window.speechSynthesis.getVoices();
            const trVoice = voices.find(v => v.lang.includes('tr'));
            if (trVoice) utterance.voice = trVoice;

            window.speechSynthesis.speak(utterance);
        }
    };

    const explainWithAI = async (wrongAnswer: string, correctAnswer: Answer) => {
        setIsExplaining(true);
        setDisplayedText('Oğuz Hoca Düşünüyor...');
        setTargetText('');
        setIsListening(false);
        nextStartTimeRef.current = 0;

        const currentQuestion = questions[currentQuestionIndex];

        // Ensure Audio Context is ready
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (!audioContextRef.current) {
            audioContextRef.current = new AudioContextClass();
        }
        if (audioContextRef.current.state === 'suspended') {
            await audioContextRef.current.resume();
        }

        try {
            // PROMPT: Main Chat Style (Reasoning + Persona)
            const prompt = `
            Sen Türkiye'nin en iyi YKS (Üniversite Hazırlık) Edebiyat öğretmeni "Oğuz Hoca"sın.
            
            GÖREV:
            Öğrencinin yanlış verdiği cevabı analiz et ve neden yanlış olduğunu, doğru cevabın ne olduğunu anlat.
            
            Soru: "${currentQuestion.question}"
            Öğrencinin Yanlış Cevabı: "${wrongAnswer}"
            Doğru Cevap: "${correctAnswer.correct}"
            Referans Açıklama: "${correctAnswer.explanation}"
            
            TARZIN:
            - Çok samimi, motive edici ve enerjik ol ("Aslanım", "Güzel kardeşim").
            - Konuşma dilinde, doğal ve akıcı konuş.
            - KISA VE ÖZ (Maksimum 2-3 cümle).
            
            Lütfen sadece konuşma metnini çıktı olarak ver.
            `;

            // 1. TEXT GENERATION (Using the working system from App.tsx)
            const aiResponse = await sendMessageToGemini(prompt, {
                ...settings,
                targetLanguage: 'Turkish'
                // Uses configured model in settings (gemini-1.5-flash by default)
            });

            const explanationText = aiResponse.text || correctAnswer.explanation;

            // Show text immediately
            setDisplayedText(explanationText);
            setTargetText(explanationText);

            // 2. AUDIO GENERATION (TTS)
            setDisplayedText(prev => prev + ' \n\n(Seslendiriliyor... 🔊)');
            setIsListening(true);

            // Try Cloud TTS first (high quality)
            let audioBuffer = null;
            try {
                if (audioContextRef.current) {
                    audioBuffer = await generateSpeechFromText(explanationText, settings, audioContextRef.current);
                }
            } catch (e) {
                console.warn("Cloud TTS failed, trying fallback", e);
            }

            if (audioBuffer) {
                playAudioBuffer(audioBuffer);
            } else {
                // Fallback to Browser Speech (Fail-Safe)
                speakFallback(explanationText);
            }

        } catch (error) {
            console.error("Explanation Error:", error);
            const fallbackText = "Hata oluştu: " + correctAnswer.explanation;
            setTargetText(fallbackText);
            setDisplayedText(fallbackText);
            speakFallback(fallbackText);
            setIsListening(false);
        }
    };

    const playAudioBuffer = (buffer: AudioBuffer) => {
        stopAudio(); // Varsa önceki sesi durdur

        if (!audioContextRef.current) return;

        try {
            sourceNodeRef.current = audioContextRef.current.createBufferSource();
            sourceNodeRef.current.buffer = buffer;
            sourceNodeRef.current.connect(audioContextRef.current.destination);

            sourceNodeRef.current.onended = () => {
                setIsListening(false);
            };

            sourceNodeRef.current.start(0);
        } catch (e) {
            console.error("Audio playback error:", e);
            setIsListening(false);
        }
    };

    const handleNextQuestion = () => {
        stopAudio(); // Sesi durdur
        if (currentQuestionIndex < questions.length - 1) {
            setCurrentQuestionIndex(prev => prev + 1);
            setSelectedAnswer(null);
            setIsAnswered(false);
            setAiExplanation('');
        }
    };

    const handleFinishTest = () => {
        stopAudio();
        setShowResults(true);
    };

    const handleRestart = () => {
        stopAudio();
        setCurrentQuestionIndex(0);
        setSelectedAnswer(null);
        setIsAnswered(false);
        setScore(0);
        setAiExplanation('');
        setShowResults(false);
        // hasStarted'ı true tutuyoruz ki tekrar başlatma ekranına dönmesin
    };

    if (!isOpen) return null;

    // Loading State
    if (questions.length === 0) {
        return (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 rounded-2xl p-8 flex flex-col items-center">
                    <Loader2 className="w-12 h-12 animate-spin text-blue-500 mb-4" />
                    <p className="text-slate-400">YKS Soruları Hazırlanıyor...</p>
                </div>
            </div>
        );
    }

    // Start Screen (Audio Permission)
    if (!hasStarted) {
        return (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-700 p-8 text-center">
                    <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-500/30">
                        <Brain className="w-10 h-10 text-white" />
                    </div>

                    <h2 className="text-3xl font-bold text-white mb-4">YKS Türkçe Testi</h2>
                    <p className="text-slate-300 mb-8 leading-relaxed">
                        Toplam <b>{questions.length}</b> soru çözeceksin.<br />
                        Her yanlış cevabında <b>Oğuz Hoca</b> sana doğrusunu sesli olarak anlatacak.
                    </p>

                    <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4 mb-8 text-left">
                        <div className="flex items-start gap-3">
                            <Volume2 className="w-6 h-6 text-orange-400 flex-shrink-0 mt-0.5" />
                            <div>
                                <h4 className="font-bold text-orange-400 text-sm mb-1">Sesli Anlatım</h4>
                                <p className="text-xs text-orange-200">
                                    En iyi deneyim için cihazının sesini aç. Oğuz Hoca seninle konuşacak!
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={onClose}
                            className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-medium transition-colors"
                        >
                            Vazgeç
                        </button>
                        <button
                            onClick={handleStartTest}
                            className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-lg shadow-blue-900/40 hover:scale-105 transition-all flex items-center gap-2"
                        >
                            Testi Başlat 🚀
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // Results Screen
    if (showResults) {
        return (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-700 p-8 text-center">
                    <div className="text-6xl mb-6">🎉</div>
                    <h3 className="text-3xl font-bold text-white mb-4">Test Tamamlandı!</h3>

                    <div className="flex justify-center gap-8 mb-8">
                        <div className="bg-slate-800 p-4 rounded-xl w-32">
                            <div className="text-3xl font-bold text-green-500">{score}</div>
                            <div className="text-sm text-slate-400">Doğru</div>
                        </div>
                        <div className="bg-slate-800 p-4 rounded-xl w-32">
                            <div className="text-3xl font-bold text-red-500">{questions.length - score}</div>
                            <div className="text-sm text-slate-400">Yanlış</div>
                        </div>
                    </div>

                    <p className="text-xl text-slate-300 mb-8">
                        Başarı Oranı: <span className="font-bold text-blue-400">%{Math.round((score / questions.length) * 100)}</span>
                    </p>

                    <div className="flex gap-4 justify-center">
                        <button
                            onClick={handleRestart}
                            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium transition-colors"
                        >
                            Tekrar Çöz
                        </button>
                        <button
                            onClick={onClose}
                            className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
                        >
                            Kapat
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = answers[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === questions.length - 1;

    return (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-slate-700 flex flex-col">

                {/* Header */}
                <div className="sticky top-0 bg-slate-900/95 backdrop-blur z-10 border-b border-slate-800 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-600 rounded-lg">
                            <Brain className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white">YKS Türkçe Testi</h2>
                            <p className="text-xs text-slate-400">Soru {currentQuestionIndex + 1} / {questions.length}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Progress Bar */}
                <div className="h-1 bg-slate-800 w-full">
                    <div
                        className="h-full bg-orange-500 transition-all duration-300"
                        style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                    />
                </div>

                {/* Question Content */}
                <div className="p-6 overflow-y-auto">
                    {/* Question Text */}
                    <div className="bg-slate-800/50 rounded-xl p-6 mb-8 border border-slate-700/50">
                        <p className="text-lg md:text-xl text-slate-100 leading-relaxed font-medium">
                            {renderFormattedText(currentQuestion.question)}
                        </p>
                    </div>

                    {/* Options */}
                    <div className="space-y-3 mb-8">
                        {currentQuestion.options.map((option, index) => {
                            const optionLetter = option.charAt(0); // "A"
                            const isSelected = selectedAnswer === optionLetter;
                            const isCorrect = currentAnswer && optionLetter === currentAnswer.correct;

                            // Görünüm mantığı
                            let containerClass = "border-slate-700 bg-slate-800/50 hover:bg-slate-800";
                            let textClass = "text-slate-300";
                            let icon = null;

                            if (isAnswered) {
                                if (isCorrect) {
                                    containerClass = "border-green-500 bg-green-900/20";
                                    textClass = "text-green-100";
                                    icon = <CheckCircle className="w-5 h-5 text-green-500" />;
                                } else if (isSelected) {
                                    containerClass = "border-red-500 bg-red-900/20";
                                    textClass = "text-red-100";
                                    icon = <XCircle className="w-5 h-5 text-red-500" />;
                                } else {
                                    containerClass = "border-slate-800 opacity-50";
                                }
                            } else if (isSelected) {
                                containerClass = "border-blue-500 bg-blue-900/20";
                            }

                            return (
                                <button
                                    key={index}
                                    onClick={() => handleAnswerSelect(option)}
                                    disabled={isAnswered}
                                    className={`w-full p-4 rounded-xl border-2 transition-all text-left flex items-center justify-between group ${containerClass} ${!isAnswered && 'hover:scale-[1.01] hover:shadow-lg active:scale-[0.99]'}`}
                                >
                                    <span className={`text-base font-medium ${textClass}`}>{renderFormattedText(option)}</span>
                                    {icon}
                                </button>
                            );
                        })}
                    </div>

                    {/* Chat Style Interface */}
                    {isAnswered && selectedAnswer !== currentAnswer.correct && (
                        <div className="flex flex-col gap-6 mt-6 px-1 animate-in fade-in zoom-in-95 duration-500">

                            {/* User Bubble (Right) */}
                            <div className="flex w-full justify-end">
                                <div className="flex max-w-[95%] md:max-w-[85%] gap-3 flex-row-reverse">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-indigo-600 ring-2 ring-indigo-500/30 shadow-lg shadow-indigo-500/20">
                                        <User size={16} className="text-white" />
                                    </div>
                                    <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-none px-5 py-3 text-sm shadow-xl shadow-indigo-900/20 relative group">
                                        <div className="absolute top-0 right-0 -mt-1 -mr-1 w-2 h-2 bg-indigo-400 rounded-full animate-ping opacity-75"></div>
                                        <span className="font-bold block text-indigo-200 text-[10px] uppercase tracking-wider mb-1">Ben</span>
                                        <p className="leading-relaxed">Hocam ben <span className="font-bold text-white bg-white/20 px-1.5 rounded mx-1">{selectedAnswer}</span> şıkkını seçtim, nerede hata yaptım?</p>
                                    </div>
                                </div>
                            </div>

                            {/* Oğuz Hoca Bubble (Left) */}
                            <div className="flex w-full justify-start">
                                <div className="flex max-w-[95%] md:max-w-[90%] gap-3">
                                    <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center bg-slate-800 border border-slate-700 shadow-xl shadow-orange-900/10 relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/10 to-transparent group-hover:opacity-100 transition-opacity"></div>
                                        <Bot size={20} className="text-orange-400 relative z-10" />
                                        {isListening && (
                                            <div className="absolute inset-0 border-2 border-orange-500 rounded-full animate-ping opacity-20"></div>
                                        )}
                                    </div>

                                    <div className="flex flex-col gap-1 w-full">
                                        <div className="flex items-center gap-2 ml-1">
                                            <span className="text-xs font-bold text-orange-400 flex items-center gap-1">
                                                Oğuz Hoca
                                                {isListening ? (
                                                    <span className="flex h-2 w-2 relative ml-1">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                                                    </span>
                                                ) : <span className="text-[10px] text-slate-500 font-normal ml-1">• AI</span>}
                                            </span>
                                        </div>

                                        <div className={`bg-slate-800 text-slate-200 border border-slate-700 rounded-2xl rounded-tl-none px-5 py-4 text-sm leading-relaxed shadow-lg relative overflow-hidden transition-all duration-300 group ${isListening ? 'shadow-orange-500/5 border-orange-500/30' : ''}`}>
                                            {/* Noise Overlay */}
                                            {isListening && (
                                                <div className="absolute inset-0 opacity-5 mix-blend-overlay pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noiseFilter\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.65\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noiseFilter)\'/%3E%3C/svg%3E")' }}></div>
                                            )}

                                            <div className="relative z-10 min-h-[40px]">
                                                {displayedText ? (
                                                    <div className="prose prose-invert prose-sm max-w-none">
                                                        {displayedText}
                                                        {isListening && <span className="inline-block w-1.5 h-4 ml-1 bg-orange-500 animate-pulse align-middle"></span>}
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-500 italic flex items-center gap-2 text-xs animate-pulse">
                                                        <Loader2 size={14} className="animate-spin" /> Yanıt düşünülüyor...
                                                    </span>
                                                )}
                                            </div>

                                            {/* Audio Visualization - Equalizer */}
                                            {isListening && (
                                                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-700/50">
                                                    <Volume2 size={14} className="text-orange-400/80" />
                                                    <div className="flex items-end gap-1 h-3 ml-1">
                                                        {[...Array(4)].map((_, i) => (
                                                            <div key={i}
                                                                className="w-1 bg-gradient-to-t from-orange-600 to-orange-400 rounded-full animate-[bounce_0.5s_infinite]"
                                                                style={{
                                                                    height: '60%',
                                                                    animationDelay: `${i * 0.15}s`,
                                                                    animationDuration: '0.6s'
                                                                }}
                                                            ></div>
                                                        ))}
                                                    </div>
                                                    <span className="text-[10px] text-orange-400/60 font-mono tracking-widest ml-auto uppercase">Sesli Anlatım</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Footer Actions */}
                    <div className="mt-4 pt-4 border-t border-slate-800 flex justify-end">
                        {isAnswered && (
                            isLastQuestion ? (
                                <button
                                    onClick={handleFinishTest}
                                    className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-bold shadow-lg shadow-green-900/20 hover:scale-105 transition-all flex items-center gap-2"
                                >
                                    Testi Bitir <CheckCircle className="w-5 h-5" />
                                </button>
                            ) : (
                                <button
                                    onClick={handleNextQuestion}
                                    className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold shadow-lg shadow-blue-900/20 hover:scale-105 transition-all flex items-center gap-2"
                                >
                                    Sonraki Soru <span className="text-xl">→</span>
                                </button>
                            )
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};
