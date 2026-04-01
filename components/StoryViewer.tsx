import React, { useState, useEffect, useRef } from 'react';
import { Story } from '../types';
import { X, ChevronLeft, ChevronRight, Heart, Share2 } from 'lucide-react';

interface StoryViewerProps {
    stories: Story[];
    initialStoryId: string;
    onClose: () => void;
    onComplete: (storyId: string) => void;
}

export const StoryViewer: React.FC<StoryViewerProps> = ({ stories, initialStoryId, onClose, onComplete }) => {
    // Determine initial index
    const initialIndex = stories.findIndex(s => s.id === initialStoryId);
    const [currentIndex, setCurrentIndex] = useState(initialIndex >= 0 ? initialIndex : 0);
    const [progress, setProgress] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const currentStory = stories[currentIndex];
    const STORY_DURATION = 5000; // 5 seconds per story
    const timerRef = useRef<number | null>(null);
    const startTimeRef = useRef<number>(Date.now());

    useEffect(() => {
        // Reset progress on story change
        setProgress(0);
        startTimeRef.current = Date.now();
        onComplete(currentStory.id); // Mark as viewed immediately or after 1s? Let's say immediate for simplicity or leave it

        const frame = () => {
            if (isPaused) {
                startTimeRef.current = Date.now() - (progress / 100 * STORY_DURATION);
                timerRef.current = requestAnimationFrame(frame);
                return;
            }

            const elapsed = Date.now() - startTimeRef.current;
            const newProgress = (elapsed / STORY_DURATION) * 100;

            if (newProgress >= 100) {
                handleNext();
            } else {
                setProgress(newProgress);
                timerRef.current = requestAnimationFrame(frame);
            }
        };

        timerRef.current = requestAnimationFrame(frame);

        return () => {
            if (timerRef.current) cancelAnimationFrame(timerRef.current);
        };
    }, [currentIndex, isPaused]);

    const handleNext = () => {
        if (currentIndex < stories.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
            onClose();
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        } else {
            // Restart current story? Or close? User behavior usually -> restart
            setProgress(0);
            startTimeRef.current = Date.now();
        }
    };

    const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
        // Simple logic: left side prev, right side next, hold pause
        // For now, implementing click-based navigation, hold to pause is tricky with React events cleanly in one go
        setIsPaused(true);
    };

    const handleTouchEnd = () => {
        setIsPaused(false);
    };

    if (!currentStory) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center">
            {/* Mobile Container aspect ratio */}
            <div className="w-full h-full md:max-w-md md:h-[90vh] md:rounded-[32px] overflow-hidden relative bg-slate-900">

                {/* Image Layer */}
                <div className="absolute inset-0">
                    <img
                        src={currentStory.contentImage || currentStory.thumbnail}
                        alt="Story Content"
                        className="w-full h-full object-cover"
                    />
                    {/* Gradient Overlay for text visibility */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80"></div>
                </div>

                {/* Top Interface */}
                <div className="absolute top-0 left-0 right-0 p-4 pt-6 z-20 flex flex-col gap-2">
                    {/* Progress Bars */}
                    <div className="flex gap-1">
                        {stories.map((s, idx) => (
                            <div key={s.id} className="h-1 flex-1 bg-white/30 rounded-full overflow-hidden">
                                {idx < currentIndex && <div className="h-full w-full bg-white"></div>}
                                {idx === currentIndex && <div className="h-full bg-white transition-all ease-linear duration-100" style={{ width: `${progress}%` }}></div>}
                            </div>
                        ))}
                    </div>

                    {/* Header */}
                    <div className="flex items-center justify-between mt-1">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full border border-white/50 overflow-hidden">
                                <img src={currentStory.thumbnail} className="w-full h-full object-cover" />
                            </div>
                            <span className="text-white font-bold text-sm shadow-sm">{currentStory.title}</span>
                            <span className="text-white/60 text-xs font-medium">{new Date(currentStory.date).toLocaleDateString()}</span>
                        </div>
                        <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-full text-white">
                            <X size={24} />
                        </button>
                    </div>
                </div>

                {/* Touch Areas for Navigation */}
                <div className="absolute inset-0 flex z-10">
                    <div
                        className="flex-1 h-full"
                        onClick={handlePrev}
                        onMouseDown={handleTouchStart} onMouseUp={handleTouchEnd}
                        onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}
                    ></div>
                    <div
                        className="flex-1 h-full"
                        onClick={handleNext}
                        onMouseDown={handleTouchStart} onMouseUp={handleTouchEnd}
                        onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}
                    ></div>
                </div>

                {/* Bottom Content */}
                <div className="absolute bottom-0 left-0 right-0 p-6 z-20">
                    {currentStory.text && (
                        <div className="mb-6">
                            <p className="text-white text-lg font-medium leading-relaxed drop-shadow-md text-center">
                                {currentStory.text}
                            </p>
                        </div>
                    )}

                    {/* Interaction Buttons (Visual only for now) */}
                    <div className="flex items-center justify-between">
                        <div className="flex bg-white/10 backdrop-blur-md rounded-full px-4 py-2 border border-white/20 flex-1 mr-4">
                            <input type="text" placeholder="Mesaj gönder..." className="bg-transparent outline-none text-white text-sm placeholder:text-white/60 w-full" disabled />
                        </div>
                        <button className="p-2 text-white hover:scale-110 transition-transform"><Heart size={28} /></button>
                        <button className="p-2 text-white hover:scale-110 transition-transform"><Share2 size={24} /></button>
                    </div>
                </div>

            </div>
        </div>
    );
};
