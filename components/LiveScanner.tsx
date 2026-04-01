import React, { useEffect, useRef, useState, FC } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AppSettings } from '../types';
import { Mic, MicOff, X, Camera, SwitchCamera, Loader2, Eye, EyeOff } from 'lucide-react';
import { getActiveApiKey } from '../services/geminiService';
import { decodeAudioData } from '../utils/audioUtils';

interface LiveScannerProps {
    onClose: () => void;
    settings: AppSettings;
}

export const LiveScanner: FC<LiveScannerProps> = ({ onClose, settings }) => {
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting');
    const [errorMessage, setErrorMessage] = useState<string>("");
    const [isMicOn, setIsMicOn] = useState(true);
    const [isAISpeaking, setIsAISpeaking] = useState(false);
    const [isCameraOn, setIsCameraOn] = useState(true);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [transcript, setTranscript] = useState<string>("");

    const sessionRef = useRef<any>(null);
    const mountedRef = useRef(true);
    const isMicOnRef = useRef(true);
    const inputContextRef = useRef<AudioContext | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const nextStartTimeRef = useRef(0);
    const aiSpeechTimeoutRef = useRef<any>(null);

    // Camera refs
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const cameraStreamRef = useRef<MediaStream | null>(null);
    const frameIntervalRef = useRef<any>(null);

    useEffect(() => { isMicOnRef.current = isMicOn; }, [isMicOn]);

    useEffect(() => {
        mountedRef.current = true;
        startCamera();
        startSession();
        return () => {
            mountedRef.current = false;
            stopCamera();
            stopSession();
        };
    }, []);

    // Camera functions
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: facingMode,
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            cameraStreamRef.current = stream;
        } catch (err: any) {
            console.error("Kamera hatası:", err);
        }
    };

    const stopCamera = () => {
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach(t => t.stop());
            cameraStreamRef.current = null;
        }
        if (frameIntervalRef.current) {
            clearInterval(frameIntervalRef.current);
            frameIntervalRef.current = null;
        }
    };

    const switchCamera = async () => {
        stopCamera();
        const newMode = facingMode === 'user' ? 'environment' : 'user';
        setFacingMode(newMode);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: newMode, width: { ideal: 1280 }, height: { ideal: 720 } }
            });
            if (videoRef.current) videoRef.current.srcObject = stream;
            cameraStreamRef.current = stream;
        } catch (e) { console.error("Kamera değiştirme hatası:", e); }
    };

    const toggleCamera = () => {
        if (isCameraOn) {
            stopCamera();
            if (videoRef.current) videoRef.current.srcObject = null;
        } else {
            startCamera();
        }
        setIsCameraOn(!isCameraOn);
    };

    // Capture frame and send to Live API
    const captureAndSendFrame = () => {
        if (!videoRef.current || videoRef.current.readyState !== 4) return;
        if (!sessionRef.current || !isCameraOn) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const width = 768;
        const height = Math.round((width * video.videoHeight) / video.videoWidth);
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, width, height);
        const imageBase64 = canvas.toDataURL("image/jpeg", 0.7).split(',')[1];

        sessionRef.current.then((s: any) => {
            s.sendRealtimeInput({
                media: {
                    mimeType: 'image/jpeg',
                    data: imageBase64
                }
            });
        }).catch(() => { });
    };

    // Session
    const startSession = async () => {
        const activeKey = getActiveApiKey(settings);
        if (!activeKey) { setStatus('error'); setErrorMessage("API anahtarı bulunamadı."); return; }

        try {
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
                    systemInstruction: `
                        ROL: Sen profesyonel bir "Görsel AI Asistan" ve öğretmensin.
                        KİMLİK: Yardımsever, meraklı ve zeki bir asistansın. Kamera görüntülerini analiz edebilir, soruları çözebilir ve konuşarak açıklayabilirsin.
                        DAVRANIŞ KURALLARI:
                        1. Kullanıcı sana kamera ile bir şey gösterdiğinde, gördüğünü açıkla ve yardım et.
                        2. Eğer bir soru veya test gösterilirse, soruyu oku ve adım adım çöz. Cevabı açıkla.
                        3. Eğer bir nesne, metin veya sahne gösterilirse, kısaca tanımla.
                        4. Türkçe konuş, kısa ve net cevaplar ver.
                        5. Kullanıcı seninle sesli konuşabilir, ona da sesli yanıt ver.
                        6. Eğer görüntü net değilse veya kamera kapalıysa, "Şu an net göremiyorum, kameranı kontrol eder misin?" de.
                        7. Doğal ve samimi ol, "Tabii ki!", "Harika bir soru!" gibi ifadeler kullan.
                        DİL: Türkçe
                    `
                },
                callbacks: {
                    onopen: async () => {
                        if (mountedRef.current) setStatus('connected');
                        if (inputCtx.state === 'suspended') await inputCtx.resume();

                        // Audio input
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

                        // Start sending camera frames every 3 seconds
                        frameIntervalRef.current = setInterval(() => {
                            captureAndSendFrame();
                        }, 3000);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        // Audio output
                        const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (base64Audio && outputCtx) {
                            const audioData = base64ToUint8Array(base64Audio);
                            const currentTime = outputCtx.currentTime;
                            if (nextStartTimeRef.current < currentTime) nextStartTimeRef.current = currentTime;
                            const buffer = await decodeAudioData(audioData, outputCtx, 24000, 1);
                            const source = outputCtx.createBufferSource();
                            source.buffer = buffer;
                            source.connect(outputNodeRef.current!);
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += buffer.duration;
                            setIsAISpeaking(true);
                            if (aiSpeechTimeoutRef.current) clearTimeout(aiSpeechTimeoutRef.current);
                            aiSpeechTimeoutRef.current = setTimeout(() => setIsAISpeaking(false), 2000);
                        }

                        // Transcripts
                        const inputTranscript = (msg.serverContent?.modelTurn?.parts as any)?.find((p: any) => p.text)?.text;
                        if (inputTranscript) {
                            setTranscript(inputTranscript);
                        }

                        if (msg.serverContent?.turnComplete) {
                            setTranscript("");
                        }
                    },
                    onclose: () => setStatus('closed'),
                    onerror: (err) => {
                        console.error("Live Camera Error:", err);
                        setStatus('error');
                        setErrorMessage(err.message || "Bağlantı hatası");
                    }
                }
            });
            sessionRef.current = sessionPromise;
        } catch (e: any) { setStatus('error'); setErrorMessage(e.message); }
    };

    const stopSession = () => {
        if (frameIntervalRef.current) { clearInterval(frameIntervalRef.current); frameIntervalRef.current = null; }
        if (audioStreamRef.current) { audioStreamRef.current.getTracks().forEach(t => t.stop()); }
        if (inputContextRef.current) { try { inputContextRef.current.close(); } catch (e) { } }
        if (outputContextRef.current) { try { outputContextRef.current.close(); } catch (e) { } }
        if (sessionRef.current) { sessionRef.current.then((s: any) => s.close()).catch(() => { }); }
    };

    // Loading state
    if (status === 'connecting') {
        return (
            <div className="fullscreen-modal flex flex-col items-center justify-center bg-slate-900 text-white">
                <div className="w-20 h-20 rounded-3xl bg-purple-500/20 flex items-center justify-center mb-6">
                    <Loader2 size={32} className="animate-spin text-purple-400" />
                </div>
                <h2 className="text-2xl font-black mb-2">Kamera Başlatılıyor...</h2>
                <p className="text-slate-400 text-sm">AI ve kamera hazırlanıyor</p>
            </div>
        );
    }

    return (
        <div className="fullscreen-modal flex flex-col bg-black">
            {/* Camera View - Full Screen */}
            <div className="flex-1 relative overflow-hidden">
                {isCameraOn ? (
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                    />
                ) : (
                    <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                        <div className="text-center">
                            <EyeOff size={48} className="text-slate-600 mx-auto mb-3" />
                            <p className="text-slate-500 font-semibold">Kamera Kapalı</p>
                        </div>
                    </div>
                )}

                {/* Hidden Canvas for frame capture */}
                <canvas ref={canvasRef} style={{ display: "none" }} />

                {/* Top Bar */}
                <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center bg-gradient-to-b from-black/70 to-transparent z-10 safe-top">
                    <div className="flex items-center gap-2">
                        <div className={`w-2.5 h-2.5 rounded-full ${status === 'connected' ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`}></div>
                        <span className="text-white text-xs font-black uppercase tracking-widest">
                            {status === 'connected' ? 'CANLI' : status === 'error' ? 'HATA' : 'BAĞLANIYOR'}
                        </span>
                        {isAISpeaking && (
                            <span className="text-purple-300 text-[10px] font-bold uppercase animate-pulse ml-2">AI KONUŞUYOR</span>
                        )}
                    </div>
                    <button onClick={onClose} className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white touch-btn">
                        <X size={20} />
                    </button>
                </div>

                {/* Error Banner */}
                {status === 'error' && (
                    <div className="absolute top-20 left-4 right-4 bg-red-500/90 backdrop-blur-md rounded-2xl p-4 z-10 animate-slide-up">
                        <p className="text-white text-sm font-bold mb-2">Bağlantı Hatası</p>
                        <p className="text-red-100 text-xs">{errorMessage}</p>
                        <button onClick={startSession} className="mt-2 px-4 py-2 bg-white/20 rounded-xl text-white text-xs font-bold touch-btn">Tekrar Dene</button>
                    </div>
                )}

                {/* AI Speaking Indicator - Center Orb */}
                {isAISpeaking && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-5">
                        <div className="w-24 h-24 rounded-full bg-purple-500/20 animate-pulse-ring"></div>
                    </div>
                )}

                {/* Transcript Overlay */}
                {transcript && (
                    <div className="absolute bottom-28 left-4 right-4 z-10 animate-fade-in">
                        <div className="bg-black/60 backdrop-blur-md rounded-2xl px-5 py-3 max-w-md mx-auto">
                            <p className="text-white text-sm font-medium text-center leading-relaxed">{transcript}</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Bottom Controls */}
            <div className="bg-black/90 backdrop-blur-xl px-6 py-5 safe-bottom">
                <div className="flex items-center justify-center gap-6 max-w-sm mx-auto">
                    {/* Camera Toggle */}
                    <button
                        onClick={toggleCamera}
                        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all touch-btn ${isCameraOn ? 'bg-white/10 text-white' : 'bg-red-500/20 text-red-400'}`}
                    >
                        {isCameraOn ? <Eye size={22} /> : <EyeOff size={22} />}
                    </button>

                    {/* Mic Button - Main */}
                    <button
                        onClick={() => setIsMicOn(!isMicOn)}
                        className={`w-20 h-20 rounded-full flex items-center justify-center transition-all touch-btn shadow-xl ${isMicOn
                                ? 'bg-gradient-to-tr from-purple-500 to-pink-500 text-white shadow-purple-500/30'
                                : 'bg-slate-700 text-slate-400'
                            } ${isAISpeaking ? 'ring-4 ring-purple-400/50 animate-pulse' : ''}`}
                    >
                        {isMicOn ? <Mic size={28} /> : <MicOff size={28} />}
                    </button>

                    {/* Switch Camera */}
                    <button
                        onClick={switchCamera}
                        className="w-14 h-14 rounded-full bg-white/10 text-white flex items-center justify-center transition-all touch-btn"
                    >
                        <SwitchCamera size={22} />
                    </button>
                </div>

                {/* Status Text */}
                <p className="text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-3">
                    {status === 'connected' ? (isAISpeaking ? 'AI Konuşuyor...' : isMicOn ? 'Dinliyorum...' : 'Mikrofon Kapalı') : 'Bağlanıyor...'}
                </p>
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
