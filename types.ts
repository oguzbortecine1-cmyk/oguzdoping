
export enum TargetLanguage {
  English = 'English',
  Spanish = 'Spanish',
  German = 'German',
  French = 'French',
  Italian = 'Italian',
  Japanese = 'Japanese',
  Korean = 'Korean',
  Chinese = 'Chinese (Mandarin)',
  Russian = 'Russian',
  Portuguese = 'Portuguese',
  Arabic = 'Arabic',
  Turkish = 'Turkish',
  Dutch = 'Dutch',
  Swedish = 'Swedish',
  Norwegian = 'Norwegian',
  Danish = 'Danish',
  Finnish = 'Finnish',
  Polish = 'Polish',
  Greek = 'Greek',
  Hindi = 'Hindi',
  Thai = 'Thai',
  Indonesian = 'Indonesian',
  Vietnamese = 'Vietnamese',
  Czech = 'Czech',
  Hungarian = 'Hungarian',
  Romanian = 'Romanian',
  Ukrainian = 'Ukrainian',
  Hebrew = 'Hebrew',
  Persian = 'Persian'
}

export enum NativeLanguage {
  Turkish = 'Turkish',
  English = 'English',
  Spanish = 'Spanish',
  German = 'German',
  French = 'French',
  Japanese = 'Japanese',
  Korean = 'Korean',
  Russian = 'Russian',
  Arabic = 'Arabic'
}

export enum EnglishDialect {
  American = 'American (US)',
  British = 'British (UK)',
  Australian = 'Australian',
  Canadian = 'Canadian'
}

export enum SpeakingStyle {
  Standard = 'standard', // Standart, düzgün
  Formal = 'formal', // Resmi, akademik
  Casual = 'casual', // Günlük, rahat
  StreetSlang = 'street_slang' // Sokak ağzı, argo, havalı
}

export enum ProficiencyLevel {
  Beginner = 'A1-A2 (Beginner)',
  Intermediate = 'B1-B2 (Intermediate)',
  Advanced = 'C1-C2 (Advanced)'
}

export const CEFR_MAP: Record<string, string> = {
  'A1': 'Başlangıç',
  'A2': 'Temel',
  'B1': 'Orta',
  'B2': 'İyi Orta',
  'C1': 'İleri',
  'C2': 'Uzman'
};

export enum TutorPersona {
  StrictProfessor = 'strict_professor',
  FriendlyLocal = 'friendly_local',
  BusinessCoach = 'business_coach',
  EncouragingFriend = 'encouraging_friend'
}

export enum VisualizerStyle {
  Orb = 'orb',
  Waveform = 'waveform'
}

export enum LessonMode {
  Conversation = 'conversation', // Serbest konuşma
  Drill = 'drill', // Soru - Cevap pratiği
  Roleplay = 'roleplay' // Karşılıklı Diyalog / Rol Yapma
}

// --- GAME TYPES ---
export enum GameMode {
  Matching = 'matching', // Eşleştirme
  Cloze = 'cloze', // Boşluk Doldurma
  Scramble = 'scramble', // Cümle Kurma
  Quiz = 'quiz', // Kelime Testi
  Listening = 'listening', // NEW: Dinleme
  Speaking = 'speaking' // NEW: Konuşma (Telaffuz)
}

// --- STORY TYPES ---
export enum StoryGenre {
  Mystery = 'Mystery & Detective',
  SciFi = 'Science Fiction',
  Fantasy = 'Fantasy & Magic',
  Travel = 'Travel & Adventure',
  Romance = 'Romance & Drama',
  Horror = 'Thriller & Horror',
  History = 'Historical Fiction',
  Survival = 'Survival'
}

export interface StoryState {
  title: string;
  narrative: string; // The current story text
  narrativeTranslation?: string; // Turkish translation
  choices: string[]; // Options for the user
  imagePrompt?: string; // For generating scene images later
  isEnding: boolean; // Is this the end of the story?
}

// --- STUDY HUB TYPES (NEW) ---

export interface PlacementQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  level: string; // A1, A2, etc.
}

export interface NewsArticle {
  id: string;
  title: string;
  content: string; // Short summary
  translation: string;
  keywords: { word: string; meaning: string }[];
  level: string;
}

export interface WritingFeedback {
  correctedText: string;
  score: number; // 0-100
  critique: string; // General feedback
  mistakes: { original: string; correction: string; explanation: string }[];
}

export interface IdiomCard {
  idiom: string;
  meaning: string;
  origin: string;
  example: string;
}

export interface ShadowingResult {
  score: number;
  feedback: string;
  transcript: string;
}

export interface GameQuestion {
  id: string;
  type: GameMode;
  // Matching Data
  pair?: { word: string; translation: string };
  // Cloze Data
  questionText?: string; // Sentence with ____
  correctAnswer?: string;
  options?: string[];
  // Scramble Data
  scrambledParts?: string[];
  correctSentence?: string;
  // Quiz/Listening/Speaking Data
  word?: string; // The target word
  correctMeaning?: string; // The correct translation or definition
  wrongMeanings?: string[]; // Distractors (or wrong words for Listening)
  // Hint Data (Universal)
  sentenceTranslation?: string; // Turkish translation of the sentence (for Scramble/Cloze hints)
  hintText?: string; // Generic hint text
}

export interface VocabularyItem {
  id: string;
  word: string; // Kelime veya kısa öbek
  translation: string; // Anlamı
  context: string; // Hangi cümlede geçtiği
  timestamp: number;
}

export interface CustomWord {
  id: string;
  word: string;
  level?: string; // A1, B2 vs.
  category?: string; // Business, Travel, Food etc.
  source?: string; // Oxford 3000, User List vs.
}

export interface PracticeResult {
  isCorrect: boolean;
  feedback: string;
  betterSentence?: string;
  score: number; // 0-100
}

// --- SESSION HISTORY ---
export interface SessionRecord {
  id: string;
  date: string;
  durationSeconds: number;
  subject?: string;
  questionsSolved?: number;
  correctAnswers?: number;
  summary: string; // First few lines or generated summary
  fullTranscript: string; // For context resumption
  language: TargetLanguage;
}

// --- SENTENCE PATTERNS ---
export interface DailyPattern {
  id: string;
  pattern: string; // e.g. "I'm thinking of + V-ing"
  meaning: string; // e.g. "...yapmayı düşünüyorum"
  explanation: string; // Short usage explanation
  exampleSentence: string;
  exampleTranslation: string;
  level: string; // A1, B1 etc.
}

// --- GAMIFICATION TYPES ---
export interface Quest {
  id: string;
  description: string;
  target: number;
  progress: number;
  isCompleted: boolean;
  type: 'message' | 'session' | 'vocab' | 'game_points' | 'quiz';
  xpReward: number;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  emoji: string;
  conditionType: 'totalMessages' | 'vocabularyCount' | 'sessionsCompleted' | 'storiesCompleted' | 'currentStreak' | 'totalGamePoints';
  threshold: number;
}

export interface DailyStat {
  date: string; // YYYY-MM-DD
  messageCount: number;
  wordsLearned: number;
  minutesSpent: number; // Tahmini süre
}

export interface SubjectStat {
  total: number;
  correct: number;
}

export interface UserStats {
  totalMessages: number;
  totalErrorsFixed: number;
  vocabularyCount: number;
  sessionsCompleted: number;
  totalTimeSeconds: number;
  practiceScoreTotal: number;
  wordsPracticed: number;
  totalGamePoints: number;
  storiesCompleted: number;

  // Gamification
  currentStreak: number;
  maxStreak: number;
  lastLoginDate: string;
  badges: string[];
  dailyQuests: Quest[];
  lastQuestDate: string;
  level: number;
  currentXP: number;
  weeklyXP: number;
  weeklyXPResetDate: string; // YYYY-MM-DD of last Monday reset

  // Economy & Growth
  credits: number; // For shop or rewards
  referralCode: string; // My unique code
  referralCount: number; // How many people I invited
  redeemedReferral: boolean; // Did I redeem someone else's code?

  // Analytics
  dailyActivity: DailyStat[];
  subjectStats: Record<string, SubjectStat>;

  // Avatar
  unlockedItemIds: string[]; // Satın alınan eşyaların ID listesi
  avatarConfig: AvatarConfig;
}

// --- AVATAR SYSTEM ---
export interface AvatarConfig {
  baseId: string;
  hatId: string;
  glassesId: string;
  bgColor: string;
  frameId: string;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  baseId: 'face_smile',
  hatId: 'none',
  glassesId: 'none',
  bgColor: '#e2e8f0',
  frameId: 'none',
};

export interface AvatarItem {
  id: string;
  name: string;
  emoji: string;
  requiredXP: number;
  price?: number; // XP price. If set, requiredXP can be ignored or treated as alternative.
  category: 'base' | 'hat' | 'glasses' | 'bg' | 'frame';
  color?: string; // for bg items
  description?: string; // Optional flavor text
}

// ... (AVATAR_BASES, AVATAR_HATS, etc. defined here - assume unchanged)

export const AVATAR_BASES: AvatarItem[] = [
  { id: 'face_smile', name: 'Gülümse', emoji: '😊', requiredXP: 0, category: 'base' },
  { id: 'face_cool', name: 'Havalı', emoji: '😎', requiredXP: 0, category: 'base' },
  { id: 'face_nerd', name: 'Çalışkan', emoji: '🤓', requiredXP: 0, category: 'base' },
  { id: 'face_wink', name: 'Göz Kırp', emoji: '😜', requiredXP: 0, category: 'base' },
  { id: 'face_star', name: 'Yıldız', emoji: '🤩', requiredXP: 100, category: 'base' },
  { id: 'face_tongue', name: 'Dil', emoji: '😋', requiredXP: 200, category: 'base' },
  { id: 'face_cat', name: 'Kedi', emoji: '😺', requiredXP: 400, category: 'base' },
  { id: 'face_dog', name: 'Köpek', emoji: '🐶', requiredXP: 600, category: 'base' },
  { id: 'face_panda', name: 'Panda', emoji: '🐼', requiredXP: 800, category: 'base' },
  { id: 'face_fox', name: 'Tilki', emoji: '🦊', requiredXP: 1000, category: 'base' },
  { id: 'face_owl', name: 'Baykuş', emoji: '🦉', requiredXP: 1500, category: 'base' },
  { id: 'face_lion', name: 'Aslan', emoji: '🦁', requiredXP: 2000, category: 'base' },
  { id: 'face_wolf', name: 'Kurt', emoji: '🐺', requiredXP: 2500, category: 'base' },
  { id: 'face_unicorn', name: 'Unicorn', emoji: '🦄', requiredXP: 3000, category: 'base' },
  { id: 'face_dragon', name: 'Ejderha', emoji: '🐲', requiredXP: 4000, category: 'base' },
  { id: 'face_phoenix', name: 'Anka', emoji: '🦅', requiredXP: 5000, category: 'base' },
  { id: 'face_alien', name: 'Uzaylı', emoji: '👽', requiredXP: 6000, category: 'base' },
  { id: 'face_robot', name: 'Robot', emoji: '🤖', requiredXP: 7500, category: 'base' },
  { id: 'face_ghost', name: 'Hayalet', emoji: '👻', requiredXP: 9000, category: 'base' },
  { id: 'face_skull', name: 'Korsan', emoji: '☠️', requiredXP: 10000, category: 'base' },
];

export const AVATAR_HATS: AvatarItem[] = [
  { id: 'none', name: 'Yok', emoji: '➖', requiredXP: 0, category: 'hat' },
  { id: 'hat_cap', name: 'Şapka', emoji: '🧢', requiredXP: 0, category: 'hat' },
  { id: 'hat_graduation', name: 'Mezuniyet', emoji: '🎓', requiredXP: 200, category: 'hat' },
  { id: 'hat_crown', name: 'Taç', emoji: '👑', requiredXP: 500, category: 'hat' },
  { id: 'hat_tophat', name: 'Silindir', emoji: '🎩', requiredXP: 1000, category: 'hat' },
  { id: 'hat_helmet', name: 'Kask', emoji: '⛑️', requiredXP: 2000, category: 'hat' },
  { id: 'hat_ribbon', name: 'Kurdele', emoji: '🎀', requiredXP: 3000, category: 'hat' },
  { id: 'hat_crystal', name: 'Kristal', emoji: '💠', requiredXP: 5000, category: 'hat' },
  // PREVIOUS SHOP ITEMS -> NOW HIGH LEVEL REWARDS
  { id: 'hat_cowboy', name: 'Kovboy', emoji: '🤠', requiredXP: 10000, category: 'hat' },
  { id: 'hat_santa', name: 'Noel Baba', emoji: '🎅', requiredXP: 25000, category: 'hat' },
  { id: 'hat_wizard', name: 'Büyücü', emoji: '🧙‍♂️', requiredXP: 40000, category: 'hat' },
  { id: 'hat_detective', name: 'Dedektif', emoji: '🕵️', requiredXP: 55000, category: 'hat' },
  { id: 'hat_chef', name: 'Aşçı', emoji: '👨‍🍳', requiredXP: 70000, category: 'hat' },
  { id: 'hat_party', name: 'Parti', emoji: '🥳', requiredXP: 85000, category: 'hat' },
  { id: 'hat_pirate', name: 'Korsan', emoji: '🏴‍☠️', requiredXP: 100000, category: 'hat' },
  { id: 'hat_ninja', name: 'Ninja', emoji: '🥷', requiredXP: 120000, category: 'hat' },
  { id: 'hat_astro', name: 'Astronot', emoji: '👨‍🚀', requiredXP: 150000, category: 'hat' },
  { id: 'hat_king', name: 'Kral', emoji: '🤴', requiredXP: 200000, category: 'hat' },
  { id: 'hat_viking', name: 'Viking', emoji: '🐮', requiredXP: 225000, category: 'hat' },
  { id: 'hat_police', name: 'Polis', emoji: '👮', requiredXP: 250000, category: 'hat' },
  { id: 'hat_artist', name: 'Ressam', emoji: '🎨', requiredXP: 275000, category: 'hat' },
  { id: 'hat_samurai', name: 'Samuray', emoji: '👹', requiredXP: 300000, category: 'hat' },
  { id: 'hat_elf', name: 'Elf', emoji: '🧝', requiredXP: 325000, category: 'hat' },
  { id: 'hat_flower', name: 'Çiçek', emoji: '🌺', requiredXP: 350000, category: 'hat' },
];

export const AVATAR_GLASSES: AvatarItem[] = [
  { id: 'none', name: 'Yok', emoji: '➖', requiredXP: 0, category: 'glasses' },
  { id: 'glasses_round', name: 'Yuvarlak', emoji: '👓', requiredXP: 200, category: 'glasses' },
  { id: 'glasses_sun', name: 'Güneş', emoji: '🕶️', requiredXP: 500, category: 'glasses' },
  { id: 'glasses_3d', name: '3D', emoji: '🥽', requiredXP: 1000, category: 'glasses' },

  // SHOP ITEMS - GLASSES -> NOW REWARDS
  { id: 'glasses_vr', name: 'VR Gözlük', emoji: '🥽', requiredXP: 10000, category: 'glasses', description: 'Geleceği gör!', style: { filter: 'invert(1) hue-rotate(180deg)', transform: 'scale(1.1)' } },
  { id: 'glasses_pixel', name: 'Thug Life', emoji: '🕶️', requiredXP: 25000, category: 'glasses', description: 'Havalı ol.', style: { filter: 'contrast(1.5)', transform: 'scale(1.2) rotate(-2deg)' } },
  { id: 'glasses_diving', name: 'Dalgıç', emoji: '🤿', requiredXP: 40000, category: 'glasses', description: 'Okyanusları keşfet.', style: { filter: 'hue-rotate(30deg)' } },
  { id: 'glasses_aviator', name: 'Pilot', emoji: '🕶️', requiredXP: 55000, category: 'glasses', style: { filter: 'sepia(1) saturate(3) hue-rotate(-30deg)' } }, // Gold/Brown
  { id: 'glasses_cateye', name: 'Kedi Gözü', emoji: '👓', requiredXP: 70000, category: 'glasses', style: { filter: 'hue-rotate(-60deg)', transform: 'scale(1.1) rotate(-5deg)' } }, // Pink/Purple slanted
  { id: 'glasses_wayfarer', name: 'Klasik', emoji: '🕶️', requiredXP: 85000, category: 'glasses', style: { transform: 'scale(1.05)' } }, // Standard Black
  { id: 'glasses_ski', name: 'Kayak', emoji: '🥽', requiredXP: 100000, category: 'glasses', style: { filter: 'hue-rotate(180deg)' } }, // Blue/Cyan
  { id: 'glasses_matrix', name: 'Ajan', emoji: '🕶️', requiredXP: 120000, category: 'glasses', style: { filter: 'hue-rotate(100deg) brightness(1.2)', transform: 'scaleX(1.1)' } }, // Matrix Green
  { id: 'glasses_square', name: 'Kare', emoji: '👓', requiredXP: 150000, category: 'glasses', style: { filter: 'hue-rotate(150deg)' } }, // Blue/Teal Frame
];

export const AVATAR_BACKGROUNDS: AvatarItem[] = [
  { id: 'bg_indigo', name: 'Mor', emoji: '🟣', requiredXP: 0, category: 'bg', color: '#6366f1' },
  { id: 'bg_blue', name: 'Mavi', emoji: '🔵', requiredXP: 0, category: 'bg', color: '#3b82f6' },
  { id: 'bg_emerald', name: 'Yeşil', emoji: '🟢', requiredXP: 100, category: 'bg', color: '#10b981' },
  { id: 'bg_amber', name: 'Turuncu', emoji: '🟠', requiredXP: 300, category: 'bg', color: '#f59e0b' },
  { id: 'bg_rose', name: 'Pembe', emoji: '🩷', requiredXP: 500, category: 'bg', color: '#f43f5e' },
  { id: 'bg_cyan', name: 'Turkuaz', emoji: '🩵', requiredXP: 800, category: 'bg', color: '#06b6d4' },
  { id: 'bg_purple', name: 'Eflatun', emoji: '🟪', requiredXP: 1200, category: 'bg', color: '#a855f7' },
  { id: 'bg_gradient1', name: 'Günbatımı', emoji: '🌅', requiredXP: 1500, category: 'bg', color: 'linear-gradient(135deg, #f97316, #ec4899)' },
  { id: 'bg_gradient2', name: 'Okyanus', emoji: '🌊', requiredXP: 2000, category: 'bg', color: 'linear-gradient(135deg, #06b6d4, #6366f1)' },
  { id: 'bg_gradient3', name: 'Orman', emoji: '🌲', requiredXP: 2500, category: 'bg', color: 'linear-gradient(135deg, #10b981, #065f46)' },
  { id: 'bg_gradient4', name: 'Galaxy', emoji: '🌌', requiredXP: 3500, category: 'bg', color: 'linear-gradient(135deg, #312e81, #7c3aed, #ec4899)' },
  { id: 'bg_gradient5', name: 'Ateş', emoji: '🔥', requiredXP: 4500, category: 'bg', color: 'linear-gradient(135deg, #dc2626, #f97316, #fbbf24)' },
  { id: 'bg_gradient6', name: 'Neon', emoji: '💜', requiredXP: 5500, category: 'bg', color: 'linear-gradient(135deg, #7c3aed, #06b6d4, #10b981)' },
  { id: 'bg_gradient7', name: 'Aurora', emoji: '✨', requiredXP: 7000, category: 'bg', color: 'linear-gradient(135deg, #22d3ee, #a78bfa, #f472b6)' },
  { id: 'bg_rainbow', name: 'Gökkuşağı', emoji: '🌈', requiredXP: 8500, category: 'bg', color: 'linear-gradient(135deg, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6)' },
  { id: 'bg_gold', name: 'Altın', emoji: '🏆', requiredXP: 10000, category: 'bg', color: 'linear-gradient(135deg, #fbbf24, #f59e0b, #d97706, #fbbf24)' },
  // SHOP ITEMS - BACKGROUNDS -> NOW REWARDS
  { id: 'bg_space', name: 'Uzay', emoji: '🚀', requiredXP: 10000, category: 'bg', color: 'radial-gradient(circle at center, #1e1b4b, #000000)', description: 'Sonsuzluk.' },
  { id: 'bg_cyber', name: 'Cyberpunk', emoji: '🌃', requiredXP: 25000, category: 'bg', color: 'repeating-linear-gradient(45deg, #1e1b4b 0, #1e1b4b 10px, #312e81 10px, #312e81 20px)', description: 'Teknolojik.' },
  { id: 'bg_magical', name: 'Büyülü', emoji: '✨', requiredXP: 40000, category: 'bg', color: 'conic-gradient(from 0deg, #ff0080, #7928ca, #ff0080)', description: 'Hipnotize edici.' },
  { id: 'bg_sakura', name: 'Sakura', emoji: '🌸', requiredXP: 60000, category: 'bg', color: 'linear-gradient(to top, #fbc2eb 0%, #a6c1ee 100%)' },
  { id: 'bg_stars', name: 'Yıldızlı Gece', emoji: '🌃', requiredXP: 80000, category: 'bg', color: 'linear-gradient(to bottom, #0f2027, #203a43, #2c5364)' },
  { id: 'bg_sunset_beach', name: 'Kumsal', emoji: '🏖️', requiredXP: 100000, category: 'bg', color: 'linear-gradient(to top, #fad0c4 0%, #ffd1ff 100%)' },
  { id: 'bg_matrix', name: 'Matrix', emoji: '💻', requiredXP: 150000, category: 'bg', color: 'linear-gradient(0deg, #000000 0%, #0daa0d 100%)' },
];

export const AVATAR_FRAMES: AvatarItem[] = [
  { id: 'none', name: 'Yok', emoji: '➖', requiredXP: 0, category: 'frame' },
  { id: 'frame_silver', name: 'Gümüş', emoji: '⚪', requiredXP: 300, category: 'frame' },
  { id: 'frame_gold', name: 'Altın', emoji: '🟡', requiredXP: 1000, category: 'frame' },
  { id: 'frame_diamond', name: 'Elmas', emoji: '💎', requiredXP: 2000, category: 'frame' },
  { id: 'frame_emerald', name: 'Zümrüt', emoji: '💚', requiredXP: 3500, category: 'frame' },
  { id: 'frame_fire', name: 'Ateş', emoji: '🔥', requiredXP: 5000, category: 'frame' },
  { id: 'frame_neon', name: 'Neon', emoji: '💜', requiredXP: 7000, category: 'frame' },
  { id: 'frame_rainbow', name: 'Gökkuşağı', emoji: '🌈', requiredXP: 8500, category: 'frame' },
  { id: 'frame_legendary', name: 'Efsanevi', emoji: '🌟', requiredXP: 10000, category: 'frame' },
  // SHOP ITEMS - FRAMES -> NOW REWARDS
  { id: 'frame_cyber', name: 'Siber', emoji: '👾', requiredXP: 50000, category: 'frame', description: 'Glitched efekt.' },
  { id: 'frame_angel', name: 'Melek', emoji: '👼', requiredXP: 100000, category: 'frame', description: 'Kutsal hale.' },
  { id: 'frame_demon', name: 'Şeytan', emoji: '😈', requiredXP: 150000, category: 'frame', description: 'Karanlık güç.' },
  { id: 'frame_nature', name: 'Doğa', emoji: '🌿', requiredXP: 200000, category: 'frame', description: 'Yapraklar.' },
  { id: 'frame_ice', name: 'Buz', emoji: '❄️', requiredXP: 250000, category: 'frame', description: 'Dondurucu.' },
  { id: 'frame_lightning', name: 'Yıldırım', emoji: '⚡', requiredXP: 300000, category: 'frame', description: 'Elektrik saçar.' },
  { id: 'frame_royal', name: 'Kraliyet', emoji: '👑', requiredXP: 350000, category: 'frame', description: 'Asil.' },
  { id: 'frame_tech', name: 'Tekno', emoji: '🦾', requiredXP: 400000, category: 'frame', description: 'Devreler.' },
];

export interface AppSettings {
  nativeLanguage: NativeLanguage; // NEW
  targetLanguage: TargetLanguage;
  englishDialect: EnglishDialect; // NEW (Relevant only if Target is English)
  speakingStyle: SpeakingStyle; // NEW
  proficiencyLevel: ProficiencyLevel;
  tutorPersona: TutorPersona;
  lessonMode: LessonMode;

  focusTopic: string;

  voiceOutput: boolean;
  speechSpeed: number; // 0.5 - 1.5
  visualizerStyle: VisualizerStyle;

  voiceName: string; // Seçilen sesin adı (Puck, Kore, vb.)


  // API & Models
  apiKeys: string[]; // User added keys
  textModel: string; // Selected Gemini Model ID for Chat
  audioModel: string; // Selected Gemini Model ID for Live/TTS
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  translation?: string;
  hints?: string;
  timestamp: number;
  isError?: boolean;
  audioData?: AudioBuffer;
  isPlaying?: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  nativeLanguage: NativeLanguage.Turkish,
  targetLanguage: TargetLanguage.English,
  englishDialect: EnglishDialect.American,
  speakingStyle: SpeakingStyle.Standard,
  proficiencyLevel: ProficiencyLevel.Beginner,
  tutorPersona: TutorPersona.FriendlyLocal,
  lessonMode: LessonMode.Conversation,
  focusTopic: '',
  voiceOutput: true,
  speechSpeed: 1.0,
  visualizerStyle: VisualizerStyle.Orb,
  voiceName: 'Puck',

  apiKeys: [],
  textModel: 'gemini-2.0-flash-exp',
  audioModel: 'gemini-2.5-flash-native-audio-preview-12-2025'
};

export const DEFAULT_STATS: UserStats = {
  totalMessages: 0,
  totalErrorsFixed: 0,
  vocabularyCount: 0,
  sessionsCompleted: 0,
  totalTimeSeconds: 0,
  practiceScoreTotal: 0,
  wordsPracticed: 0,
  totalGamePoints: 0,
  storiesCompleted: 0,

  currentStreak: 0,
  maxStreak: 0,
  lastLoginDate: '',
  badges: [],
  dailyQuests: [],
  lastQuestDate: '',
  level: 1,
  currentXP: 0,
  weeklyXP: 0,
  weeklyXPResetDate: '',

  credits: 0,
  referralCode: '',
  referralCount: 0,
  redeemedReferral: false,

  unlockedItemIds: [], // Başlangıçta satın alınan ekstra eşya yok

  dailyActivity: [],
  subjectStats: {},
  avatarConfig: DEFAULT_AVATAR,
};

export interface Story {
  id: string;
  title: string;
  thumbnail: string;
  contentImage: string;
  text?: string;
  color?: string; // e.g. 'from-pink-500 to-rose-500'
  date: string;
  viewed?: boolean;
}
