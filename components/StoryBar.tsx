import React from 'react';
import { Story } from '../types';
import { Plus } from 'lucide-react';

interface StoryBarProps {
    stories: Story[];
    onViewStory: (id: string) => void;
    isAdmin?: boolean;
    onAddStory?: () => void;
}

export const StoryBar: React.FC<StoryBarProps> = ({ stories, onViewStory, isAdmin, onAddStory }) => {
    return (
        <div className="w-full overflow-x-auto no-scrollbar py-4 px-2 select-none">
            <div className="flex items-center gap-4">
                {/* Admin Add Button */}
                {isAdmin && (
                    <div className="flex flex-col items-center gap-2 cursor-pointer group" onClick={onAddStory}>
                        <div className="w-[68px] h-[68px] rounded-full p-[2px] border-2 border-dashed border-slate-300 group-hover:border-cyan-500 transition-colors">
                            <div className="w-full h-full rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-cyan-500 transition-colors">
                                <Plus size={24} />
                            </div>
                        </div>
                        <span className="text-[10px] font-bold text-slate-400">Ekle</span>
                    </div>
                )}

                {/* Stories List */}
                {stories.map((story) => {
                    const isViewed = story.viewed;
                    const RingColor = story.color || 'from-pink-500 via-red-500 to-yellow-500';

                    return (
                        <div key={story.id} className="flex flex-col items-center gap-2 cursor-pointer group" onClick={() => onViewStory(story.id)}>
                            <div className={`relative w-[72px] h-[72px] rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 ${isViewed ? 'bg-slate-200' : 'bg-gradient-to-tr ' + RingColor}`}>
                                <div className="w-full h-full rounded-full border-[3px] border-white overflow-hidden relative bg-white">
                                    <img
                                        src={story.thumbnail}
                                        alt={story.title}
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=Story'; }}
                                    />
                                </div>
                            </div>
                            <span className="text-[11px] font-bold text-slate-600 truncate max-w-[70px] text-center leading-tight">
                                {story.title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
