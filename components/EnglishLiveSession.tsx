import React, { useEffect, useRef, useState, FC } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AppSettings, SessionRecord, TargetLanguage } from '../types';
import { Mic, MicOff, Globe, MessageCircle, X, Activity, Power, Sparkles, Ear, Move, ChevronLeft } from 'lucide-react';
import { decodeAudioData } from '../utils/audioUtils';
import { getActiveApiKey, getTextTranslationForLive, getHintsForLive } from '../services/geminiService';

interface EnglishLiveSessionProps {
    settings: AppSettings;
    onClose: () => void;
    onSaveSession: (record: SessionRecord) => void;
}

// --- UTILS ---
function base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64.split(',')[1] || base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// --- SIRI ORB ANIMATION COMPONENT ---
const SiriOrb: React.FC<{ isActive: boolean, isSpeaking: boolean }> = ({ isActive, isSpeaking }) => {
    return (
        <div className="relative w-32 h-32 flex items-center justify-center">
            {/* Core Blob */}
            <div className={`absolute w-20 h-20 rounded-full blur-xl transition-all duration-500
                ${isActive ? 'bg-gradient-to-tr from-cyan-400 via-blue-500 to-purple-600 opacity-80' : 'bg-slate-300 opacity-30'}
                ${isSpeaking ? 'scale-125' : 'scale-100'}
            `}></div>

            {/* Outer Glow 1 */}
            <div className={`absolute w-full h-full rounded-full blur-2xl transition-all duration-1000
                ${isActive ? 'bg-gradient-to-bl from-blue-400 to-cyan-300 opacity-40 animate-pulse' : 'opacity-0'}
            `}></div>

            {/* Dynamic Rings when speaking */}
            {isSpeaking && (
                <>
                    <div className="absolute inset-0 border-2 border-cyan-400/30 rounded-full animate-[ping_1.5s_ease-out_infinite]"></div>
                    <div className="absolute inset-2 border-2 border-purple-400/30 rounded-full animate-[ping_1.5s_ease-out_infinite_0.5s]"></div>
                </>
            )}

            {/* Center White Core */}
            <div className="absolute w-16 h-16 bg-white/90 rounded-full shadow-[0_0_30px_rgba(255,255,255,0.8)] backdrop-blur-sm z-10"></div>
        </div>
    );
};


// --- UI COMPONENTS ---
const PopupContentRenderer: React.FC<{ content: string; type: 'translation' | 'hints' }> = ({ content, type }) => {
    if (type === 'translation') {
        return (
            <div className="p-1">
                <p className="text-lg text-slate-800 font-medium leading-relaxed font-sans">
                    {content}
                </p>
            </div>
        );
    }

    const lines = content.split('\n').filter(line => line.trim().length > 0);
    return (
        <div className="space-y-3">
            {lines.map((line, idx) => {
                const cleanLine = line.replace(/^[\d-]+\.\s*|^\*\s*/, '');
                const match = cleanLine.match(/^(.*)\((.*)\)\s*$/);
                let mainPart = cleanLine;
                let subPart = "";
                if (match) {
                    mainPart = match[1].trim();
                    subPart = match[2].trim();
                } else {
                    const parts = cleanLine.split('(');
                    mainPart = parts[0].trim();
                    subPart = parts.length > 1 ? parts.slice(1).join('(').replace(')', '').trim() : '';
                }

                return (
                    <div key={idx} className="flex flex-col gap-1 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-2">
                            <span className="mt-0.5 min-w-[18px] h-[18px] flex items-center justify-center bg-cyan-100 text-cyan-700 text-[10px] font-bold rounded-full shrink-0">
                                {idx + 1}
                            </span>
                            <span className="text-slate-700 font-bold text-sm leading-snug">
                                {mainPart}
                            </span>
                        </div>
                        {subPart && (
                            <div className="pl-7 text-xs text-slate-400 font-medium italic">
                                {subPart}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

interface DraggableWindowProps {
    title: string;
    icon: React.ReactNode;
    content: string;
    onClose: () => void;
    initialPosition: { x: number; y: number };
    colorClass: string;
    type: 'translation' | 'hints';
}

const DraggableWindow: React.FC<DraggableWindowProps> = ({ title, icon, content, onClose, initialPosition, colorClass, type }) => {
    const [position, setPosition] = useState(initialPosition);
    const [isDragging, setIsDragging] = useState(false);
    const dragStartRef = useRef<{ x: number, y: number } | null>(null);

    const handlePointerDown = (e: React.PointerEvent) => {
        setIsDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        dragStartRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    };
    const handlePointerMove = (e: React.PointerEvent) => {
        if (isDragging && dragStartRef.current) {
            setPosition({ x: e.clientX - dragStartRef.current.x, y: e.clientY - dragStartRef.current.y });
        }
    };
    const handlePointerUp = (e: React.PointerEvent) => {
        setIsDragging(false);
        dragStartRef.current = null;
        e.currentTarget.releasePointerCapture(e.pointerId);
    };

    return (
        <div
            className={`fixed z-50 w-80 md:w-96 rounded-3xl border border-slate-200 bg-white/95 shadow-2xl backdrop-blur-xl flex flex-col overflow-hidden transition-all duration-200 animate-in zoom-in-95`}
            style={{ left: position.x, top: position.y, touchAction: 'none' }}
        >
            <div
                className={`flex items-center justify-between p-4 cursor-move select-none border-b border-slate-100 bg-slate-50/50`}
                onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
            >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    {icon} {title}
                </div>
                <div className="flex items-center gap-2">
                    <button onPointerDown={(e) => e.stopPropagation()} onClick={onClose} className="text-slate-400 hover:text-slate-900 hover:bg-slate-100 p-1.5 rounded-full transition-colors">
                        <X size={16} />
                    </button>
                </div>
            </div>
            <div className="p-4 max-h-[300px] overflow-y-auto custom-scrollbar">
                <PopupContentRenderer content={content} type={type} />
            </div>
        </div>
    );
};

const TranscriptRenderer: React.FC<{ text: string }> = ({ text }) => {
    if (!text) return null;
    const parts = text.split(/(Did you mean:.*?\?|Correction:.*?\.)/gi);

    return (
        <span className="text-xl md:text-3xl font-bold leading-tight tracking-tight cursor-text">
            {parts.map((part, index) => {
                if (part.match(/Did you mean:|Correction:/i)) {
                    const subParts = part.split(/("[^"]*")/g);
                    return (
                        <span key={index} className="block my-6 p-5 rounded-2xl bg-orange-50 border border-orange-100 text-orange-900 text-base font-medium shadow-sm relative overflow-hidden group">
                            <span className="flex items-center gap-2 text-[10px] font-black uppercase text-orange-500 mb-2 tracking-widest">
                                <Sparkles size={12} /> Teacher's Correction
                            </span>
                            {subParts.map((sub, i) =>
                                sub.startsWith('"')
                                    ? <span key={i} className="text-orange-600 font-bold bg-orange-100 px-1.5 py-0.5 rounded mx-1">{sub.replace(/"/g, '')}</span>
                                    : <span key={i}>{sub}</span>
                            )}
                        </span>
                    );
                }
                const normalParts = part.split(/("[^"]*")/g);
                return (
                    <span key={index} className="text-slate-900">
                        {normalParts.map((sub, i) =>
                            sub.startsWith('"')
                                ? <span key={i} className="text-cyan-600 font-serif italic mx-1">{sub}</span>
                                : <span key={i}>{sub}</span>
                        )}
                    </span>
                );
            })}
        </span>
    );
};

// --- MAIN COMPONENT ---
export const EnglishLiveSession: FC<EnglishLiveSessionProps> = ({ settings, onClose, onSaveSession }) => {
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting');
    const [errorMessage, setErrorMessage] = useState<string>("");
    const [isMicOn, setIsMicOn] = useState(true);
    const [isAISpeaking, setIsAISpeaking] = useState(false);

    // Subtitle & Helper State
    const [latestTranscript, setLatestTranscript] = useState<string>("");
    const [userTranscript, setUserTranscript] = useState<string>("");
    const [translation, setTranslation] = useState<string | null>(null);
    const [hints, setHints] = useState<string | null>(null);
    const [showTranslation, setShowTranslation] = useState(false);
    const [showHints, setShowHints] = useState(false);

    // --- REFS ---
    const inputContextRef = useRef<AudioContext | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const sessionRef = useRef<Promise<any> | null>(null);
    const mountedRef = useRef(true);
    const isMicOnRef = useRef(true);
    const startTimeRef = useRef(Date.now());
    const nextStartTimeRef = useRef<number>(0);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const currentTurnTranscriptRef = useRef("");
    const currentUserTranscriptRef = useRef("");
    const accumulatedTranscriptRef = useRef<string>("");
    const aiSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // --- INIT ---
    useEffect(() => {
        startSession();
        return () => {
            mountedRef.current = false;
            cleanup();
        };
    }, []);

    const cleanup = () => {
        if (sessionRef.current) {
            sessionRef.current.then((s: any) => { try { s.close(); } catch (e) { } }).catch(() => { });
        }
        inputContextRef.current?.close();
        outputContextRef.current?.close();
        audioStreamRef.current?.getTracks().forEach(track => track.stop());
        if (processorRef.current) {
            processorRef.current.disconnect();
            processorRef.current = null;
        }
    };

    const startSession = async () => {
        try {
            const activeKey = getActiveApiKey(settings);
            if (!activeKey) {
                setStatus('error');
                setErrorMessage("API Key Missing");
                return;
            }

            // 1. Audio Setup
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            inputContextRef.current = inputCtx;
            outputContextRef.current = outputCtx;
            outputNodeRef.current = outputCtx.createGain();
            outputNodeRef.current.connect(outputCtx.destination);

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            // 2. Configure AI
            const ai = new GoogleGenAI({ apiKey: activeKey });
            const voiceName = settings.voiceName || 'Puck';

            // REVERTED TO BACKUP CONFIGURATION (LinguaMasterAI-main - Kopya)
            // Model: gemini-2.5-flash-native-audio-preview-12-2025
            const modelId = 'gemini-2.5-flash-native-audio-preview-12-2025';

            const config = {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {}, // Transcription enabled
                outputAudioTranscription: {},
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
                },
                systemInstruction: `
                    ROLE: You are an expert English Tutor. 
                    INSTRUCTION: Listen to the user. Respond in clear, natural English.
                    1. When reading questions or text, ALWAYS skip any parts inside parentheses (e.g., year, source info).
                    2. If the user makes a mistake, don't just correct it. Provide a brief pedagogical analysis of why they might have made that mistake (e.g., "This is a common confusion between Present Simple and Continuous").
                    
                    If the user speaks Turkish, translate mentally and respond in English.
                    Correct mistakes kindly.
                `,
            };

            const sessionPromise = ai.live.connect({
                model: modelId,
                config: config as any,
                callbacks: {
                    onopen: async () => {
                        if (mountedRef.current) setStatus('connected');
                        if (inputCtx.state === 'suspended') await inputCtx.resume();

                        const source = inputCtx.createMediaStreamSource(stream);
                        const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                        processorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (e) => {
                            if (!isMicOn) return;
                            const inputData = e.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const pcm16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) pcm16[i] = inputData[i] * 32768;
                            const base64Data = arrayBufferToBase64(pcm16.buffer);
                            sessionPromise.then(session => {
                                session.sendRealtimeInput({
                                    media: { mimeType: 'audio/pcm;rate=16000', data: base64Data }
                                });
                            });
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        const serverContent = msg.serverContent;
                        const base64Audio = serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio && outputCtx) {
                            const audioData = base64ToUint8Array(base64Audio);
                            const currentTime = outputCtx.currentTime;
                            if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
                            try {
                                const audioBuffer = await decodeAudioData(audioData, outputCtx, 24000, 1);
                                const source = outputCtx.createBufferSource();
                                source.buffer = audioBuffer;
                                source.connect(outputNodeRef.current!);
                                source.start(nextStartTimeRef.current);
                                nextStartTimeRef.current += audioBuffer.duration;

                                setIsAISpeaking(true);
                                if (aiSpeechTimeoutRef.current) clearTimeout(aiSpeechTimeoutRef.current);
                                aiSpeechTimeoutRef.current = setTimeout(() => setIsAISpeaking(false), 2000);

                            } catch (e) { console.error(e); }
                        }

                        if (serverContent?.outputTranscription?.text) {
                            currentTurnTranscriptRef.current += serverContent.outputTranscription.text;
                            setLatestTranscript(currentTurnTranscriptRef.current);
                        }
                        if (serverContent?.inputTranscription?.text) {
                            currentUserTranscriptRef.current += serverContent.inputTranscription.text;
                            setUserTranscript(currentUserTranscriptRef.current);
                        }
                        if (serverContent?.turnComplete) {
                            const fullText = currentTurnTranscriptRef.current;
                            if (fullText) accumulatedTranscriptRef.current += `\nModel: ${fullText}`;
                            currentTurnTranscriptRef.current = "";
                            currentUserTranscriptRef.current = "";
                            setUserTranscript(""); // Clear user text on turn end
                        }
                    },
                    onclose: (e) => { if (mountedRef.current) setStatus('closed'); },
                    onerror: (err) => {
                        console.error(err);
                        if (mountedRef.current) {
                            setStatus('error');
                            setErrorMessage(err.message);
                        }
                    }
                }
            });
            sessionPromise.catch(e => { if (mountedRef.current) { setStatus('error'); setErrorMessage(e.message); } });
            sessionRef.current = sessionPromise;

        } catch (e: any) {
            console.error("Connection Failed", e);
            setStatus('error');
            setErrorMessage(e.message);
        }
    };

    const toggleMic = () => { setIsMicOn(!isMicOn); };

    const handleSaveAndExit = () => {
        const duration = (Date.now() - startTimeRef.current) / 1000;
        if (duration > 5) { // Sadece 5 saniyeden uzunsa kaydet
            onSaveSession({
                id: Date.now().toString(),
                date: new Date().toISOString(),
                durationSeconds: duration,
                subject: 'english',
                questionsSolved: 0,
                correctAnswers: 0,
                summary: `İngilizce Konuşma Pratiği (${Math.ceil(duration / 60)} dk)`,
                fullTranscript: accumulatedTranscriptRef.current,
                language: TargetLanguage.English
            });
        }
        if (sessionRef.current) sessionRef.current.then(s => { try { s.close(); } catch (e) { } }).catch(() => { });
        onClose();
    };

    return (
        <div className="fullscreen-modal bg-white text-slate-900 font-['Outfit'] flex flex-col">

            {/* BG GRAIN */}
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-50 brightness-100 contrast-150 pointer-events-none"></div>

            {/* HEADER */}
            <div className="relative z-20 flex items-center justify-between p-6 bg-white/80 backdrop-blur-md border-b border-slate-100">
                <button onClick={handleSaveAndExit} className="p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors">
                    <ChevronLeft size={24} />
                </button>
                <div className="flex flex-col items-center">
                    <h2 className="text-lg font-black tracking-tight text-slate-900">İngilizce Hocam</h2>
                    <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            {status === 'connected' ? 'LIVE' : status}
                        </span>
                    </div>
                </div>
                <div className="w-10"></div> {/* Spacer */}
            </div>

            {/* MAIN STAGE */}
            <div className="flex-1 relative z-10 flex flex-col items-center justify-center p-6 text-center">

                {/* SIRI ORB */}
                <div className="mb-12 scale-150">
                    <SiriOrb isActive={status === 'connected'} isSpeaking={isAISpeaking} />
                </div>

                {/* TRANSCRIPT AREA */}
                <div className="w-full max-w-2xl min-h-[200px] flex flex-col items-center justify-end pb-8">
                    {/* User Bubble */}
                    {userTranscript && (
                        <div className="mb-6 animate-in fade-in slide-in-from-bottom-4">
                            <span className="inline-block px-6 py-3 rounded-[2rem] bg-slate-100 text-slate-600 text-xl font-medium">
                                {userTranscript}
                            </span>
                        </div>
                    )}

                    {/* AI Text */}
                    {latestTranscript ? (
                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <TranscriptRenderer text={latestTranscript} />
                        </div>
                    ) : (
                        <div className="opacity-30 flex flex-col items-center gap-3">
                            <span className="text-sm font-bold uppercase tracking-widest text-slate-400">Dinliyorum...</span>
                        </div>
                    )}
                </div>

                {/* Action Buttons - REMOVED */}
                <div className="flex gap-3 mt-4">
                </div>

                {/* ERROR RETRY */}
                {(status === 'error' || status === 'closed') && (
                    <button onClick={() => { setStatus('connecting'); setErrorMessage(""); startSession(); }} className="mt-8 bg-slate-900 text-white px-8 py-3 rounded-full font-bold shadow-lg hover:scale-105 transition-transform">
                        Tekrar Bağlan
                    </button>
                )}
            </div>

            {/* BOTTOM BAR */}
            <div className="relative z-20 pb-12 flex justify-center items-center">
                <button
                    onClick={toggleMic}
                    className={`p-8 rounded-full transition-all duration-300 shadow-2xl flex items-center justify-center
                        ${isMicOn ? 'bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-cyan-500/30 hover:scale-105' : 'bg-slate-200 text-slate-400'}
                    `}
                >
                    {isMicOn ? <Mic size={32} /> : <MicOff size={32} />}
                </button>
            </div>

            {/* POPUPS - REMOVED */}

        </div>
    );
};
