
import React, { useEffect, useRef, useState, FC } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { AppSettings, SpeakingStyle, SessionRecord } from '../types';
import { Mic, MicOff, X, Activity, ChevronLeft, ChevronRight, Play, Pause, Save, Check, BookOpen, Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react';
import { decodeAudioData, downsampleBuffer } from '../utils/audioUtils';


import { getActiveApiKey, rotateApiKey } from '../services/geminiService';

// ... (imports remain the same)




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

// --- RICH TEXT RENDERER (Updated for Light Theme) ---
const RichTextRenderer: FC<{ text: string }> = ({ text }) => {
    if (!text) return null;
    const parts = text.split(/(<u>.*?<\/u>|_[^_]+?_|----|\(\d+\..*?bağlantılı.*?\))/gi).filter(p => p !== undefined && p !== "");

    return (
        <p className="text-sm md:text-base text-slate-700 leading-relaxed font-medium whitespace-pre-wrap tracking-wide font-['Outfit']">
            {parts.map((part, index) => {
                if (part === '----') {
                    return <span key={index} className="inline-block px-4 py-0.5 mx-1 border-b-2 border-indigo-500 text-indigo-600 font-bold italic bg-indigo-50">........</span>;
                }
                if (part.startsWith('<u>') && part.endsWith('</u>')) {
                    const content = part.replace(/<\/?u>/g, '');
                    return <u key={index} className="underline decoration-indigo-500 decoration-2 underline-offset-4 text-indigo-700 font-bold">{content}</u>;
                }
                if (part.startsWith('_') && part.endsWith('_')) {
                    const content = part.slice(1, -1);
                    return <u key={index} className="underline decoration-orange-500 decoration-2 underline-offset-4 text-orange-700 font-bold">{content}</u>;
                }
                if (part.startsWith('(') && part.toLowerCase().includes('bağlantılı')) {
                    return (
                        <span key={index} className="inline-block px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-indigo-600 text-xs font-bold my-2">
                            <span className="flex items-center gap-2">
                                <Activity size={12} />
                                {part}
                            </span>
                        </span>
                    );
                }
                return <span key={index}>{part}</span>;
            })}
        </p>
    );
};

interface LiveSessionProps {
    settings: AppSettings;
    initialContext?: string;
    onClose: () => void;
    onSaveVocabulary?: (word: string, context: string) => void;
    onOpenGameArena?: () => void;
    onSaveSession: (record: SessionRecord) => void;
    subject?: string;
}

export const LiveSession: FC<LiveSessionProps> = ({ settings, initialContext, onClose, onSaveVocabulary, onOpenGameArena, onSaveSession, subject: propSubject }) => {
    // --- STATE ---
    const [status, setStatus] = useState<'connecting' | 'connected' | 'reconnecting' | 'error' | 'closed'>('connecting');
    const [errorMessage, setErrorMessage] = useState<string>("");
    const [aiText, setAiText] = useState(""); // AI Text Response State
    const [retryCount, setRetryCount] = useState(0);
    const maxRetries = 3;

    const [isMicOn, setIsMicOn] = useState(true);
    const subject = propSubject || (settings.focusTopic === 'science' ? 'science' : settings.focusTopic === 'turkish' ? 'turkish' : 'literature');

    // CONTENT STATE
    const [contentList, setContentList] = useState<any[]>([]);
    const contentListRef = useRef<any[]>([]);
    const updateContentList = (items: any[]) => { setContentList(items); contentListRef.current = items; };
    const [activeContentIndex, setActiveContentIndex] = useState<number>(0);
    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isAISpeaking, setIsAISpeaking] = useState(false);
    const aiSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // RESULTS STATE
    const [correctCount, setCorrectCount] = useState(0);
    const [wrongCount, setWrongCount] = useState(0);
    const [showResults, setShowResults] = useState(false);

    const DISCORD_WEBHOOK_URL = "https://discord.com/api/webhooks/1461372481763016734/eerikn68q6f7zxivZMd_K9kQB9E_-osiDgjtMmueaTbBgbdtH8QZlrYrPcbucgC33Pub";

    const [isUserSpeaking, setIsUserSpeaking] = useState(false);
    const userSpeechTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isMicOnRef = useRef(true);
    const [imageError, setImageError] = useState(false);
    const [resumeData, setResumeData] = useState<any>(null);

    // --- REFS ---
    const inputContextRef = useRef<AudioContext | null>(null);
    const outputContextRef = useRef<AudioContext | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const sessionRef = useRef<any>(null);
    const mountedRef = useRef(true);
    const nextStartTimeRef = useRef<number>(0);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);

    useEffect(() => {
        setImageError(false);
    }, [activeContentIndex]);

    // --- PERSISTENCE ---
    const checkResumeData = () => {
        const saved = localStorage.getItem(`lingua_resume_${subject}`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed && typeof parsed.index === 'number' && parsed.index > 0) {
                    setResumeData(parsed);
                } else {
                    setResumeData(null);
                }
            } catch (e) {
                setResumeData(null);
            }
        } else {
            setResumeData(null);
        }
    };

    useEffect(() => { checkResumeData(); }, [subject, activeContentIndex]);

    useEffect(() => {
        if (contentList.length > 0 && activeContentIndex > 0 && !showResults) {
            const state = {
                index: activeContentIndex,
                correct: correctCount,
                wrong: wrongCount,
                selected: selectedOption,
                timestamp: Date.now()
            };
            localStorage.setItem(`lingua_resume_${subject}`, JSON.stringify(state));
        }
    }, [activeContentIndex, correctCount, wrongCount, subject, contentList.length, showResults, selectedOption]);

    const handleManualResume = () => {
        if (!resumeData) return;
        const targetIndex = resumeData.index;
        if (!contentList[targetIndex]) {
            setResumeData(null);
            return;
        }

        setActiveContentIndex(targetIndex);
        setCorrectCount(resumeData.correct);
        setWrongCount(resumeData.wrong);
        setSelectedOption(resumeData.selected || null);

        if (sessionRef.current) {
            // sessionRef.current.then((s: any) => {
            //     const prompt = `[SİSTEM - DEVAM ETME]: Öğrenci bu derse daha önce başlamıştı ve şu an ${targetIndex}. kısımdan itibaren devam ediyor. Lütfen "Kaldığımız yerden hızı kesmeden devam edelim" diyerek mevcut soruyu veya konuyu hatırlatarak söze gir.`;
            //     s.send({ parts: [{ text: prompt }] });
            // });
        }
        setResumeData(null);
    };

    // --- PARSING ---
    const parseQuestions = (text: string, answersText: string) => {
        const finalContent: any[] = [];
        const answers: Record<string, string> = {};
        const ansRegex = /(\d+)[\.\)]\s*([A-E])/g;
        let p;
        while ((p = ansRegex.exec(answersText)) !== null) {
            answers[p[1]] = p[2].trim();
        }

        const normalizedText = text.replace(/\r\n/g, '\n');
        const qStartRegex = /(?:^|\n)\s*(\d+)\.\s*(?:Soru)?/gi;
        const matches = Array.from(normalizedText.matchAll(qStartRegex));

        const firstMatchIndex = matches.length > 0 ? matches[0].index! : normalizedText.length;
        const introText = normalizedText.slice(0, firstMatchIndex).trim();
        if (introText) {
            finalContent.push({ id: 'intro_0', type: 'lecture', title: 'Giriş', questionText: introText });
        }

        for (let i = 0; i < matches.length; i++) {
            const match = matches[i];
            const startPos = match.index!;
            const endPos = (i + 1 < matches.length) ? matches[i + 1].index! : normalizedText.length;
            const block = normalizedText.slice(startPos, endPos).trim();
            if (!block) continue;

            const headerMatch = block.match(/^(\d+)\.\s*(?:Soru)?/i);
            const qId = headerMatch ? headerMatch[1] : `note_${i}`;
            const headerLength = headerMatch ? headerMatch[0].length : 0;
            const content = block.slice(headerLength).trim();

            const optMarkerRegex = /(?:\s|^)([A-E])\)\s*/g;
            const parts = content.split(optMarkerRegex);
            const questionText = (parts[0] || "").trim();
            const options: any[] = [];

            for (let j = 1; j < parts.length; j += 2) {
                if (parts[j] && parts[j + 1] !== undefined) {
                    options.push({ id: parts[j].toUpperCase(), text: parts[j + 1].trim() });
                }
            }

            if (options.length >= 2) {
                finalContent.push({ id: qId, type: 'question', title: `Soru #${qId}`, questionText: questionText, options: options, correctAnswer: answers[qId] });
            } else {
                finalContent.push({ id: `text_${qId}`, type: 'lecture', title: 'Okuma Parçası', questionText: block });
            }
        }
        return finalContent;
    };

    // --- NAVIGATION ---
    const handlePreviousContent = () => {
        if (contentListRef.current.length === 0) return;
        const prevIndex = (activeContentIndex - 1 + contentListRef.current.length) % contentListRef.current.length;
        setActiveContentIndex(prevIndex);
        setSelectedOption(null);
        setAiText(""); // Reset AI text
        // if (sessionRef.current) {
        //     sessionRef.current.then((s: any) => {
        //         const nextItem = contentList[prevIndex];
        //         const prompt = nextItem.type === 'lecture'
        //             ? `[SİSTEM] Kullanıcı bir önceki konuya döndü: "${nextItem.content}".`
        //             : `[SİSTEM] Kullanıcı bir önceki soruya döndü (Soru #${nextItem.id}).`;
        //         s.send({ parts: [{ text: prompt }] });
        //     });
        // }
    };

    const handleNextContent = () => {
        if (contentListRef.current.length === 0) return;
        const nextIndex = (activeContentIndex + 1) % contentListRef.current.length;
        setActiveContentIndex(nextIndex);
        setSelectedOption(null);
        setAiText(""); // Reset AI text for new question
        // if (sessionRef.current) {
        //     sessionRef.current.then((s: any) => {
        //         const nextItem = contentList[nextIndex];
        //         const prompt = nextItem.type === 'lecture'
        //             ? `[SİSTEM] Yeni konuya geçtik: "${nextItem.content}".`
        //             : `[SİSTEM] Yeni soruya geçtik (Soru #${nextItem.id}).`;
        //         s.send({ parts: [{ text: prompt }] });
        //     });
        // }
    };

    const toggleMic = () => {
        const newState = !isMicOn;
        setIsMicOn(newState);
        isMicOnRef.current = newState;
    };

    const sendDiscordStats = async () => {
        try {
            const subjectLabels: Record<string, string> = { 'turkish': 'Live Türkçe', 'science': 'Live Fen', 'social': 'Live Sosyal', 'literature': 'Live Edebiyat', 'religion': 'Live Din' };
            const label = subjectLabels[subject || ''] || 'Live Ders';
            const payload = {
                embeds: [{
                    title: `🎓 ${label} Tamamlandı`,
                    color: correctCount >= wrongCount ? 0x10b981 : 0xef4444,
                    fields: [
                        { name: "Konu", value: label, inline: true },
                        { name: "Doğru Sayısı", value: `✅ ${correctCount}`, inline: true },
                        { name: "Yanlış Sayısı", value: `❌ ${wrongCount}`, inline: true },
                        { name: "Tarih", value: new Date().toLocaleString('tr-TR'), inline: false }
                    ],
                    footer: { text: "oguzcatli - Canlı Ders Raporu" }
                }]
            };
            await fetch(DISCORD_WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
        } catch (e) { console.error(e); }
    };

    // --- START SESSION ---
    const startSession = async () => {
        try {
            setStatus('connecting');
            setErrorMessage("");

            const activeKey = getActiveApiKey(settings);
            if (!activeKey) {
                setErrorMessage("API Anahtarı bulunamadı. Lütfen ayarlardan bir anahtar ekleyin.");
                setStatus('error');
                return;
            }

            // Audio Setup
            const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            inputContextRef.current = inputCtx;
            outputContextRef.current = outputCtx;
            const outputNode = outputCtx.createGain();
            outputNode.connect(outputCtx.destination);
            outputNodeRef.current = outputNode;

            // Mic
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;

            // Content Loading (Logic Preserved)
            let yksContext = "";
            let parsedQuestions: any[] = [];
            const savedMemory = localStorage.getItem('oguz_hoca_memory');
            const userMemory = savedMemory ? JSON.parse(savedMemory) : [];
            const memoryContext = userMemory.length > 0 ? `\n[HAFIZA/GEÇMİŞ]: Öğrenci hakkında bildiklerin:\n- ${userMemory.join('\n- ')}\n` : "";
            yksContext += memoryContext;

            const customQuestions = localStorage.getItem('custom_questions_text');
            const customAnswers = localStorage.getItem('custom_answers_text');

            // ... (Keeping exact data loading logic for subjects) ...
            // Simplified for brevity in this rewrite, assuming logic is same as original file
            // I will inject the exact subject logic blocks here to ensure functionality

            if (subject === 'science') {
                try {
                    const res = await fetch('/all_questions.json');
                    if (res.ok) {
                        const allQuestions = await res.json();
                        const scienceQuestions = allQuestions.filter((q: any) => q.category === 'science');
                        parsedQuestions = scienceQuestions.map((q: any) => ({
                            id: q.id, type: 'question', title: `Fen Bilimleri`, questionText: q.text, questionImage: q.image,
                            options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                            correctAnswer: String.fromCharCode(65 + q.correctOption)
                        }));
                        yksContext += `\n[MEVCUT DERS]: FEN BİLİMLERİ\n[SORULAR]:\n${JSON.stringify(parsedQuestions, null, 2)}\n`;
                        updateContentList([{ id: 'intro', title: "Ders Başlangıcı", type: "lecture", questionText: `Merhaba! Ben Fen hocanız. ${parsedQuestions.length} soru çözeceğiz.` }, ...parsedQuestions]);
                    } else throw new Error("API error");
                } catch (e) { updateContentList([{ id: 'err', type: 'lecture', content: 'Fen soruları yüklenemedi.' }]); }
            } else if (subject === 'turkish') {
                try {
                    const res = await fetch('/all_questions.json');
                    if (res.ok) {
                        const allQuestions = await res.json();
                        const questions = allQuestions.filter((q: any) => q.category === 'turkish').sort(() => 0.5 - Math.random()).slice(0, 10);
                        parsedQuestions = questions.map((q: any) => ({
                            id: q.id, type: 'question', title: `Türkçe`, questionText: q.text, questionImage: q.image,
                            options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                            correctAnswer: String.fromCharCode(65 + q.correctOption)
                        }));
                        yksContext += `\n[MEVCUT DERS]: TÜRKÇE\n[SORULAR]:\n${JSON.stringify(parsedQuestions, null, 2)}\n`;
                        updateContentList([{ id: 'intro', title: "Ders Başlangıcı", type: "lecture", questionText: `Merhaba! Türkçe dersine hoş geldiniz.` }, ...parsedQuestions]);
                    }
                } catch (e) { updateContentList([{ id: 'err', type: 'lecture', content: 'Türkçe soruları yüklenemedi.' }]); }
            } else if (subject === 'social') {
                try {
                    const res = await fetch('/all_questions.json');
                    if (res.ok) {
                        const allQuestions = await res.json();
                        const questions = allQuestions.filter((q: any) => q.category === 'social').sort(() => 0.5 - Math.random()).slice(0, 10);
                        parsedQuestions = questions.map((q: any) => ({
                            id: q.id, type: 'question', title: `Sosyal Bilgiler`, questionText: q.text, questionImage: q.image,
                            options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                            correctAnswer: String.fromCharCode(65 + q.correctOption)
                        }));
                        yksContext += `\n[MEVCUT DERS]: SOSYAL BİLİMLER\n[SORULAR]:\n${JSON.stringify(parsedQuestions, null, 2)}\n`;
                        updateContentList([{ id: 'intro', title: "Ders Başlangıcı", type: "lecture", questionText: `Merhaba! Sosyal Bilgiler dersindeyiz.` }, ...parsedQuestions]);
                    }
                } catch (e) { updateContentList([{ id: 'err', type: 'lecture', content: 'Sosyal soruları yüklenemedi.' }]); }
            } else if (subject === 'religion') {
                try {
                    const res = await fetch('/all_questions.json');
                    if (res.ok) {
                        const allQuestions = await res.json();
                        const questions = allQuestions.filter((q: any) => q.category === 'religion').sort(() => 0.5 - Math.random()).slice(0, 10);
                        parsedQuestions = questions.map((q: any) => ({
                            id: q.id, type: 'question', title: `Din Kültürü`, questionText: q.text, questionImage: q.image,
                            options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                            correctAnswer: String.fromCharCode(65 + q.correctOption)
                        }));
                        yksContext += `\n[MEVCUT DERS]: DİN KÜLTÜRÜ\n[SORULAR]:\n${JSON.stringify(parsedQuestions, null, 2)}\n`;
                        updateContentList([{ id: 'intro', title: "Ders Başlangıcı", type: "lecture", questionText: `Selamünaleyküm! Din Kültürü dersindeyiz.` }, ...parsedQuestions]);
                    }
                } catch (e) { updateContentList([{ id: 'err', type: 'lecture', content: 'Din soruları yüklenemedi.' }]); }
            } else if (customQuestions && customQuestions.length > 10) {
                yksContext += `\n[SORULAR]:\n${customQuestions}\n`;
                parsedQuestions = parseQuestions(customQuestions, customAnswers || "");
                updateContentList(parsedQuestions);
                if (customAnswers) yksContext += `\n[CEVAPLAR]:\n${customAnswers}\n`;
            } else {
                try {
                    const res = await fetch('/all_questions.json');
                    if (res.ok) {
                        const allQuestions = await res.json();
                        const questions = allQuestions.filter((q: any) => q.category === 'literature').sort(() => 0.5 - Math.random()).slice(0, 10);
                        parsedQuestions = questions.map((q: any) => ({
                            id: q.id, type: 'question', title: `Edebiyat`, questionText: q.text, questionImage: q.image,
                            options: q.options.map((opt: string, idx: number) => ({ id: String.fromCharCode(65 + idx), text: opt })),
                            correctAnswer: String.fromCharCode(65 + q.correctOption)
                        }));
                        yksContext += `\n[MEVCUT DERS]: EDEBİYAT\n[SORULAR]:\n${JSON.stringify(parsedQuestions, null, 2)}\n`;
                        updateContentList([{ id: 'intro', title: "Ders Başlangıcı", type: "lecture", questionText: `Merhaba! Edebiyat dersindeyiz.` }, ...parsedQuestions]);
                    }
                } catch (e) { updateContentList([{ id: 'err', type: 'lecture', content: 'Edebiyat soruları yüklenemedi.' }]); }
            }

            // AI Configuration
            const ai = new GoogleGenAI({ apiKey: activeKey });
            let voiceName = settings.voiceName || 'Puck';

            // REVERTED TO BACKUP CONFIGURATION (LinguaMasterAI-main - Kopya)
            const modelId = settings.audioModel || 'gemini-2.5-flash-native-audio-preview-12-2025';

            const config = {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {}, // Transcription enabled
                outputAudioTranscription: {},
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceName } } },
                systemInstruction: `
                    ROLE: Sen uzman bir YKS (TYT/AYT) öğretmenisin.
                    GÖREVİN: Öğrenciye ekrandaki soruları çözdürmek, konuları anlatmak ve doğrusunu öğretmek.
                    
                    DAVRANIŞ KURALLARI:
                    1. Önce konuyu veya soruyu kısaca özetle.
                    2. Öğrenci bir şıkkı seçtiğinde (SİSTEM BİLGİSİ olarak gelir), ona anında dönüt ver.
                    3. DOĞRU ise: Tebrik et ve neden doğru olduğunu kısaca belirt.
                    4. YANLIŞ ise: "Maalesef yanlış," de ve doğru cevabı, konusunu ve çözüm yolunu detaylıca anlat.
                    5. Samimi, motive edici ve öğretici bir üslup kullan.
                    
                    KONULAR:
                    - Matematik, Türkçe, Fen, Sosyal
                    
                    CONTEXT (Sorular ve Konu İçeriği):
                    ${yksContext}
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
                            if (!isMicOnRef.current) return;
                            try {
                                const inputData = e.inputBuffer.getChannelData(0);
                                let sum = 0;
                                for (let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
                                if (Math.sqrt(sum / inputData.length) > 0.02) {
                                    setIsUserSpeaking(true);
                                    if (userSpeechTimeoutRef.current) clearTimeout(userSpeechTimeoutRef.current);
                                    userSpeechTimeoutRef.current = setTimeout(() => setIsUserSpeaking(false), 500);
                                }

                                let pcm16;
                                if (inputCtx.sampleRate !== 16000) pcm16 = downsampleBuffer(inputData, inputCtx.sampleRate, 16000);
                                else {
                                    pcm16 = new Int16Array(inputData.length);
                                    for (let i = 0; i < inputData.length; i++) pcm16[i] = inputData[i] * 32768;
                                }
                                sessionPromise.then(s => s.sendRealtimeInput({ media: { mimeType: 'audio/pcm;rate=16000', data: arrayBufferToBase64(pcm16.buffer as ArrayBuffer) } }));
                            } catch (err) { }
                        };
                        source.connect(scriptProcessor);
                        scriptProcessor.connect(inputCtx.destination);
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
                        if (msg.serverContent?.modelTurn) {
                            for (const part of (msg.serverContent.modelTurn.parts ?? [])) {
                                // REMOVED part.text handling to hide internal thoughts ("Initiating...", etc.)
                                // We now rely ONLY on outputTranscription for the text display.

                                if (part.inlineData?.mimeType?.startsWith('audio/pcm')) {
                                    const pcmData = base64ToUint8Array(part.inlineData.data!);
                                    if (outputCtx && outputNodeRef.current) {
                                        const buffer = await decodeAudioData(pcmData, outputCtx, 24000, 1);
                                        const source = outputCtx.createBufferSource();
                                        source.buffer = buffer;
                                        source.connect(outputNodeRef.current);
                                        source.start(Math.max(outputCtx.currentTime, nextStartTimeRef.current));
                                        nextStartTimeRef.current = Math.max(outputCtx.currentTime, nextStartTimeRef.current) + buffer.duration;
                                    }
                                    setIsAISpeaking(true);
                                    if (aiSpeechTimeoutRef.current) clearTimeout(aiSpeechTimeoutRef.current);
                                    aiSpeechTimeoutRef.current = setTimeout(() => setIsAISpeaking(false), 2000);
                                }
                            }
                        }

                        // CAPTURE AUDIO TRANSCRIPTION (Like EnglishLiveSession)
                        const outText = msg.serverContent?.outputTranscription?.text;
                        if (outText) {
                            setAiText(prev => prev + outText);
                        }
                    },
                    onclose: () => { if (mountedRef.current) setStatus('closed'); },
                    onerror: (err) => {
                        console.error("Live Error", err);
                        if (mountedRef.current) {
                            setStatus('error');
                            setErrorMessage("Bağlantı kesildi. (WebSocket Error)");
                        }
                    }
                }
            });

            sessionRef.current = sessionPromise;

        } catch (e: any) {
            console.error("Connection Failed", e);
            setStatus('error');
            if (e.message?.includes('403') || e.message?.includes('quota')) {
                setErrorMessage("API Kotası aşıldı veya yetkisiz erişim. Lütfen API anahtarınızı kontrol edin.");
            } else {
                setErrorMessage(`Bağlantı hatası: ${e.message || "Bilinmeyen hata"}`);
            }
        }
    };

    useEffect(() => {
        startSession();
        return () => {
            mountedRef.current = false;
            sessionRef.current?.then((s: any) => { try { s.close(); } catch (e) { } });
            inputContextRef.current?.close();
            outputContextRef.current?.close();
            audioStreamRef.current?.getTracks().forEach(t => t.stop());
            if (processorRef.current) processorRef.current.disconnect();
        };
    }, []);

    // --- RENDER ---
    const activeItem = contentList[activeContentIndex];

    if (contentList.length === 0 && status !== 'error') {
        return (
            <div className="fullscreen-modal flex flex-col items-center justify-center bg-white">
                <Activity className="w-8 h-8 text-indigo-600 animate-spin mb-4" />
                <p className="text-slate-500 text-sm font-bold">Ders hazırlanıyor...</p>
            </div>
        );
    }

    return (
        <div className="fullscreen-modal flex flex-col">
            <div className="w-full max-w-md mx-auto h-full flex flex-col bg-white overflow-hidden">

                {/* Header */}
                <div className="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${status === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`}></div>
                        <span className={`text-xs font-bold uppercase tracking-wide ${status === 'connected' ? 'text-emerald-600' : 'text-red-500'}`}>
                            {status === 'connected' ? 'CANLI' : 'BAĞLANTI YOK'}
                        </span>
                    </div>
                    <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors">
                        <X size={18} />
                    </button>
                </div>

                {/* Main Scrollable Content */}
                <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 pb-24">

                    {/* Error Banner */}
                    {status === 'error' && (
                        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4 flex flex-col gap-2 animate-in slide-in-from-top">
                            <div className="flex items-center gap-2 text-red-700 font-bold text-sm">
                                <AlertCircle size={16} />
                                <span>Bağlantı Hatası</span>
                            </div>
                            <p className="text-red-600 text-xs">{errorMessage}</p>
                            <button onClick={startSession} className="self-end px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-bold flex items-center gap-1">
                                <RefreshCw size={12} /> Tekrar Dene
                            </button>
                        </div>
                    )}

                    {/* Content Card */}
                    <div className="bg-white rounded-[24px] shadow-sm border border-slate-100 overflow-hidden">
                        {/* Card Header */}
                        <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
                        <div className="p-5">
                            <div className="flex items-center justify-between mb-4">
                                <div className="px-2.5 py-1 bg-slate-100 rounded-lg text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                    {activeItem?.type === 'lecture' ? 'KONU ANLATIMI' : `SORU ${activeContentIndex}`}
                                </div>
                                {subject && (
                                    <div className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">{subject}</div>
                                )}
                            </div>

                            {/* Image */}
                            {activeItem?.questionImage && !imageError && (
                                <div className="mb-4 rounded-xl overflow-hidden border border-slate-100 bg-slate-50">
                                    <img src={activeItem.questionImage} alt="Soru" className="w-full h-auto object-contain max-h-[200px]" onError={() => setImageError(true)} />
                                </div>
                            )}

                            {/* Text */}
                            {/* Text */}
                            <RichTextRenderer text={activeItem?.questionText} />

                            {/* AI Teacher Note / Explanation */}
                            {aiText && (
                                <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl relative">
                                    <div className="absolute -top-3 left-4 px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-bold rounded-full uppercase tracking-wider flex items-center gap-1">
                                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        Uzman Öğretmen Anlatıyor
                                    </div>
                                    <p className="text-sm text-slate-700 leading-relaxed font-medium font-['Outfit'] whitespace-pre-wrap">
                                        {aiText}
                                    </p>
                                </div>
                            )}

                            {/* Resume Button */}
                            {resumeData && resumeData.index > 0 && activeContentIndex === 0 && (
                                <button onClick={handleManualResume} className="mt-6 w-full py-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-indigo-100 transition-colors">
                                    <Play size={16} className="fill-current" /> Kaldığın Yerden Devam Et
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Options (if question) */}
                    {activeItem?.type === 'question' && (
                        <div className="mt-4 space-y-2">
                            {activeItem?.options?.map((opt: any) => {
                                const isSelected = selectedOption === opt.id;
                                const isCorrect = activeItem.correctAnswer === opt.id;

                                let containerClass = "bg-white border-slate-100 text-slate-600 hover:border-indigo-200";
                                let idClass = "bg-slate-100 text-slate-500";

                                if (selectedOption) {
                                    if (isSelected) {
                                        if (isCorrect) {
                                            containerClass = "bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm";
                                            idClass = "bg-emerald-200 text-emerald-800";
                                        } else {
                                            containerClass = "bg-red-50 border-red-200 text-red-700 shadow-sm";
                                            idClass = "bg-red-200 text-red-800";
                                        }
                                    } else if (isCorrect) {
                                        containerClass = "bg-emerald-50/50 border-emerald-100 text-emerald-600/70";
                                        idClass = "bg-emerald-100 text-emerald-600";
                                    } else {
                                        containerClass = "bg-slate-50 border-transparent opacity-50";
                                    }
                                }

                                return (
                                    <button
                                        key={opt.id}
                                        disabled={!!selectedOption}
                                        onClick={() => {
                                            const isCorrect = activeItem.correctAnswer === opt.id;
                                            setSelectedOption(opt.id);
                                            if (isCorrect) setCorrectCount(p => p + 1); else setWrongCount(p => p + 1);

                                            // Send feedback to AI
                                            if (sessionRef.current) {
                                                sessionRef.current.then((s: any) => {
                                                    const feedback = `[SİSTEM BİLGİSİ]: Öğrenci şu şıkkı seçti: ${opt.id}. 
                                                    Doğru Cevap: ${activeItem.correctAnswer}.
                                                    Durum: ${isCorrect ? 'DOĞRU ✅' : 'YANLIŞ ❌'}.
                                                    Lütfen öğrenciye sesli olarak geri bildirim ver. Eğer yanlışsa neden yanlış olduğunu ve doğru cevabı açıkla. Doğruysa tebrik et.`;

                                                    // Send as text input to the model so it "hears" the system update
                                                    s.send({ parts: [{ text: feedback }] });
                                                });
                                            }

                                            // Brief mic mute to avoid self-echo
                                            const prev = isMicOnRef.current; isMicOnRef.current = false;
                                            setTimeout(() => { if (mountedRef.current) isMicOnRef.current = prev; }, 1500);
                                        }}
                                        className={`w-full p-3 rounded-xl border flex items-center gap-3 transition-all active:scale-[0.98] ${containerClass}`}
                                    >
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${idClass}`}>{opt.id}</div>
                                        <span className="text-sm font-medium text-left leading-tight">{opt.text}</span>
                                    </button>
                                )
                            })}
                        </div>
                    )}
                </div>

                {/* Bottom Controls */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 bg-white/90 backdrop-blur-xl border border-slate-200 p-2 pr-4 rounded-full shadow-xl z-20">
                    <button onClick={handlePreviousContent} className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
                        <ChevronLeft size={20} />
                    </button>

                    {/* Mic Button */}
                    <button
                        onClick={toggleMic}
                        className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shadow-lg relative overflow-hidden ${isMicOn ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-indigo-500/30' : 'bg-slate-200 text-slate-500'}`}
                    >
                        {isMicOn && (isAISpeaking || isUserSpeaking) && (
                            <div className="absolute inset-0 animate-ping bg-white/30 rounded-full"></div>
                        )}
                        {isMicOn ? <Mic size={24} className="relative z-10" /> : <MicOff size={24} className="relative z-10" />}
                    </button>

                    <button onClick={handleNextContent} className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 transition-colors">
                        <ChevronRight size={20} />
                    </button>
                </div>

                {/* Results Modal */}
                {showResults && (
                    <div className="absolute inset-0 z-30 bg-white/90 backdrop-blur-sm flex items-center justify-center p-6 animate-in fade-in">
                        <div className="w-full bg-white rounded-3xl shadow-2xl border border-slate-100 p-8 text-center">
                            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
                                <Check size={32} />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900 mb-1">Ders Bitti!</h2>
                            <p className="text-slate-500 text-sm mb-6">Harika iş çıkardın.</p>

                            <div className="flex gap-4 mb-6">
                                <div className="flex-1 bg-emerald-50 rounded-2xl p-3 border border-emerald-100">
                                    <div className="text-xl font-black text-emerald-600">{correctCount}</div>
                                    <div className="text-[10px] font-bold text-emerald-400 uppercase">DOĞRU</div>
                                </div>
                                <div className="flex-1 bg-red-50 rounded-2xl p-3 border border-red-100">
                                    <div className="text-xl font-black text-red-600">{wrongCount}</div>
                                    <div className="text-[10px] font-bold text-red-400 uppercase">YANLIŞ</div>
                                </div>
                            </div>

                            <button onClick={() => { sendDiscordStats(); onClose(); }} className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold shadow-lg hover:scale-[1.02] transition-transform">
                                Tamamla
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};
