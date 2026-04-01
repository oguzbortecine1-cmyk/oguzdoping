
import React, { useEffect, useRef, useState, FC } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AppSettings, SessionRecord } from '../types';
import { Mic, MicOff, X, Activity, ChevronRight, ChevronLeft, Check, Play, Pause } from 'lucide-react';
import { decodeAudioData, downsampleBuffer } from '../utils/audioUtils';
import { getActiveApiKey } from '../services/geminiService';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure PDF Worker - USING CDN TO AVOID VITE BUNDLING ISSUES
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface LiveSessionPdfProps {
    settings: AppSettings;
    onClose: () => void;
    onSaveSession: (record: SessionRecord) => void;
}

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

// --- ORB VISUALIZER ---
const OrbVisualizer: FC<{ isSpeaking: boolean }> = ({ isSpeaking }) => {
    return (
        <div className="relative w-12 h-12 md:w-32 md:h-32 flex items-center justify-center">
            <div className={`
                w-6 h-6 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 
                blur-lg md:blur-xl opacity-80 animate-pulse transition-all duration-300
                ${isSpeaking ? 'scale-125 brightness-125' : 'scale-100 brightness-100'}
            `}></div>
            <div className={`
                absolute inset-0 border border-white/10 rounded-full animate-[spin_10s_linear_infinite]
                ${isSpeaking ? 'opacity-50' : 'opacity-20'}
            `}></div>
            <div className="absolute inset-0 flex items-center justify-center z-10">
                {isSpeaking ? (
                    <Activity className="w-3 h-3 md:w-6 md:h-6 text-white drop-shadow-lg" />
                ) : (
                    <div className="w-2 h-2 rounded-full bg-white/50"></div>
                )}
            </div>
        </div>
    );
};

export const LiveSessionPdf: FC<LiveSessionPdfProps> = ({ settings, onClose, onSaveSession }) => {
    // --- STATE ---
    const [status, setStatus] = useState<'connecting' | 'connected' | 'error' | 'closed'>('connecting');
    const [isMicOn, setIsMicOn] = useState(true);
    const [isAISpeaking, setIsAISpeaking] = useState(false);
    const aiSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // PDF STATE
    const [numPages, setNumPages] = useState<number>(0);
    const [pageNumber, setPageNumber] = useState<number>(1);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const pdfContainerRef = useRef<HTMLDivElement>(null);
    const [debugImage, setDebugImage] = useState<string | null>(null);

    // Default to window width initially to avoid 0 width on first render
    const [containerWidth, setContainerWidth] = useState<number>(
        typeof window !== 'undefined' ? Math.min(window.innerWidth - 32, 600) : 500
    );

    // --- REFS ---
    const inputContextRef = useRef<AudioContext | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const sessionRef = useRef<any>(null);
    const mountedRef = useRef(true);
    const nextStartTimeRef = useRef<number>(0);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);

    // --- ACTIONS ---
    const updateContainerWidth = () => {
        if (pdfContainerRef.current) {
            // Subtract padding (32px) from container width
            setContainerWidth(pdfContainerRef.current.clientWidth - 32);
        }
    };

    useEffect(() => {
        window.addEventListener('resize', updateContainerWidth);
        // Initial measurement
        updateContainerWidth();
        // Delay measurement to ensure layout is settled
        const t = setTimeout(updateContainerWidth, 500);
        return () => {
            window.removeEventListener('resize', updateContainerWidth);
            clearTimeout(t);
        };
    }, []);

    const sendPdfFrame = async () => {
        // Wait longer for low-end devices/mobile to ensure render completion
        await new Promise(resolve => setTimeout(resolve, 1500));

        // Attempt multiple selectors to find the correct canvas
        // react-pdf creates a canvas inside .react-pdf__Page
        let canvas = document.querySelector('.react-pdf__Page canvas') as HTMLCanvasElement;

        if (!canvas && pdfContainerRef.current) {
            canvas = pdfContainerRef.current.querySelector('canvas') as HTMLCanvasElement;
        }

        if (canvas) {
            try {
                // High quality for better OCR
                const base64DataUrl = canvas.toDataURL('image/jpeg', 0.95);
                setDebugImage(base64DataUrl); // Update debug view

                if (sessionRef.current && status === 'connected') {
                    const base64 = base64DataUrl.split(',')[1];
                    console.log("Capturing Page Visual (HD)...", base64.length, "bytes");

                    sessionRef.current.then((s: any) => {
                        s.sendRealtimeInput([{
                            media: { mimeType: 'image/jpeg', data: base64 },
                            text: `[SYSTEM] VISUAL CONTEXT: This is the visible content of PDF Page ${pageNumber}. User is looking at this. Verify question numbers visually.`
                        }]);
                    });
                    console.log("Sent PDF Frame for Page", pageNumber);
                }
            } catch (e) {
                console.error("Failed to capture PDF frame", e);
            }
        } else {
            console.warn("PDF Canvas not found - Selectors failed");
        }
    };

    const changePage = (offset: number) => {
        setPageNumber(prev => {
            const newPage = Math.min(Math.max(1, prev + offset), numPages);
            return newPage;
        });
        setSelectedOption(null);
    };

    // Trigger visual send when page changes
    useEffect(() => {
        if (status === 'connected') {
            sendPdfFrame();
        }
    }, [pageNumber, status]);


    const onDocumentLoadSuccess = ({ numPages }: { numPages: number }) => {
        setNumPages(numPages);
    };

    const toggleMic = async () => {
        // Auto-resume audio context if suspended (common on mobile/some browsers)
        if (!isMicOn && inputContextRef.current?.state === 'suspended') {
            try {
                await inputContextRef.current.resume();
                console.log("Audio Context Resumed");
            } catch (e) {
                console.error("Failed to resume audio context", e);
            }
        }
        setIsMicOn(!isMicOn);
    };

    // --- START SESSION LOGIC ---
    const startSession = async () => {
        try {
            const activeKey = getActiveApiKey(settings);
            if (!activeKey) {
                console.error("No active API key found");
                setStatus('error');
                return;
            }

            // 1. Audio Setup
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            inputContextRef.current = inputCtx;
            outputContextRef.current = outputCtx;

            const outputNode = outputCtx.createGain();
            outputNode.connect(outputCtx.destination);
            outputNodeRef.current = outputNode;

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            // SYSTEM INSTRUCTION
            let systemInstruction = `
            ROLE: You are "Oğuz Hoca", an expert Turkish teacher.
            CONTEXT: You receive IMAGES of a PDF page. You MUST rely *100%* on the image content.
            
            CRITICAL RULES:
            1. **NO HALLUCINATION:** If the user asks for "Question 1", but the image shows "Question 2" and "4", you MUST say: "Bu sayfada 1. soru yok, şu an 2. ve 4. soruları görüyorum."
            2. **VERIFY FIRST:** Before answering, explicitly state what number you see on the screen (e.g., "Evet, burada 2. soruyu görüyorum...").
            3. **READ EXACTLY:** Read the question text word-for-word from the image before solving. Do NOT change the words.
            4. **LANGUAGE:** Speak ONLY in TURKISH.
            5. **TONE:** Encouraging, authoritative ("Bak şimdi aslanım...").
            `;

            // 3. Configure AI
            const ai = new GoogleGenAI({ apiKey: activeKey });
            let voiceName = settings.voiceName || 'Puck';

            const config = {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } },
                },
                systemInstruction: systemInstruction,
            };

            const tools = [
                {
                    functionDeclarations: [
                        {
                            name: "nextPage",
                            description: "Move to the next page of the PDF document.",
                        },
                        {
                            name: "previousPage",
                            description: "Move to the previous page of the PDF document.",
                        }
                    ]
                }
            ];

            const modelId = settings.audioModel || 'models/gemini-2.0-flash-exp';

            // 4. Connect
            const sessionPromise = ai.live.connect({
                model: modelId,
                config: { ...config, tools: tools } as any,
                callbacks: {
                    onopen: async () => {
                        if (mountedRef.current) setStatus('connected');
                        if (inputCtx.state === 'suspended') await inputCtx.resume();

                        // Audio Processing Setup
                        const source = inputCtx.createMediaStreamSource(stream);
                        const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                        processorRef.current = scriptProcessor;

                        scriptProcessor.onaudioprocess = (e) => {
                            if (!isMicOn) return;
                            try {
                                const inputData = e.inputBuffer.getChannelData(0);
                                let pcm16;
                                if (inputCtx.sampleRate !== 16000) {
                                    pcm16 = downsampleBuffer(inputData, inputCtx.sampleRate, 16000);
                                } else {
                                    const l = inputData.length;
                                    pcm16 = new Int16Array(l);
                                    for (let i = 0; i < l; i++) pcm16[i] = inputData[i] * 32768;
                                }
                                const base64Data = arrayBufferToBase64(pcm16.buffer as ArrayBuffer);
                                sessionPromise.then(session => {
                                    session.sendRealtimeInput({
                                        media: { mimeType: 'audio/pcm;rate=16000', data: base64Data }
                                    });
                                });
                            } catch (err) { /* ignore */ }
                        };

                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        // Tool Calls
                        if (msg.toolCall) {
                            const functionCalls = msg.toolCall.functionCalls;
                            const responses: Array<{ id: string | undefined, name: string | undefined, result: { status: string } }> = [];
                            for (const call of (functionCalls ?? [])) {
                                let result = { status: 'ok' };
                                console.log(`[TOOL] AI called: ${call.name}`);
                                if (call.name === 'nextPage') {
                                    changePage(1);
                                    result = { status: 'moved_next' };
                                } else if (call.name === 'previousPage') {
                                    changePage(-1);
                                    result = { status: 'moved_prev' };
                                }
                                responses.push({ id: call.id, name: call.name, result });
                            }
                            sessionPromise.then(s => s.sendToolResponse({ functionResponses: responses }));
                            return;
                        }

                        // Audio Response
                        if (msg.serverContent && msg.serverContent.modelTurn) {
                            const parts = msg.serverContent.modelTurn.parts;
                            for (const part of (parts ?? [])) {
                                if (part.inlineData && part.inlineData.mimeType?.startsWith('audio/pcm')) {
                                    const pcmData = base64ToUint8Array(part.inlineData.data!);
                                    if (outputCtx && outputNodeRef.current) {
                                        try {
                                            const audioBuffer = await decodeAudioData(pcmData, outputCtx, 24000, 1);
                                            const source = outputCtx.createBufferSource();
                                            source.buffer = audioBuffer;
                                            source.connect(outputNodeRef.current);
                                            source.start(Math.max(outputCtx.currentTime, nextStartTimeRef.current));
                                            nextStartTimeRef.current = Math.max(outputCtx.currentTime, nextStartTimeRef.current) + audioBuffer.duration;
                                        } catch (e) { console.error(e); }
                                    }
                                    if (!isAISpeaking) setIsAISpeaking(true);
                                    if (aiSpeechTimeoutRef.current) clearTimeout(aiSpeechTimeoutRef.current);
                                    aiSpeechTimeoutRef.current = setTimeout(() => setIsAISpeaking(false), 2000);
                                }
                            }
                        }
                    },
                    onclose: () => { if (mountedRef.current) setStatus('closed'); },
                    onerror: (err) => { console.error("Live Error", err); if (mountedRef.current) setStatus('error'); }
                }
            });
            sessionRef.current = sessionPromise;

        } catch (e) {
            console.error("Connection Failed", e);
            setStatus('error');
        }
    };

    useEffect(() => {
        startSession();
        return () => {
            mountedRef.current = false;
            if (sessionRef.current) sessionRef.current.then((s: any) => { try { s.close(); } catch (e) { } });
            inputContextRef.current?.close();
            outputContextRef.current?.close();
            audioStreamRef.current?.getTracks().forEach(track => track.stop());
            processorRef.current?.disconnect();
        };
    }, []);


    // --- RENDER ---
    return (
        <div className="fullscreen-modal bg-[#0a0a0a] text-white font-['Outfit'] flex flex-col">
            {/* AMBIENT BACKGROUND */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[120px]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-900/10 rounded-full blur-[120px]"></div>
            </div>

            {/* HEADER */}
            <div className="relative z-20 flex items-center justify-between p-3 md:p-6 bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md">
                        <Activity className={`w-5 h-5 text-indigo-500 ${status === 'connected' ? 'animate-pulse' : ''}`} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold tracking-tight">PDF Ders: Oğuz Hoca</h2>
                        <span className="text-[10px] text-white/50 font-medium uppercase tracking-wider">
                            {status === 'connected' ? 'CANLI' : 'BAĞLANIYOR...'}
                        </span>
                    </div>
                </div>
                <button onClick={onClose} className="p-2 rounded-full bg-white/5 hover:bg-red-500/20 text-white/70 hover:text-red-500 transition-all">
                    <X size={18} />
                </button>
            </div>

            {/* MAIN CONTENT ROW */}
            <div className="flex-1 overflow-hidden flex flex-col md:flex-row gap-4 p-4 pt-0">

                {/* PDF VIEWER CONTAINER */}
                <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl overflow-hidden relative flex flex-col min-h-[300px]" ref={pdfContainerRef}>
                    <div className="flex-1 overflow-auto flex flex-col justify-center items-center p-4 bg-slate-900/50">

                        {/* DEBUG INFO & CONTROLS */}
                        <div className="flex items-center gap-4 mb-2">
                            <div className="text-xs text-slate-500">
                                Sayfa: {pageNumber} / {numPages || '-'}
                            </div>
                            <button
                                onClick={() => {
                                    console.log("Manual visual trigger...");
                                    sendPdfFrame();
                                }}
                                className="px-3 py-1 bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-300 text-xs rounded border border-indigo-500/30 transition-colors flex items-center gap-1"
                            >
                                <Activity size={12} /> Görseli Analiz Et
                            </button>
                        </div>

                        {/* REACT-PDF */}
                        <Document
                            file="/soru.pdf"
                            onLoadSuccess={onDocumentLoadSuccess}
                            onLoadError={(error: any) => console.error("PDF Load Error:", error)}
                            className="shadow-2xl mb-4"
                            loading={<div className="text-white animate-pulse">PDF Hazırlanıyor...</div>}
                            error={
                                <div className="flex flex-col items-center gap-2 p-4 text-center">
                                    <div className="text-red-500 font-bold">Görüntüleme Hatası</div>
                                    <p className="text-xs text-slate-400">PDF yüklenemedi. Aşağıdaki butonu kullanın.</p>
                                    <a href="/soru.pdf" target="_blank" className="px-4 py-2 bg-white/10 rounded hover:bg-white/20 text-sm mt-2">
                                        Dosyayı İndir / Aç
                                    </a>
                                </div>
                            }
                        >
                            <Page
                                key={`page_${pageNumber}`}
                                pageNumber={pageNumber}
                                width={containerWidth}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                                className="border border-white/20 shadow-2xl rounded-sm bg-white"
                                onLoadSuccess={async (page: any) => {
                                    // SAFELY EXTRACT TEXT
                                    try {
                                        // Attempt to get text content via standard API
                                        const textContent = await page.getTextContent();
                                        if (textContent) {
                                            const text = textContent.items.map((item: any) => item.str).join(' ');
                                            console.log(`Page ${pageNumber} Text Length:`, text.length);

                                            // Send text context to AI immediately
                                            if (sessionRef.current && status === 'connected') {
                                                sessionRef.current.then((s: any) => {
                                                    s.sendRealtimeInput([{
                                                        text: `[SYSTEM] CONTEXT UPDATE: User is on Page ${pageNumber}. The extracted text content of this page is: """${text}""". Use this text to identify questions (e.g. "1. Soru") and answers. Combine this with visual data.`
                                                    }]);
                                                });
                                            }
                                        }
                                    } catch (err) {
                                        console.warn("Text extraction warning (non-fatal):", err);
                                    }
                                }}
                            />
                        </Document>

                    </div>

                    {/* PDF CONTROLS */}
                    <div className="h-16 bg-black/40 backdrop-blur-md border-t border-white/10 flex items-center justify-between px-6">
                        <button
                            onClick={() => changePage(-1)}
                            disabled={pageNumber <= 1}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            <ChevronLeft />
                        </button>

                        <span className="font-mono font-bold text-lg">{pageNumber} / {numPages}</span>

                        <button
                            onClick={() => changePage(1)}
                            disabled={pageNumber >= numPages}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                        >
                            <ChevronRight />
                        </button>
                    </div>
                </div>

                {/* SIDEBAR: CONTROLS & ANSWERS */}
                <div className="w-full md:w-80 flex flex-col gap-4">

                    {/* VISUALIZER */}
                    <div className="h-32 md:h-48 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                        <OrbVisualizer isSpeaking={isAISpeaking} />
                    </div>

                    {/* ANSWER PAD */}
                    <div className="flex-1 min-h-[150px] rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col gap-3">
                        <h3 className="text-sm font-bold text-white/50 uppercase tracking-wider mb-2">Cevap Ver</h3>
                        <div className="grid grid-cols-5 md:flex md:flex-col gap-2 h-full">
                            {['A', 'B', 'C', 'D', 'E'].map(opt => (
                                <button
                                    key={opt}
                                    onClick={() => {
                                        setSelectedOption(opt);
                                        if (sessionRef.current) {
                                            sessionRef.current.then((s: any) => s.sendRealtimeInput([{ text: `[USER ANSWER]: I choose option ${opt}. Check if it is correct.` }]));
                                        }
                                    }}
                                    className={`
                                    rounded-xl font-bold text-xl transition-all border flex items-center justify-center md:flex-1 md:py-2
                                    ${selectedOption === opt
                                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                                            : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'}
                                `}
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* DOCK */}
                    <div className="h-20 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center gap-4 shrink-0">
                        <button
                            onClick={toggleMic}
                            className={`p-4 rounded-full transition-all shadow-xl hover:scale-105 active:scale-95 ${isMicOn ? 'bg-indigo-500 text-white shadow-indigo-500/30' : 'bg-red-500/20 text-red-500 border border-red-500/30'}`}
                        >
                            {isMicOn ? <Mic size={24} /> : <MicOff size={24} />}
                        </button>
                    </div>

                    {/* AI VISION DEBUG PREVIEW - SAFE TO RENDER NOW */}
                    {debugImage && (
                        <div className="absolute bottom-4 left-4 z-50 p-2 bg-black/80 rounded-lg border border-white/20 shadow-2xl w-32 md:w-48 pointer-events-none">
                            <div className="text-[10px] text-white/70 mb-1 uppercase tracking-wider font-bold">AI'ın Gördüğü:</div>
                            <img src={debugImage} alt="AI Debug View" className="w-full h-auto rounded border border-white/10 opacity-80" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
