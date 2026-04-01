
import React, { useState, useEffect, useRef } from 'react';
import './index.css';
import { AppSettings, DEFAULT_SETTINGS, Message, VocabularyItem, UserStats, DEFAULT_STATS, CustomWord, Quest, DailyStat, SessionRecord, AvatarConfig, DEFAULT_AVATAR, AvatarItem, Story } from './types';
import { BADGE_DEFINITIONS, DAILY_QUEST_TEMPLATES } from './constants';
import { SettingsPanel } from './components/SettingsPanel';
import { TurkceLive } from './components/TurkceLive';
import { SosyalLive } from './components/SosyalLive';
import { FenLive } from './components/FenLive';
import { DinLive } from './components/DinLive';
import { EnglishLiveSession } from './components/EnglishLiveSession';
import { DashboardModal } from './components/DashboardModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { DuelModal } from './components/DuelModal';
import { PracticeModal } from './components/PracticeModal';
import { LiveSession } from './components/LiveSession';
import { LiveScanner } from './components/LiveScanner';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { ProfileModal, AvatarRenderer } from './components/ProfileModal';
import { SocialModal } from './components/SocialModal';
import { StoryBar } from './components/StoryBar'; // NEW
import { StoryViewer } from './components/StoryViewer'; // NEW
import QuestionService from './services/questionService';
import { Question, QuizStats } from './types/question';
import { sendMessageToGemini, generateSpeechFromText } from './services/geminiService';
import { GraduationCap, Activity, Key, Headset, Loader2, BookOpen, ScanEye, Zap, Star, Sparkles, User, Settings, Menu, Atom, Globe, ChevronRight, Trophy, Play, Mic, MicOff, X, ChevronLeft, Heart, Swords, Calendar } from 'lucide-react';






export default function App() {
  // State initialization with LocalStorage
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('lingua_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [user, setUser] = useState<any>({
    username: 'Öğrenci',
    role: 'student'
  });
  const [profileInitialTab, setProfileInitialTab] = useState<any>('base');
  const [socialInitialTab, setSocialInitialTab] = useState<any>('calendar');
  const [isSocialOpen, setIsSocialOpen] = useState(false);

  const handleLogout = () => {
    // No-op or reset default user
    setUser({
      username: 'Öğrenci',
      role: 'student'
    });
  };

  const [vocabulary, setVocabulary] = useState<VocabularyItem[]>(() => {
    const saved = localStorage.getItem('lingua_vocab');
    return saved ? JSON.parse(saved) : [];
  });

  const [customWords, setCustomWords] = useState<CustomWord[]>(() => {
    const saved = localStorage.getItem('lingua_custom_words');
    return saved ? JSON.parse(saved) : [];
  });

  // NEW: Sessions History State
  const [sessions, setSessions] = useState<SessionRecord[]>(() => {
    const saved = localStorage.getItem('lingua_sessions');
    return saved ? JSON.parse(saved) : [];
  });

  const [stats, setStats] = useState<UserStats>(() => {
    const saved = localStorage.getItem('lingua_stats');
    const loadedStats = saved ? JSON.parse(saved) : DEFAULT_STATS;
    return {
      ...DEFAULT_STATS,
      ...loadedStats,
      dailyActivity: loadedStats.dailyActivity || []
    };
  });



  // Modal States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [dashboardInitialTab, setDashboardInitialTab] = useState<'favorites' | 'sessions'>('sessions');
  const [isLiveSessionOpen, setIsLiveSessionOpen] = useState(false);
  const [isLiveFenSessionOpen, setIsLiveFenSessionOpen] = useState(false); // NEW
  const [isLiveTurkceSessionOpen, setIsLiveTurkceSessionOpen] = useState(false); // NEW
  const [isLiveSosyalSessionOpen, setIsLiveSosyalSessionOpen] = useState(false); // NEW
  const [isLiveDinSessionOpen, setIsLiveDinSessionOpen] = useState(false); // NEW
  const [isEnglishLiveSessionOpen, setIsEnglishLiveSessionOpen] = useState(false);
  const [isPracticeOpen, setIsPracticeOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isDuelOpen, setIsDuelOpen] = useState(false);

  // Quiz States
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [quizCategory, setQuizCategory] = useState<string>('');
  const [showQuizResult, setShowQuizResult] = useState(false);
  const [quizStats, setQuizStats] = useState<QuizStats | null>(null);

  // Resume Context for Live Session
  const [liveSessionContext, setLiveSessionContext] = useState<string | undefined>(undefined);
  const [practiceWords, setPracticeWords] = useState<CustomWord[]>([]);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);

  // --- STORY LOGIC ---
  const [stories, setStories] = useState<Story[]>([]);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);

  useEffect(() => {
    // Load stories from localStorage
    const savedStories = localStorage.getItem('app_stories');
    if (savedStories) {
      try {
        const parsed = JSON.parse(savedStories);
        // Filter out old stories? For now keep all.
        // Sort by date desc
        setStories(parsed.sort((a: Story, b: Story) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      } catch (e) { console.error(e); }
    }
  }, [isDashboardOpen, isSettingsOpen]); // Refresh when modals close, simulating "focus"

  const handleViewStory = (id: string) => {
    setActiveStoryId(id);
  };

  const handleStoryComplete = (id: string) => {
    // Mark as viewed
    const updated = stories.map(s => s.id === id ? { ...s, viewed: true } : s);
    setStories(updated);
    localStorage.setItem('app_stories', JSON.stringify(updated));
  };


  // Persistence Effects
  useEffect(() => { localStorage.setItem('lingua_settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem('lingua_vocab', JSON.stringify(vocabulary)); }, [vocabulary]);
  useEffect(() => { localStorage.setItem('lingua_custom_words', JSON.stringify(customWords)); }, [customWords]);
  useEffect(() => { localStorage.setItem('lingua_sessions', JSON.stringify(sessions)); }, [sessions]);
  useEffect(() => { localStorage.setItem('lingua_stats', JSON.stringify(stats)); }, [stats]);



  // --- STREAK & QUEST INITIALIZATION LOGIC ---
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const lastDate = stats.lastLoginDate;
    let newStreak = stats.currentStreak;

    // Streak Check
    if (lastDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastDate === yesterdayStr) {
        newStreak += 1; // Consecutive day
      } else {
        newStreak = 1; // Streak broken or first time
      }
    }

    // Quest Reset Check — also force-reset if templates changed
    let currentQuests = [...stats.dailyQuests];
    const templateIds = DAILY_QUEST_TEMPLATES.map(t => t.id).sort().join(',');
    const cachedIds = currentQuests.map(q => q.id).sort().join(',');
    if (stats.lastQuestDate !== today || templateIds !== cachedIds) {
      // Reset all 3 daily quests
      currentQuests = DAILY_QUEST_TEMPLATES.map(t => ({
        ...t,
        progress: 0,
        isCompleted: false
      }));
    }

    // Weekly XP Reset Check
    const getMonday = (d: Date) => {
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      return new Date(d.setDate(diff)).toISOString().split('T')[0];
    };
    const currentMonday = getMonday(new Date());
    let weeklyXP = stats.weeklyXP || 0;
    if (stats.weeklyXPResetDate !== currentMonday) {
      weeklyXP = 0;
    }

    setStats(prev => ({
      ...prev,
      lastLoginDate: today,
      currentStreak: newStreak,
      maxStreak: Math.max(prev.maxStreak, newStreak),
      dailyQuests: currentQuests,
      lastQuestDate: today,
      weeklyXP,
      weeklyXPResetDate: currentMonday,
      subjectStats: prev.subjectStats || {},
    }));

    // Question Initialization
    QuestionService.initializeQuestions();

    // Referral Code Generation
    if (!stats.referralCode) {
      const code = 'L1N' + Math.random().toString(36).substring(2, 6).toUpperCase();
      setStats(prev => ({ ...prev, referralCode: code }));
    }

  }, []); // Run once on mount

  useEffect(() => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 24000,
    });
    setAudioContext(ctx);
    return () => { ctx.close(); };
  }, []);

  // --- ANALYTICS HELPER ---
  const updateDailyActivity = (updates: Partial<DailyStat>) => {
    setStats(prev => {
      const today = new Date().toISOString().split('T')[0];
      const newActivity = [...prev.dailyActivity];
      const todayIndex = newActivity.findIndex(a => a.date === today);

      if (todayIndex >= 0) {
        newActivity[todayIndex] = {
          ...newActivity[todayIndex],
          messageCount: newActivity[todayIndex].messageCount + (updates.messageCount || 0),
          wordsLearned: newActivity[todayIndex].wordsLearned + (updates.wordsLearned || 0),
          minutesSpent: newActivity[todayIndex].minutesSpent + (updates.minutesSpent || 0)
        };
      } else {
        newActivity.push({
          date: today,
          messageCount: updates.messageCount || 0,
          wordsLearned: updates.wordsLearned || 0,
          minutesSpent: updates.minutesSpent || 0
        });
      }
      if (newActivity.length > 30) newActivity.shift();
      return { ...prev, dailyActivity: newActivity };
    });
  };

  // --- GAMIFICATION HELPERS ---
  const checkBadges = (currentStats: UserStats): string[] => {
    const newBadges: string[] = [];
    BADGE_DEFINITIONS.forEach(badge => {
      if (!currentStats.badges.includes(badge.id)) {
        if (currentStats[badge.conditionType] >= badge.threshold) {
          newBadges.push(badge.id);
        }
      }
    });
    return newBadges;
  };

  const updateProgress = (type: Quest['type'], amount: number = 1) => {
    setStats(prev => {
      const newStats = { ...prev };
      const updatedQuests = newStats.dailyQuests.map(q => {
        if (q.type === type && !q.isCompleted) {
          const newProgress = Math.min(q.target, q.progress + amount);
          const completed = newProgress >= q.target;
          if (completed && !q.isCompleted) {
            newStats.currentXP += q.xpReward;
          }
          return { ...q, progress: newProgress, isCompleted: completed };
        }
        return q;
      });
      newStats.dailyQuests = updatedQuests;

      const newLevel = Math.floor(newStats.currentXP / 1000) + 1;
      if (newLevel > newStats.level) {
        newStats.level = newLevel;
      }

      const unlockedBadges = checkBadges(newStats);
      newStats.badges = [...newStats.badges, ...unlockedBadges];

      return newStats;
    });
  };



  const handleResumeSession = (session: any) => {
    setIsDashboardOpen(false);
    setLiveSessionContext(undefined); // Clear context to allow component to load fresh from storage

    const subject = session.subject ? session.subject.toLowerCase() : '';

    if (subject === 'turkish') setIsLiveTurkceSessionOpen(true);
    else if (subject === 'science' || subject === 'fen') setIsLiveFenSessionOpen(true);
    else if (subject === 'social' || subject === 'sosyal') setIsLiveSosyalSessionOpen(true);
    else if (subject === 'religion' || subject === 'din') setIsLiveDinSessionOpen(true);
    else if (subject === 'english') setIsEnglishLiveSessionOpen(true);
    else setIsLiveSessionOpen(true);
  };

  const handleSaveVocabulary = (word: string, context: string) => {
    const newItem: VocabularyItem = {
      id: Date.now().toString(),
      word,
      translation: '', // Kullanıcı sonradan ekleyebilir veya AI ile bulabiliriz
      context,
      timestamp: Date.now()
    };
    setVocabulary(prev => [newItem, ...prev]);

    setStats(prev => {
      const next = { ...prev, vocabularyCount: prev.vocabularyCount + 1 };
      return next;
    });
    updateProgress('vocab', 1);
    updateDailyActivity({ wordsLearned: 1 });
  };

  const handleDeleteVocabulary = (id: string) => {
    setVocabulary(prev => prev.filter(item => item.id !== id));
    setStats(prev => ({ ...prev, vocabularyCount: Math.max(0, prev.vocabularyCount - 1) }));
  };

  const handleRedeemReferral = (code: string): boolean => {
    if (stats.redeemedReferral) return false;
    if (code === stats.referralCode) return false; // Can't use own code

    // In a real app, we would verify code with backend. 
    // Here we accept any valid-looking code (length > 3) that isn't own.

    setStats(prev => ({
      ...prev,
      credits: (prev.credits || 0) + 100,
      redeemedReferral: true,
      currentXP: prev.currentXP + 100, // Bonus XP as well? Let's give credits mostly.
    }));
    return true;
  };

  // --- Practice Logic ---
  const handleUploadWords = (newWords: CustomWord[]) => {
    setCustomWords(prev => [...prev, ...newWords]);
  };

  const handleUpdateWordList = (updatedWords: CustomWord[]) => {
    setCustomWords(updatedWords);
  };

  const startPractice = (words: CustomWord[]) => {
    const shuffled = [...words].sort(() => 0.5 - Math.random());
    setPracticeWords(shuffled.slice(0, 10)); // Her seferinde 10 kelime
    setIsDashboardOpen(false);
    setIsPracticeOpen(true);
  };

  const handlePracticeComplete = (score: number, wordsCount: number) => {
    setStats(prev => ({
      ...prev,
      practiceScoreTotal: prev.practiceScoreTotal + score,
      wordsPracticed: prev.wordsPracticed + wordsCount
    }));
    setStats(prev => ({ ...prev, currentXP: prev.currentXP + 20 }));
  };

  // --- SESSION LOGIC ---
  // --- SESSION LOGIC ---
  const handleSaveSession = (record: SessionRecord) => {
    setSessions(prev => [record, ...prev]);
    setStats(prev => {
      let newStats = {
        ...prev,
        sessionsCompleted: prev.sessionsCompleted + 1,
        totalTimeSeconds: prev.totalTimeSeconds + record.durationSeconds
      };

      if (record.questionsSolved && record.subject) {
        const subjectStats = { ...(prev.subjectStats || {}) };
        const cat = record.subject;
        if (!subjectStats[cat]) subjectStats[cat] = { total: 0, correct: 0 };

        subjectStats[cat] = {
          total: subjectStats[cat].total + record.questionsSolved,
          correct: subjectStats[cat].correct + (record.correctAnswers || 0),
        };

        const xpGain = record.questionsSolved * 10 + (record.correctAnswers || 0) * 5;

        newStats = {
          ...newStats,
          subjectStats,
          totalMessages: prev.totalMessages + record.questionsSolved,
          currentXP: prev.currentXP + xpGain,
          weeklyXP: (prev.weeklyXP || 0) + xpGain
        };
      }
      return newStats;
    });
    updateProgress('session', 1);
    const solved = record.questionsSolved || 0;
    if (solved > 0) updateProgress('message', solved);
    updateDailyActivity({ minutesSpent: Math.ceil(record.durationSeconds / 60), messageCount: solved });
  };



  const handleStartNewSession = () => {
    setLiveSessionContext(undefined); // Clear context for new session
    setIsLiveSessionOpen(true);
  };

  // --- QUIZ HANDLERS ---
  const handleStartQuiz = (category: string) => {
    // Get 10 random questions from category
    const questions = QuestionService.getQuestionsByCategory(
      category as Question['category'],
      10
    );

    if (questions.length === 0) {
      alert('Bu kategoride henüz soru bulunmuyor.');
      return;
    }

    setQuizQuestions(questions);
    setQuizCategory(category);
    setIsQuizOpen(true);
  };

  const handleQuizComplete = (stats: QuizStats) => {
    setQuizStats(stats);
    setIsQuizOpen(false);
    setShowQuizResult(true);

    // Update user stats
    setStats(prev => {
      const xpGain = stats.xpEarned;
      // Subject stats
      const subjectStats = { ...(prev.subjectStats || {}) };
      const cat = quizCategory;
      if (!subjectStats[cat]) subjectStats[cat] = { total: 0, correct: 0 };
      subjectStats[cat] = {
        total: subjectStats[cat].total + stats.totalQuestions,
        correct: subjectStats[cat].correct + stats.correctAnswers,
      };
      return {
        ...prev,
        currentXP: prev.currentXP + xpGain,
        weeklyXP: (prev.weeklyXP || 0) + xpGain,
        totalMessages: prev.totalMessages + stats.totalQuestions,
        subjectStats,
      };
    });
    updateProgress('quiz', 1);
    updateProgress('message', stats.totalQuestions);
  };

  const handleQuizRetry = () => {
    setShowQuizResult(false);
    handleStartQuiz(quizCategory);
  };

  const handleQuizHome = () => {
    setShowQuizResult(false);
    setQuizStats(null);
  };

  const handleUpdateAvatar = (config: AvatarConfig) => {
    setStats(prev => ({ ...prev, avatarConfig: config }));
  };

  const handleUpdateUsername = (name: string) => {
    setUser((prev: any) => ({ ...prev, username: name }));
  };



  const hasApiKey = !!process.env.API_KEY;

  // --- RENDER (FLUTTER APP STYLE) ---
  const [activeTab, setActiveTab] = useState<'home' | 'stats' | 'profile'>('home');


  return (
    <div className="fixed inset-0 flex justify-center bg-[#FAFAFA] font-['Outfit'] text-slate-900 selection:bg-cyan-500/30">

      {/* Mobile App Container */}
      <div className="w-full max-w-md bg-white shadow-2xl h-full relative flex flex-col overflow-hidden safe-top">

        {/* APP CONTENT */}
        <main className="flex-1 overflow-y-auto no-scrollbar pb-28 relative bg-[#FAFAFA]">

          {/* Header / Sliver App Bar */}
          <div className="px-6 pt-6 pb-4 bg-white sticky top-0 z-40 border-b border-gray-100 shadow-sm">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <button onClick={() => setIsProfileOpen(true)} className="active:scale-95 transition-transform">
                  <AvatarRenderer config={stats.avatarConfig || DEFAULT_AVATAR} size={44} showFrame={true} />
                </button>
                <div className="flex flex-col">
                  <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">HOŞ GELDİN</span>
                  <h1 className="text-lg font-black text-slate-900 tracking-tight leading-tight">{user.username}</h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => { setDashboardInitialTab('favorites'); setIsDashboardOpen(true); }} className="p-2 rounded-full hover:bg-slate-50 transition-colors">
                  <Heart size={20} className="text-red-500 fill-red-500" />
                </button>
                <button onClick={() => setIsLeaderboardOpen(true)} className="p-2 rounded-full hover:bg-slate-50 transition-colors">
                  <Trophy size={20} className="text-amber-500" />
                </button>

              </div>
            </div>
          </div>

          {/* STORIES BAR */}
          {stories.length > 0 && (
            <StoryBar stories={stories} onViewStory={handleViewStory} />
          )}

          {/* Quick Stats Row */}
          <div className="px-6 py-5 flex gap-3">
            {/* Çözülen Soru */}
            <div className="flex-1 bg-white border border-slate-100 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden shadow-sm">
              <div className="absolute top-0 right-0 w-16 h-16 bg-cyan-500/10 blur-[25px] rounded-full"></div>
              <div className="w-9 h-9 rounded-xl bg-cyan-50 flex items-center justify-center text-cyan-600 mb-2">
                <BookOpen size={18} />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900">{stats.totalMessages}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">SORU</div>
              </div>
            </div>

            {/* XP */}
            <div onClick={() => setIsProfileOpen(true)} className="flex-1 bg-white border border-slate-100 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden shadow-sm active:scale-95 transition-transform">
              <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/10 blur-[25px] rounded-full"></div>
              <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 mb-2">
                <Zap size={18} />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900">{stats.currentXP}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">XP</div>
              </div>
            </div>

            {/* Seri */}
            <div className="flex-1 bg-white border border-slate-100 rounded-[1.5rem] p-4 flex flex-col justify-between relative overflow-hidden shadow-sm">
              <div className="absolute top-0 right-0 w-16 h-16 bg-orange-500/10 blur-[25px] rounded-full"></div>
              <div className="w-9 h-9 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500 mb-2">
                <Trophy size={18} />
              </div>
              <div>
                <div className="text-2xl font-black text-slate-900">{stats.currentStreak}</div>
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">SERİ</div>
              </div>
            </div>
          </div>

          {/* Subjects Grid */}
          <div className="px-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">Derslerin</h2>
              <span className="text-cyan-600 text-xs font-bold">Tümü</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { id: 'turkish', title: 'Türkçe', sub: 'Canlı Ders', icon: BookOpen, color: 'bg-orange-500', bg: 'bg-orange-50', action: () => setIsLiveTurkceSessionOpen(true), resumeKey: 'lingua_resume_turkish' },
                { id: 'science', title: 'Fen', sub: 'Canlı Ders', icon: Atom, color: 'bg-emerald-500', bg: 'bg-emerald-50', action: () => setIsLiveFenSessionOpen(true), resumeKey: 'lingua_resume_science' },
                { id: 'social', title: 'Sosyal', sub: 'Canlı Ders', icon: Globe, color: 'bg-blue-500', bg: 'bg-blue-50', action: () => setIsLiveSosyalSessionOpen(true), resumeKey: 'lingua_resume_social' },
                { id: 'religion', title: 'Din', sub: 'Canlı Ders', icon: Sparkles, color: 'bg-amber-500', bg: 'bg-amber-50', action: () => setIsLiveDinSessionOpen(true), resumeKey: 'lingua_resume_religion' },
                { id: 'english', title: 'English', sub: 'Speaking', icon: Activity, color: 'bg-cyan-500', bg: 'bg-cyan-50', action: () => setIsEnglishLiveSessionOpen(true) },
                { id: 'scanner', title: 'Tara', sub: 'AI Çözüm', icon: ScanEye, color: 'bg-purple-500', bg: 'bg-purple-50', action: () => setIsScannerOpen(true) }
              ].map((item, idx) => {
                const hasResume = item.resumeKey && localStorage.getItem(item.resumeKey);
                const sStat = (stats.subjectStats || {})[item.id];
                const accuracy = sStat && sStat.total > 0 ? Math.round((sStat.correct / sStat.total) * 100) : null;
                return (
                  <div key={idx} className="relative group">
                    <button
                      onClick={item.action}
                      className="w-full bg-white p-4 rounded-[24px] border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col gap-4 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 active:scale-95 text-left"
                    >
                      <div className={`w-12 h-12 rounded-[18px] ${item.bg} flex items-center justify-center text-slate-900 group-hover:scale-110 transition-transform relative`}>
                        <item.icon size={24} className={`${item.color.replace('bg-', 'text-')} relative z-10 animate-float`} />
                      </div>
                      <div>
                        <h3 className="text-slate-900 font-bold text-lg leading-tight">{item.title}</h3>
                        {sStat && sStat.total > 0 ? (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-slate-500">{sStat.total} soru</span>
                            <span className={`text-[10px] font-black ${accuracy! >= 70 ? 'text-emerald-500' : accuracy! >= 40 ? 'text-amber-500' : 'text-red-400'}`}>%{accuracy}</span>
                          </div>
                        ) : (
                          <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mt-1">{item.sub}</div>
                        )}
                      </div>
                    </button>
                    {hasResume && (
                      <div className="absolute top-2 right-2 flex items-center gap-1 bg-slate-900 text-white text-[8px] font-black px-2 py-1 rounded-full animate-bounce shadow-lg">
                        <Play size={8} className="fill-current" /> DEVAM ET
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Duel Button */}
            <button
              onClick={() => setIsDuelOpen(true)}
              className="w-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-500 rounded-[24px] p-5 flex items-center gap-4 shadow-lg shadow-red-500/20 active:scale-[0.98] transition-transform mt-4"
            >
              <div className="w-12 h-12 rounded-[18px] bg-white/20 backdrop-blur-md flex items-center justify-center">
                <Swords size={24} className="text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-white font-bold text-lg leading-tight">Düello</h3>
                <div className="text-white/70 text-[10px] font-bold uppercase tracking-wider mt-0.5">1v1 Bilgi Yarışması</div>
              </div>
              <ChevronRight size={20} className="text-white/50" />
            </button>
          </div>

          {/* Daily Quests */}
          <div className="px-6 mb-8">
            <div className="w-full rounded-[2rem] p-6 text-white relative overflow-hidden shadow-xl" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 40%, #a855f7 70%, #ec4899 100%)' }}>
              {/* Animated background elements */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-6 -right-6 w-28 h-28 bg-white/10 rounded-full blur-2xl animate-pulse"></div>
                <div className="absolute bottom-2 -left-4 w-20 h-20 bg-pink-400/15 rounded-full blur-xl" style={{ animation: 'pulse 3s ease-in-out infinite 1s' }}></div>
                <div className="absolute top-1/2 right-8 w-14 h-14 bg-cyan-400/10 rounded-full blur-lg" style={{ animation: 'pulse 4s ease-in-out infinite 0.5s' }}></div>
                {/* Floating emojis */}
                <span className="absolute text-2xl opacity-20" style={{ top: '10%', right: '12%', animation: 'float 6s ease-in-out infinite' }}>🎯</span>
                <span className="absolute text-xl opacity-15" style={{ bottom: '15%', left: '8%', animation: 'float 5s ease-in-out infinite 1s' }}>⭐</span>
                <span className="absolute text-lg opacity-10" style={{ top: '50%', right: '25%', animation: 'float 7s ease-in-out infinite 2s' }}>🔥</span>
              </div>

              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-bold uppercase tracking-widest mb-5 border border-white/10">
                  <span style={{ animation: 'pulse 2s ease-in-out infinite' }}>🎯</span> Günün Görevleri
                </div>

                <div className="space-y-4">
                  {stats.dailyQuests.map((q, idx) => {
                    const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                    const icons = ['📝', '📚', '🏆'];
                    return (
                      <div key={q.id || idx} className="flex items-center gap-3 group">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-base font-black flex-shrink-0 transition-all duration-300 ${q.isCompleted
                          ? 'bg-emerald-400/90 shadow-lg shadow-emerald-400/30 scale-105'
                          : 'bg-white/10 backdrop-blur-sm border border-white/10'
                          }`} style={q.isCompleted ? { animation: 'pulse 2s ease-in-out infinite' } : {}}>
                          {q.isCompleted ? '✅' : icons[idx] || '📝'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className={`text-sm font-bold ${q.isCompleted ? 'line-through text-white/40' : 'text-white'}`}>
                              {q.description}
                            </span>
                            <span className={`text-[10px] font-extrabold ml-2 flex-shrink-0 px-2 py-0.5 rounded-full ${q.isCompleted
                              ? 'bg-emerald-400/20 text-emerald-300'
                              : 'bg-amber-400/20 text-amber-300'
                              }`}>+{q.xpReward} XP</span>
                          </div>
                          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
                            <div
                              className={`h-full rounded-full transition-all duration-700 ease-out ${q.isCompleted ? 'bg-gradient-to-r from-emerald-400 to-green-300' : 'bg-gradient-to-r from-white/70 to-white/50'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="text-[10px] text-white/30 mt-1 font-semibold tracking-wide">{q.progress}/{q.target}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

        </main>

        {/* BOTTOM NAVIGATION BAR (Floating Style) */}
        <div className="absolute bottom-0 left-0 right-0 z-50 px-4 safe-bottom" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}>
          <div className="h-[72px] bg-white/90 backdrop-blur-xl rounded-[28px] shadow-2xl flex items-center justify-between px-2 border border-white/50">
            <button
              onClick={() => setActiveTab('home')}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all ${activeTab === 'home' ? 'text-cyan-600' : 'text-slate-400'}`}
            >
              <div className={`p-2 rounded-2xl transition-all ${activeTab === 'home' ? 'bg-cyan-50' : 'bg-transparent'}`}>
                <div className="w-6 h-6"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg></div>
              </div>
            </button>

            <button
              onClick={() => { setActiveTab('stats'); setIsDashboardOpen(true); }}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all ${activeTab === 'stats' ? 'text-cyan-600' : 'text-slate-400'}`}
            >
              <div className={`p-2 rounded-2xl transition-all ${activeTab === 'stats' ? 'bg-cyan-50' : 'bg-transparent'}`}>
                <div className="w-6 h-6"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" x2="18" y1="20" y2="10" /><line x1="12" x2="12" y1="20" y2="4" /><line x1="6" x2="6" y1="20" y2="14" /></svg></div>
              </div>
            </button>

            <div className="relative -top-8 mx-2">
              <button
                onClick={() => setIsLiveSessionOpen(true)}
                className="w-16 h-16 rounded-full bg-gradient-to-tr from-cyan-400 via-blue-500 to-purple-600 shadow-[0_8px_25px_rgba(6,182,212,0.4)] flex items-center justify-center text-white hover:scale-105 active:scale-95 transition-all border-4 border-white overflow-hidden relative"
              >
                <Sparkles size={28} className="relative z-10 fill-white text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] animate-float" />
              </button>
            </div>



            <button
              onClick={() => { setSocialInitialTab('calendar'); setIsSocialOpen(true); }}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all text-slate-400 hover:text-slate-600`}
            >
              <div className={`p-2 rounded-2xl transition-all hover:bg-slate-100`}>
                <Calendar size={24} />
              </div>
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-all text-slate-400 hover:text-slate-600`}
            >
              <div className={`p-2 rounded-2xl transition-all hover:bg-slate-100`}>
                <Settings size={24} />
              </div>
            </button>
          </div>
        </div>

      </div>

      {/* Modals */}
      <SettingsPanel
        settings={settings}
        onSettingsChange={setSettings}
        isOpen={isSettingsOpen}
        onToggle={() => setIsSettingsOpen(!isSettingsOpen)}
      />

      <DashboardModal
        isOpen={isDashboardOpen}
        onClose={() => setIsDashboardOpen(false)}
        stats={stats}
        sessions={sessions}
        vocabulary={vocabulary}
        customWords={customWords}
        onDeleteVocab={handleDeleteVocabulary}
        onUploadWords={handleUploadWords}
        onUpdateWordList={handleUpdateWordList}
        onStartPractice={startPractice}
        onResumeSession={handleResumeSession as any}
        onUpdateAvatar={handleUpdateAvatar}
        onUpdateUsername={handleUpdateUsername}
        onRedeemReferral={handleRedeemReferral}
        referralCode={stats.referralCode}
      />

      {
        isLiveSessionOpen && (
          <LiveSession
            settings={settings}
            subject="literature"
            initialContext={liveSessionContext}
            onClose={() => setIsLiveSessionOpen(false)}
            onSaveSession={handleSaveSession}
            onSaveVocabulary={handleSaveVocabulary}
            onOpenGameArena={() => setIsLiveSessionOpen(false)}
          />
        )
      }

      {
        isLiveTurkceSessionOpen && (
          <TurkceLive
            settings={settings}
            onClose={() => setIsLiveTurkceSessionOpen(false)}
            onSaveSession={handleSaveSession}
          />
        )
      }

      {
        isLiveSosyalSessionOpen && (
          <SosyalLive
            settings={settings}
            onClose={() => setIsLiveSosyalSessionOpen(false)}
            onSaveSession={handleSaveSession}
          />
        )
      }

      {
        isLiveFenSessionOpen && (
          <FenLive
            settings={settings}
            onClose={() => setIsLiveFenSessionOpen(false)}
            onSaveSession={handleSaveSession}
          />
        )
      }

      {
        isLiveDinSessionOpen && (
          <DinLive
            settings={settings}
            onClose={() => setIsLiveDinSessionOpen(false)}
            onSaveSession={handleSaveSession}
          />
        )
      }

      {
        isEnglishLiveSessionOpen && (
          <EnglishLiveSession
            settings={settings}
            onClose={() => setIsEnglishLiveSessionOpen(false)}
            onSaveSession={handleSaveSession}
          />
        )
      }

      {
        activeStoryId && (
          <StoryViewer
            stories={stories}
            initialStoryId={activeStoryId}
            onClose={() => setActiveStoryId(null)}
            onComplete={handleStoryComplete}
          />
        )
      }

      {
        isPracticeOpen && (
          <PracticeModal
            isOpen={isPracticeOpen}
            onClose={() => setIsPracticeOpen(false)}
            words={practiceWords}
            settings={settings}
            audioContext={audioContext}
            onComplete={handlePracticeComplete}
          />
        )
      }

      {
        isScannerOpen && (
          <LiveScanner
            onClose={() => setIsScannerOpen(false)}
            settings={settings}
          />
        )
      }

      {
        isQuizOpen && (
          <QuizScreen
            questions={quizQuestions}
            category={quizCategory}
            onClose={() => setIsQuizOpen(false)}
            onComplete={handleQuizComplete}
          />
        )
      }

      {
        showQuizResult && quizStats && (
          <ResultScreen
            stats={quizStats}
            category={quizCategory}
            onHome={handleQuizHome}
            onRetry={handleQuizRetry}
          />
        )
      }

      <ProfileModal
        isOpen={isProfileOpen}
        initialTab={profileInitialTab}
        onClose={() => setIsProfileOpen(false)}
        stats={stats}
        username={user.username}
        onUpdateAvatar={(config: AvatarConfig) => {
          setStats(prev => ({ ...prev, avatarConfig: config }));
        }}
        onUpdateUsername={(name: string) => {
          setUser((prev: any) => ({ ...prev, username: name }));
        }}
      />

      <SocialModal
        isOpen={isSocialOpen}
        onClose={() => setIsSocialOpen(false)}
        stats={stats}
        username={user.username}
        onRedeemReferral={handleRedeemReferral}
        referralCode={stats.referralCode}
        initialTab={socialInitialTab}
      />

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        stats={stats}
        username={user.username}
      />

      <DuelModal
        isOpen={isDuelOpen}
        onClose={() => setIsDuelOpen(false)}
        onXPEarned={(xp) => setStats(prev => ({ ...prev, currentXP: prev.currentXP + xp }))}
        stats={stats}
        username={user.username}
      />



    </div >
  );
};
// End of main App component (no other components here)

