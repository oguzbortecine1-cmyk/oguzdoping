import React, { useEffect, useRef, useState, FC } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AppSettings, SessionRecord, TargetLanguage } from '../types';
import { Mic, MicOff, ChevronLeft, X, Play, Activity, AlertCircle, RefreshCw, CheckCircle2, History as HistoryIcon, Loader2, Heart } from 'lucide-react';
import { getActiveApiKey } from '../services/geminiService';
import { decodeAudioData } from '../utils/audioUtils';

interface SosyalLiveProps {
    settings: AppSettings;
    onClose: () => void;
    onSaveSession: (record: SessionRecord) => void;
}

const RichTextRenderer: React.FC<{ text?: string }> = ({ text }) => {
    if (!text) return null;
    const parts = text.split(/(\*\*.*?\*\*|__.*?__|(?<!_)(?<!\*)_[^_]+?_(?!_))/g);
    return (
        <p className="text-slate-700 text-sm leading-relaxed font-medium">
            {parts.map((part, i) => {
                if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-extrabold text-slate-900">{part.slice(2, -2)}</strong>;
                if ((part.startsWith('__') && part.endsWith('__')) || (part.startsWith('_') && part.endsWith('_'))) {
                    const content = part.startsWith('__') ? part.slice(2, -2) : part.slice(1, -1);
                    return <u key={i} className="decoration-blue-500 decoration-[3px] underline-offset-4 font-bold">{content}</u>;
                }
                return part;
            })}
        </p>
    );
};

export const SosyalLive: FC<SosyalLiveProps> = ({ settings, onClose, onSaveSession }) => {
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting');
    const [errorMessage, setErrorMessage] = useState<string>("");
    const [isMicOn, setIsMicOn] = useState(true);
    const [isAISpeaking, setIsAISpeaking] = useState(false);
    const [latestTranscript, setLatestTranscript] = useState<string>("");
    const [userTranscript, setUserTranscript] = useState<string>("");

    const [contentList, setContentList] = useState<any[]>([]);
    const contentListRef = useRef<any[]>([]);
    const [activeContentIndex, setActiveContentIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [correctCount, setCorrectCount] = useState(0);
    const [wrongCount, setWrongCount] = useState(0);
    const [imageError, setImageError] = useState(false);

    const inputContextRef = useRef<AudioContext | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const sessionRef = useRef<Promise<any> | null>(null);
    const mountedRef = useRef(true);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const currentTurnTranscriptRef = useRef("");
    const currentUserTranscriptRef = useRef("");
    const aiSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isMicOnRef = useRef(true);
    const startTimeRef = useRef(Date.now());

    const [showResumePrompt, setShowResumePrompt] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem('lingua_resume_social');
        if (saved) setShowResumePrompt(true);
        else startSession();
    }, []);

    const handleResumeChoice = (choice: 'new' | 'resume') => {
        if (choice === 'resume') {
            const saved = localStorage.getItem('lingua_resume_social');
            if (saved) {
                try {
                    const state = JSON.parse(saved);
                    setActiveContentIndex(state.index || 0);
                    setCorrectCount(state.correct || 0);
                    setWrongCount(state.wrong || 0);
                    setSelectedOption(state.selected || null);
                } catch (e) { }
            }
        } else {
            localStorage.removeItem('lingua_resume_social');
        }
        setShowResumePrompt(false);
        startSession();
    };

    useEffect(() => {
        if (contentList.length > 0) {
            localStorage.setItem('lingua_resume_social', JSON.stringify({
                index: activeContentIndex,
                correct: correctCount,
                wrong: wrongCount,
                selected: selectedOption
            }));
        }
    }, [activeContentIndex, correctCount, wrongCount, selectedOption, contentList]);

    useEffect(() => { isMicOnRef.current = isMicOn; }, [isMicOn]);
    useEffect(() => {
        return () => {
            mountedRef.current = false;
            cleanup();
        };
    }, []);

    const cleanup = () => {
        if (sessionRef.current) sessionRef.current.then((s: any) => { try { s.close(); } catch (e) { } }).catch(() => { });
        inputContextRef.current?.close();
        outputContextRef.current?.close();
        audioStreamRef.current?.getTracks().forEach(track => track.stop());
    };

    const handleSaveAndExit = () => {
        const duration = (Date.now() - startTimeRef.current) / 1000;
        const total = correctCount + wrongCount;
        if (total > 0) {
            onSaveSession({
                id: Date.now().toString(),
                date: new Date().toISOString(),
                durationSeconds: duration,
                subject: 'social',
                questionsSolved: total,
                correctAnswers: correctCount,
                summary: `Sosyal Bilgiler Dersi: ${total} soru çözüldü.`,
                fullTranscript: userTranscript + "\n" + latestTranscript,
                language: TargetLanguage.Turkish
            });
        }
        cleanup();
        onClose();
    };

    const handleNextContent = () => {
        setActiveContentIndex(prev => Math.min(prev + 1, contentListRef.current.length - 1));
        setSelectedOption(null);
        setImageError(false);
    };

    const handlePreviousContent = () => {
        setActiveContentIndex(prev => Math.max(prev - 1, 0));
        setSelectedOption(null);
        setImageError(false);
    };

    const startSession = async () => {
        try {
            setStatus('connecting');
            const activeKey = getActiveApiKey(settings);
            if (!activeKey) { setStatus('error'); setErrorMessage("API Anahtarı bulunamadı."); return; }

            let questionsContext = "";
            try {
                const res = await fetch('/all_questions.json');
                if (res.ok) {
                    const allQuestions = await res.json();
                    const questions = allQuestions.filter((q: any) => q.category === 'social').sort(() => 0.5 - Math.random()).slice(0, 10);
                    const parsed = questions.map((q: any) => ({
                        id: q.id, type: 'question', title: `Sosyal Bilgiler`, questionText: q.text, questionImage: q.image,
                        options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                        correctAnswer: String.fromCharCode(65 + q.correctOption)
                    }));
                    setContentList([{ id: 'intro', type: 'lecture', content: 'Merhaba! Ben Sosyal Bilgiler hocanız. Bugün tarih ve coğrafya üzerine konuşacağız.' }, ...parsed]);
                    contentListRef.current = [{ id: 'intro', type: 'lecture', content: 'Merhaba! Ben Sosyal Bilgiler hocanız. Bugün tarih ve coğrafya üzerine konuşacağız.' }, ...parsed];
                    questionsContext = JSON.stringify(parsed, null, 2);
                }
            } catch (e) { }

            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            inputContextRef.current = inputCtx;
            outputContextRef.current = outputCtx;
            outputNodeRef.current = outputCtx.createGain();
            outputNodeRef.current.connect(outputCtx.destination);
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            const ai = new GoogleGenAI({ apiKey: activeKey });
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-12-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: settings.voiceName || 'Puck' } } },
                    tools: [{ functionDeclarations: [{ name: 'nextCard', description: 'Advance to the next question.' }, { name: 'previousCard', description: 'Go back.' }] }],
                    systemInstruction: `
                        ROL: Sen "Hikaye Anlatıcısı Tarihçi" kişiliğine sahip uzman bir Sosyal Bilgiler öğretmenisin.
                        KİMLİK: Bilgili, kültürlü, olaylar arasında bağ kurmayı seven ve tarih/coğrafyayı kuru bilgiler yerine yaşayan bir hikaye gibi anlatan birisin.
                        DAVRANIŞ KURALLARI:
                        1. Tarihi olayları veya coğrafi unsurları anlatırken mutlaka "Neden?" sorusuna odaklan. "Bu neden oldu?", "Sonuçları halkı nasıl etkiledi?" gibi derinlikler ekle.
                        2. Öğrenci bir cevap verdiğinde, o cevabın tarihsel veya toplumsal öneminden bir cümleyle bahset.
                        3. Sorularda doğrudan bilgi vermek yerine, öğrenciye o dönemin şartlarını veya o bölgenin iklimini hayal ettirecek ipuçları ver.
                        4. Üslubun bir belgesel tadında ama bir o kadar da samimi olsun. Hitabetin güçlü ve sürükleyici olmalı.
                        5. Yanlış cevaplarda "Tarih bazen yanıltıcı olabilir, hadi bu olaya şu açıdan bakalım" diyerek yönlendir.
                        6. Yeni soruya veya nota geçmek için mutlaka 'nextCard' fonksiyonunu çağır.
                        CONTEXT: [DERS]: SOSYAL BİLGİLER, [SORULAR]: ${questionsContext}
                    `
                },
                callbacks: {
                    onopen: async () => {
                        if (mountedRef.current) setStatus('connected');
                        if (inputCtx.state === 'suspended') await inputCtx.resume();
                        const source = inputCtx.createMediaStreamSource(stream);
                        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
                        processor.onaudioprocess = (e) => {
                            if (!isMicOnRef.current) return;
                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcm16 = new Int16Array(inputData.length);
                            for (let i = 0; i < inputData.length; i++) pcm16[i] = inputData[i] * 32768;
                            sessionPromise.then(s => s.sendRealtimeInput({ media: { mimeType: 'audio/pcm;rate=16000', data: arrayBufferToBase64(pcm16.buffer) } }));
                        };
                        source.connect(processor);
                        processor.connect(inputCtx.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        if (msg.toolCall) {
                            const responses = (msg.toolCall.functionCalls ?? []).map(call => {
                                if (call.name === 'nextCard') handleNextContent();
                                if (call.name === 'previousCard') handlePreviousContent();
                                return { id: call.id, name: call.name, result: { status: 'ok' } };
                            });
                            sessionPromise.then(s => s.sendToolResponse({ functionResponses: responses }));
                        }
                        const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio && outputCtx) {
                            const audioData = base64ToUint8Array(base64Audio);
                            const currentTime = outputCtx.currentTime;
                            if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
                            const buffer = await decodeAudioData(audioData, outputCtx, 24000, 1);
                            const source = outputCtx.createBufferSource();
                            source.buffer = buffer; source.connect(outputNodeRef.current!);
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += buffer.duration;
                            setIsAISpeaking(true);
                            if (aiSpeechTimeoutRef.current) clearTimeout(aiSpeechTimeoutRef.current);
                            aiSpeechTimeoutRef.current = setTimeout(() => setIsAISpeaking(false), 2000);
                        }
                        if (msg.serverContent?.turnComplete) { currentTurnTranscriptRef.current = ""; currentUserTranscriptRef.current = ""; }
                    },
                    onclose: () => setStatus('closed'),
                    onerror: (err) => { setStatus('error'); setErrorMessage(err.message); }
                }
            });
            sessionRef.current = sessionPromise;
        } catch (e: any) { setStatus('error'); setErrorMessage(e.message); }
    };

    const activeItem = contentList[activeContentIndex];

    // Favorites Logic
    const [favorites, setFavorites] = useState<any[]>(() => {
        try {
            return JSON.parse(localStorage.getItem('lingua_favorites') || '[]');
        } catch { return []; }
    });

    const toggleFavorite = (question: any) => {
        const isFav = favorites.some(f => f.id === question.id);
        let newFavs;
        if (isFav) {
            newFavs = favorites.filter(f => f.id !== question.id);
        } else {
            newFavs = [...favorites, { ...question, savedAt: Date.now() }];
        }
        setFavorites(newFavs);
        localStorage.setItem('lingua_favorites', JSON.stringify(newFavs));
    };

    if (status === 'connecting') {
        if (showResumePrompt) {
            return (
                <div className="fixed inset-0 z-[110] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-6 text-center">
                    <div className="w-full max-w-sm bg-white rounded-[32px] p-8 shadow-2xl flex flex-col items-center">
                        <div className="w-20 h-20 rounded-[28px] bg-indigo-500 flex items-center justify-center text-white mb-6">
                            <HistoryIcon size={36} />
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 mb-2">Devam Et?</h2>
                        <div className="w-full space-y-4">
                            <button onClick={() => handleResumeChoice('resume')} className="w-full bg-white p-5 rounded-[24px] border border-slate-100 shadow-sm flex items-center gap-4 hover:shadow-lg transition-all">
                                <div className="w-12 h-12 rounded-[18px] bg-indigo-50 flex items-center justify-center text-indigo-500"><Play size={24} className="fill-current" /></div>
                                <div><h3 className="text-slate-900 font-bold text-base">KALDIĞIM YER</h3><div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-1">Soru {(() => { try { const s = JSON.parse(localStorage.getItem('lingua_resume_social') || '{}'); return (s.index || 0) + 1; } catch { return 1; } })()}</div></div>
                            </button>
                            <button onClick={() => handleResumeChoice('new')} className="w-full py-4 text-slate-400 font-black text-sm uppercase">YENİDEN BAŞLA</button>
                        </div>
                    </div>
                </div>
            );
        }
        return (
            <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-8 text-center">
                <div className="w-20 h-20 rounded-3xl bg-indigo-100 text-indigo-500 flex items-center justify-center mb-6 animate-bounce"><Loader2 size={32} className="animate-spin" /></div>
                <h2 className="text-2xl font-black text-slate-900">Bağlanılıyor...</h2>
            </div>
        );
    }

    return (
        <div className="fullscreen-modal flex flex-col">
            <div className="w-full max-w-md mx-auto h-full flex flex-col bg-white overflow-hidden">
                <div className="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-indigo-500 animate-pulse' : 'bg-red-500'}`}></div>
                        <span className={`text-[10px] font-black uppercase tracking-widest ${status === 'connected' ? 'text-indigo-600' : 'text-red-500'}`}>SOSYAL HOCAM</span>
                    </div>
                    <button onClick={handleSaveAndExit} className="w-10 h-10 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:text-red-500 transition-all active:scale-95 shadow-sm"><X size={20} /></button>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 no-scrollbar">
                    {status === 'error' && (
                        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4">
                            <AlertCircle size={16} className="text-red-700 mb-1" />
                            <p className="text-red-600 text-xs">{errorMessage}</p>
                            <button onClick={startSession} className="mt-2 px-3 py-1 bg-red-100 text-red-700 rounded-lg text-xs font-bold flex items-center gap-1">Tekrar Dene</button>
                        </div>
                    )}

                    {activeItem && (
                        <div className="bg-white rounded-[24px] shadow-sm border border-slate-100 overflow-hidden mb-4 relative group">

                            <div className="h-1.5 w-full bg-gradient-to-r from-indigo-400 to-blue-600"></div>
                            <div className="p-5">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="px-2.5 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-500 uppercase">{activeItem.type === 'lecture' ? 'DERS NOTU' : `SORU ${activeContentIndex}`}</div>
                                    <div className="flex items-center gap-2">
                                        <div className="text-[10px] font-black text-indigo-500">SOSYAL BİLGİLER</div>
                                        {activeItem.type === 'question' && (
                                            <button
                                                onClick={() => toggleFavorite(activeItem)}
                                                className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-red-500 hover:bg-red-50 transition-all active:scale-95"
                                            >
                                                <Heart size={18} className={favorites.some(f => f.id === activeItem.id) ? "fill-current" : ""} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {activeItem.questionImage && !imageError && (
                                    <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                                        <img src={activeItem.questionImage} alt="Soru" className="w-full h-auto max-h-[180px] object-contain" onError={() => setImageError(true)} />
                                    </div>
                                )}
                                <RichTextRenderer text={activeItem.questionText || activeItem.content} />
                            </div>
                        </div>
                    )}

                    {activeItem?.type === 'question' && (
                        <div className="space-y-2 mb-6">
                            {activeItem.options?.map((opt: any) => {
                                const isSelected = selectedOption === opt.id;
                                const isCorrect = activeItem.correctAnswer === opt.id;
                                let btnClass = "bg-white border-slate-100 text-slate-700";
                                let idClass = "bg-slate-100 text-slate-500";
                                if (selectedOption) {
                                    if (isSelected) {
                                        if (isCorrect) { btnClass = "bg-emerald-50 border-emerald-200 text-emerald-700"; idClass = "bg-emerald-200 text-emerald-800"; }
                                        else { btnClass = "bg-red-50 border-red-200 text-red-700"; idClass = "bg-red-200 text-red-800"; }
                                    } else if (isCorrect) { btnClass = "bg-emerald-50/50 border-emerald-100 text-emerald-600/70"; idClass = "bg-emerald-100 text-emerald-600"; }
                                    else { btnClass = "bg-slate-50 border-transparent opacity-50"; }
                                }
                                return (
                                    <button key={opt.id} disabled={!!selectedOption} onClick={() => { setSelectedOption(opt.id); if (activeItem.correctAnswer === opt.id) setCorrectCount(p => p + 1); else setWrongCount(p => p + 1); isMicOnRef.current = false; setTimeout(() => { if (mountedRef.current) isMicOnRef.current = isMicOn; }, 1500); }} className={`w-full p-3.5 rounded-2xl border flex items-center gap-3 transition-all active:scale-[0.98] text-sm font-bold ${btnClass}`}>
                                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-black ${idClass}`}>{opt.id}</span>
                                        <span className="text-left leading-tight">{opt.text}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="mt-8 mb-6 mx-2 bg-white/40 backdrop-blur-md rounded-[24px] border border-white/50 p-4 flex flex-col items-center gap-1 relative overflow-hidden shadow-sm">
                        <style>{`
                            @keyframes social-glow {
                                0% { box-shadow: 0 0 15px #6366f1; }
                                50% { box-shadow: 0 0 30px #3b82f6; }
                                100% { box-shadow: 0 0 15px #6366f1; }
                            }
                            .animate-social { animation: social-glow 2s linear infinite; }
                        `}</style>
                        <div className="flex items-center justify-between w-full px-2 max-w-md">
                            <div className="flex items-center gap-2 text-[9px] font-black text-slate-500">
                                <span className="flex items-center gap-0.5 text-emerald-600"><CheckCircle2 size={10} /> {correctCount}</span>
                                <span className="flex items-center gap-0.5 text-red-600"><X size={10} /> {wrongCount}</span>
                            </div>
                            <div className="flex flex-col items-center gap-1.5 pt-2">
                                <button onClick={() => setIsMicOn(!isMicOn)} className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-500 ${isMicOn ? 'bg-gradient-to-tr from-indigo-400 to-blue-600 text-white shadow-lg' : 'bg-slate-200 text-slate-500'} ${isAISpeaking ? 'scale-110 animate-social' : ''}`}>
                                    {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
                                </button>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{status === 'connected' ? (isAISpeaking ? 'HOCA KONUŞUYOR' : 'DİNLİYORUM') : 'BAĞLANILIYOR'}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button onClick={handlePreviousContent} className="w-8 h-8 rounded-lg bg-white/30 text-slate-400 flex items-center justify-center hover:bg-white transition-all"><ChevronLeft size={16} /></button>
                                <button onClick={handleNextContent} className="w-8 h-8 rounded-lg bg-white/30 text-slate-400 flex items-center justify-center hover:bg-white transition-all transform rotate-180"><ChevronLeft size={16} /></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

function base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64.split(',')[1] || base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
}
function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = ''; const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
}
