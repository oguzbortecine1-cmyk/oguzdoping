import { Question } from '../types/question';

/**
 * Service for managing questions and quiz data
 */
class QuestionService {
    private static STORAGE_KEY = 'catli_questions';

    /**
     * Parse questions from text files
     * Format: 
     * 1. Question text?
     * A) Option 1
     * B) Option 2
     * C) Option 3
     * D) Option 4
     */
    static parseQuestionsFromText(
        questionText: string,
        answerText: string,
        category: Question['category']
    ): Question[] {
        const questions: Question[] = [];
        const questionBlocks = questionText.split(/\n\n+/);
        const answerBlocks = answerText.split(/\n\n+/);

        questionBlocks.forEach((block, index) => {
            const lines = block.trim().split('\n');
            if (lines.length < 5) return; // Need question + 4 options

            // Extract question number and text
            const firstLine = lines[0];
            const questionMatch = firstLine.match(/^(\d+)\.\s+(.+)$/);
            if (!questionMatch) return;

            const questionId = parseInt(questionMatch[1]);
            const questionText = questionMatch[2];

            // Extract options
            const options: string[] = [];
            for (let i = 1; i < Math.min(5, lines.length); i++) {
                const optionMatch = lines[i].match(/^[A-D]\)\s+(.+)$/);
                if (optionMatch) {
                    options.push(optionMatch[1]);
                }
            }

            if (options.length !== 4) return; // Need exactly 4 options

            // Parse answer from answer text
            const answerBlock = answerBlocks[index];
            let correctOption = 0;
            let explanation = '';

            if (answerBlock) {
                const answerLines = answerBlock.trim().split('\n');
                const answerMatch = answerLines[0].match(/^(\d+)\.\s+([A-D])$/);
                if (answerMatch && parseInt(answerMatch[1]) === questionId) {
                    const correctLetter = answerMatch[2];
                    correctOption = correctLetter.charCodeAt(0) - 'A'.charCodeAt(0);
                }

                // Extract explanation (everything after first line)
                if (answerLines.length > 1) {
                    explanation = answerLines.slice(1).join('\n').replace(/^Açıklama:\s*/, '').trim();
                }
            }

            questions.push({
                id: questionId,
                category,
                text: questionText,
                options,
                correctOption,
                explanation,
                difficulty: 'medium',
            });
        });

        return questions;
    }

    /**
     * Load questions from localStorage
     */
    static loadQuestions(): Question[] {
        const stored = localStorage.getItem(this.STORAGE_KEY);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                console.error('Failed to parse stored questions:', e);
            }
        }
        return [];
    }

    /**
     * Save questions to localStorage
     */
    static saveQuestions(questions: Question[]): void {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(questions));
    }

    /**
     * Get questions by category
     */
    static getQuestionsByCategory(
        category: Question['category'],
        limit?: number
    ): Question[] {
        const allQuestions = this.loadQuestions();
        const filtered = allQuestions.filter((q) => q.category === category);

        if (limit) {
            // Shuffle and return limited number
            return this.shuffleArray(filtered).slice(0, limit);
        }

        return filtered;
    }

    /**
     * Get random questions across all categories
     */
    static getRandomQuestions(count: number): Question[] {
        const allQuestions = this.loadQuestions();
        return this.shuffleArray(allQuestions).slice(0, count);
    }

    /**
     * Add or update a question
     */
    static upsertQuestion(question: Question): void {
        const questions = this.loadQuestions();
        const existingIndex = questions.findIndex((q) => q.id === question.id);

        if (existingIndex >= 0) {
            questions[existingIndex] = question;
        } else {
            questions.push(question);
        }

        this.saveQuestions(questions);
    }

    /**
     * Delete a question
     */
    static deleteQuestion(id: number): void {
        const questions = this.loadQuestions();
        const filtered = questions.filter((q) => q.id !== id);
        this.saveQuestions(filtered);
    }

    /**
     * Get all categories with question counts
     */
    static getCategoriesWithCounts(): Record<Question['category'], number> {
        const questions = this.loadQuestions();
        const counts: Record<string, number> = {};

        questions.forEach((q) => {
            counts[q.category] = (counts[q.category] || 0) + 1;
        });

        return counts as Record<Question['category'], number>;
    }

    /**
     * Shuffle array utility
     */
    private static shuffleArray<T>(array: T[]): T[] {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    /**
     * Initialize questions from JSON file (called on app start)
     */
    static async initializeQuestions(): Promise<void> {
        // Always try to fetch latest if possible, or check if we have enough questions
        const existing = this.loadQuestions();

        try {
            const response = await fetch('/all_questions.json');
            if (response.ok) {
                const questions = await response.json();
                if (questions && questions.length > 0) {
                    this.saveQuestions(questions);
                    console.log(`Initialized/Synced ${questions.length} total questions from JSON`);
                }
            } else if (existing.length === 0) {
                console.warn('Could not load all_questions.json and localStorage is empty');
            }
        } catch (error) {
            console.error('Failed to initialize questions:', error);
        }
    }
}

export default QuestionService;
