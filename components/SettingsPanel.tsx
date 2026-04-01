
import React, { useState, useEffect } from 'react';
import { AppSettings, TargetLanguage, ProficiencyLevel, TutorPersona, LessonMode, NativeLanguage, EnglishDialect, SpeakingStyle } from '../types';
import { VOICE_OPTIONS, AVAILABLE_TEXT_MODELS } from '../constants';
import { Settings, GraduationCap, User, Globe, MessageCircle, Volume2, Mic2, Layout, Sliders, Music, Mic, Languages, Cloud, Key, Plus, Trash2, Cpu, Activity, PlayCircle, Loader2, Theater, X, Check, ChevronRight, BookOpen, Database, Save, Sparkles } from 'lucide-react';
import { getActiveApiKey, generateSpeechFromText } from '../services/geminiService';

interface SettingsPanelProps {
    settings: AppSettings;
    onSettingsChange: (newSettings: AppSettings) => void;
    isOpen: boolean;
    onToggle: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
    settings,
    onSettingsChange,
    isOpen,
    onToggle
}) => {
    const [activeTab, setActiveTab] = useState<'general' | 'audio' | 'api' | 'admin'>('general');
    const [newApiKey, setNewApiKey] = useState('');
    const [playingVoice, setPlayingVoice] = useState<string | null>(null);
    const [voiceStatus, setVoiceStatus] = useState<{ id: string, message: string, isError: boolean } | null>(null);

    // Admin State
    const [dailyQuest, setDailyQuest] = useState({ title: '', xp: 50, description: '' });

    useEffect(() => {
        if (isOpen) {
            const saved = localStorage.getItem('lingua_daily_quest');
            if (saved) {
                setDailyQuest(JSON.parse(saved));
            } else {
                setDailyQuest({ title: '3 Soru Çöz', xp: 50, description: 'Hedefine ulaşmak için bugün harika bir gün!' });
            }
        }
    }, [isOpen]);

    const handleSaveQuest = () => {
        localStorage.setItem('lingua_daily_quest', JSON.stringify(dailyQuest));
        alert('Günün Görevi Güncellendi!');
        window.location.reload(); // Simple reload to refresh App.tsx state
    };

    const handleChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
        onSettingsChange({ ...settings, [key]: value });
    };

    const handleAddKey = () => {
        if (newApiKey.trim().length > 10) {
            const currentKeys = settings.apiKeys || [];
            if (!currentKeys.includes(newApiKey.trim())) {
                handleChange('apiKeys', [...currentKeys, newApiKey.trim()]);
                setNewApiKey('');
            }
        }
    };

    const handleRemoveKey = (keyToRemove: string) => {
        const currentKeys = settings.apiKeys || [];
        handleChange('apiKeys', currentKeys.filter(k => k !== keyToRemove));
    };

    const handlePlayVoice = async (voiceId: string) => {
        if (playingVoice) return;
        setPlayingVoice(voiceId);
        setVoiceStatus(null);

        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioContextClass();
            const text = "Merhaba! Ben senin öğretmeninim. Hadi pratik yapalım.";

            const buffer = await generateSpeechFromText(
                text,
                { ...settings, voiceName: voiceId },
                ctx
            );

            if (buffer) {
                if (ctx.state === 'suspended') await ctx.resume();
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.onended = () => {
                    setPlayingVoice(null);
                    ctx.close();
                };
                source.start(0);
            } else {
                setVoiceStatus({ id: voiceId, message: "Ses alınamadı", isError: true });
                setPlayingVoice(null);
                ctx.close();
            }
        } catch (e: any) {
            let msg = "Hata oluştu";
            if (e.message?.includes('403')) msg = "API Hatası (403)";
            setVoiceStatus({ id: voiceId, message: msg, isError: true });
            setPlayingVoice(null);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            {/* Mobile Simulator Container */}
            <div className="w-full max-w-md h-full max-h-[90vh] bg-[#F2F2F7] rounded-[32px] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">

                {/* Header */}
                <div className="px-5 py-4 bg-white/80 backdrop-blur-xl border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Ayarlar</h2>
                    <button
                        onClick={onToggle}
                        className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Search / Tabs */}
                <div className="px-4 py-3 bg-white border-b border-slate-100">
                    <div className="flex p-1 bg-slate-100 rounded-xl">
                        {[
                            { id: 'general', label: 'Genel', icon: Layout },
                            { id: 'audio', label: 'Ses', icon: Volume2 },
                            { id: 'api', label: 'Sistem', icon: Cloud }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 transition-all
                                    ${activeTab === tab.id
                                        ? 'bg-white text-slate-900 shadow-sm'
                                        : 'text-slate-400 hover:text-slate-600'
                                    }`}
                            >
                                <tab.icon size={12} className={activeTab === tab.id ? 'text-cyan-500' : ''} />
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar pb-10">

                    {/* --- GENERAL TAB --- */}
                    {activeTab === 'general' && (
                        <div className="space-y-6 pt-6">


                            {/* Section: Learning Mode */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Öğrenme Modu</div>
                                <div className="bg-white border-y border-slate-200 px-5 divide-y divide-slate-100">
                                    {[
                                        { mode: LessonMode.Conversation, label: 'Akıcı Sohbet', icon: MessageCircle, color: 'bg-blue-100 text-blue-600' },
                                        { mode: LessonMode.Drill, label: 'Alıştırma', icon: Check, color: 'bg-green-100 text-green-600' },
                                        { mode: LessonMode.Roleplay, label: 'Senaryo (Roleplay)', icon: Theater, color: 'bg-purple-100 text-purple-600' }
                                    ].map((item) => (
                                        <button
                                            key={item.mode}
                                            onClick={() => handleChange('lessonMode', item.mode)}
                                            className="w-full flex items-center justify-between py-3 group"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.color}`}>
                                                    <item.icon size={16} />
                                                </div>
                                                <span className={`text-sm font-semibold  ${settings.lessonMode === item.mode ? 'text-slate-900' : 'text-slate-500'}`}>{item.label}</span>
                                            </div>
                                            {settings.lessonMode === item.mode && <Check size={18} className="text-cyan-500" />}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Section: Language */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dil & Hedefler</div>
                                <div className="bg-white border-y border-slate-200 px-5 divide-y divide-slate-100">
                                    <div className="flex items-center justify-between py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center"><Globe size={16} /></div>
                                            <span className="text-sm font-semibold text-slate-700">Ana Dil</span>
                                        </div>
                                        <select
                                            value={settings.nativeLanguage}
                                            onChange={(e) => handleChange('nativeLanguage', e.target.value as NativeLanguage)}
                                            className="text-sm font-medium text-slate-500 bg-transparent outline-none text-right dir-rtl"
                                        >
                                            {Object.values(NativeLanguage).map(l => <option key={l} value={l}>{l}</option>)}
                                        </select>
                                    </div>
                                    <div className="flex items-center justify-between py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-cyan-100 text-cyan-600 flex items-center justify-center"><BookOpen size={16} /></div>
                                            <span className="text-sm font-semibold text-slate-700">Hedef Dil</span>
                                        </div>
                                        <select
                                            value={settings.targetLanguage}
                                            onChange={(e) => handleChange('targetLanguage', e.target.value as TargetLanguage)}
                                            className="text-sm font-medium text-slate-500 bg-transparent outline-none text-right"
                                        >
                                            {Object.values(TargetLanguage).map(l => <option key={l} value={l}>{l}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* Section: Tutor Persona */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Öğretmen Karakteri</div>
                                <div className="bg-white border-y border-slate-200 px-5 divide-y divide-slate-100">
                                    {[
                                        { id: TutorPersona.FriendlyLocal, label: 'Arkadaş Canlısı', desc: 'Rahat ve samimi' },
                                        { id: TutorPersona.StrictProfessor, label: 'Profesör', desc: 'Akademik ve kurallı' },
                                        { id: TutorPersona.EncouragingFriend, label: 'Motivasyon Koçu', desc: 'Destekleyici' }
                                    ].map((p) => (
                                        <button
                                            key={p.id}
                                            onClick={() => handleChange('tutorPersona', p.id)}
                                            className="w-full flex items-center justify-between py-3"
                                        >
                                            <div className="flex flex-col items-start">
                                                <span className={`text-sm font-semibold ${settings.tutorPersona === p.id ? 'text-slate-900' : 'text-slate-600'}`}>{p.label}</span>
                                                <span className="text-[10px] text-slate-400">{p.desc}</span>
                                            </div>
                                            {settings.tutorPersona === p.id && <div className="w-4 h-4 rounded-full bg-cyan-500 shadow-sm ring-2 ring-cyan-100"></div>}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- AUDIO TAB --- */}
                    {activeTab === 'audio' && (
                        <div className="space-y-6 pt-6">

                            {/* Voice Enabled Toggle */}
                            <div className="bg-white border-y border-slate-200 px-5 py-3 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center"><Volume2 size={16} /></div>
                                    <div className="flex flex-col">
                                        <span className="text-sm font-bold text-slate-900">Sesli Yanıt</span>
                                        <span className="text-[10px] text-slate-400">Yapay zeka sesli konuşur</span>
                                    </div>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={settings.voiceOutput} onChange={(e) => handleChange('voiceOutput', e.target.checked)} className="sr-only peer" />
                                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div>
                                </label>
                            </div>

                            {/* Speed Control */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Konuşma Hızı ({settings.speechSpeed}x)</div>
                                <div className="bg-white border-y border-slate-200 px-5 py-4">
                                    <input
                                        type="range" min="0.5" max="1.5" step="0.1"
                                        value={settings.speechSpeed}
                                        onChange={(e) => handleChange('speechSpeed', parseFloat(e.target.value))}
                                        className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                    />
                                    <div className="flex justify-between text-[9px] text-slate-400 font-bold mt-2">
                                        <span>YAVAŞ</span>
                                        <span>NORMAL</span>
                                        <span>HIZLI</span>
                                    </div>
                                </div>
                            </div>

                            {/* Voice Selection */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Ses Seçimi</div>
                                <div className="bg-white border-y border-slate-200 px-5 divide-y divide-slate-100">
                                    {VOICE_OPTIONS.map((voice) => (
                                        <div key={voice.id} className="w-full flex items-center justify-between py-3">
                                            <button
                                                onClick={() => handleChange('voiceName', voice.id)}
                                                className="flex-1 flex items-center justify-between text-left group pr-4"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${settings.voiceName === voice.id ? 'bg-cyan-100 text-cyan-600' : 'bg-slate-100 text-slate-500'}`}>
                                                        {voice.label.charAt(0)}
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className={`text-sm font-semibold ${settings.voiceName === voice.id ? 'text-slate-900' : 'text-slate-600'}`}>{voice.label}</span>
                                                        <span className="text-[10px] text-slate-400">Premium Voice</span>
                                                    </div>
                                                </div>
                                                {settings.voiceName === voice.id && <Check size={16} className="text-cyan-500" />}
                                            </button>

                                            <button
                                                onClick={() => handlePlayVoice(voice.id)}
                                                className={`w-8 h-8 rounded-full flex items-center justify-center border transition-all ${playingVoice === voice.id ? 'bg-cyan-500 border-cyan-500 text-white' : 'bg-white border-slate-200 text-slate-400'}`}
                                            >
                                                {playingVoice === voice.id ? <Loader2 size={14} className="animate-spin" /> : <PlayCircle size={14} />}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                {voiceStatus && (
                                    <div className={`mt-2 mx-5 text-[10px] font-bold p-2 px-3 rounded-lg flex items-center gap-2 ${voiceStatus.isError ? 'bg-red-50 text-red-500' : 'bg-green-50 text-green-500'}`}>
                                        <Activity size={12} /> {voiceStatus.message}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* --- SYSTEM TAB --- */}
                    {activeTab === 'api' && (
                        <div className="space-y-6 pt-6">

                            {/* API Keys */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">API Anahtarları</div>
                                <div className="bg-white border-y border-slate-200 p-5 space-y-4">
                                    <div className="flex gap-2">
                                        <input
                                            type="password"
                                            value={newApiKey}
                                            onChange={(e) => setNewApiKey(e.target.value)}
                                            placeholder="sk-..."
                                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all font-mono placeholder:text-slate-400"
                                        />
                                        <button
                                            onClick={handleAddKey}
                                            disabled={!newApiKey}
                                            className="bg-slate-900 text-white w-10 rounded-xl flex items-center justify-center disabled:opacity-50 hover:bg-slate-800 transition-colors"
                                        >
                                            <Plus size={18} />
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        {(settings.apiKeys || []).map((key, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                                    <span className="font-mono text-xs text-slate-600">...{key.slice(-8)}</span>
                                                </div>
                                                <button onClick={() => handleRemoveKey(key)} className="text-slate-400 hover:text-red-500 p-1">
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                        {(!settings.apiKeys || settings.apiKeys.length === 0) && (
                                            <div className="text-center py-2 text-xs text-slate-400">Anahtar eklenmedi</div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Model Selection */}
                            <div>
                                <div className="px-5 mb-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Yapay Zeka Modeli</div>
                                <div className="bg-white border-y border-slate-200 px-5 divide-y divide-slate-100">
                                    {[...AVAILABLE_TEXT_MODELS].map((m) => (
                                        <button
                                            key={m.id}
                                            onClick={() => handleChange('textModel', m.id)}
                                            className="w-full flex items-center justify-between py-3 group"
                                        >
                                            <div className="flex flex-col items-start">
                                                <span className={`text-sm font-semibold ${settings.textModel === m.id ? 'text-slate-900' : 'text-slate-600'}`}>{m.name}</span>
                                                <span className="text-[10px] text-slate-400">{m.desc}</span>
                                            </div>
                                            {settings.textModel === m.id && <Check size={16} className="text-cyan-500" />}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Info */}
                            <div className="px-5 text-center pt-4 pb-8">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[10px] font-bold text-slate-400">
                                    <Cpu size={10} />
                                    <span>GEMINI CORE v2.0 CONNECTED</span>
                                </div>
                            </div>

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
