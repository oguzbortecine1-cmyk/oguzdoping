// Question types for the quiz system

export interface Question {
    id: number;
    category: 'turkish' | 'science' | 'social' | 'religion';
    text: string;
    options: string[]; // A, B, C, D options
    correctOption: number; // 0-3 index
    explanation: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    image?: string; // optional image path for visual questions (e.g. science)
}

export interface QuizProgress {
    questionId: number;
    isCorrect: boolean;
    timeSpent: number;
    selectedOption: number;
    timestamp: number;
}

export interface QuizSession {
    category: string;
    questions: Question[];
    progress: QuizProgress[];
    startTime: number;
    endTime?: number;
    score: number;
}

export interface QuizStats {
    totalQuestions: number;
    correctAnswers: number;
    wrongAnswers: number;
    accuracy: number;
    averageTime: number;
    xpEarned: number;
}
