import React, { useState, useEffect, useRef } from 'react';
import { Story } from '@/models/story';

interface StoryViewerProps {
    stories: Story[];
    initialStoryIndex: number;
    onClose: () => void;
    onStoryView?: (storyId: string) => void;
}

// Group stories by user
interface UserStories {
    userId: string;
    userName: string;
    userImage: string;
    stories: Story[];
}

export default function StoryViewer({ stories, initialStoryIndex, onClose, onStoryView }: StoryViewerProps) {
    // Group stories by user name
    const groupedStories: UserStories[] = [];
    const seenUsers = new Set<string>();

    stories.forEach((story) => {
        if (!seenUsers.has(story.name)) {
            seenUsers.add(story.name);
            groupedStories.push({
                userId: story.id,
                userName: story.name,
                userImage: story.img,
                stories: stories.filter(s => s.name === story.name)
            });
        }
    });

    // Find initial user and story indices
    const initialStory = stories[initialStoryIndex];
    const initialUserIndex = groupedStories.findIndex(g => g.userName === initialStory.name);
    const initialStoryIndexInUser = groupedStories[initialUserIndex]?.stories.findIndex(s => s.id === initialStory.id) || 0;

    const [currentUserIndex, setCurrentUserIndex] = useState(initialUserIndex);
    const [currentStoryIndex, setCurrentStoryIndex] = useState(initialStoryIndexInUser);
    const [progress, setProgress] = useState(0);
    const [slideDirection, setSlideDirection] = useState<'left' | 'right' | null>(null);
    const [isTransitioning, setIsTransitioning] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [replyText, setReplyText] = useState('');
    const STORY_DURATION = 5000; // 5 seconds
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number | null>(null);
    const pausedProgressRef = useRef<number>(0);

    const currentUser = groupedStories[currentUserIndex];
    const currentStory = currentUser?.stories[currentStoryIndex];
    const prevUser = currentUserIndex > 0 ? groupedStories[currentUserIndex - 1] : null;
    const nextUser = currentUserIndex < groupedStories.length - 1 ? groupedStories[currentUserIndex + 1] : null;

    useEffect(() => {
        if (currentStory && !isTransitioning) {
            startStoryTimer();
            // Mark story as viewed when it's displayed
            if (onStoryView) {
                onStoryView(currentStory.id);
            }
        }
        return () => stopStoryTimer();
    }, [currentUserIndex, currentStoryIndex, isTransitioning]);

    // Keyboard controls
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') {
                handlePrev();
            } else if (e.key === 'ArrowRight') {
                handleNext();
            } else if (e.key === ' ') {
                e.preventDefault();
                togglePause();
            } else if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [currentUserIndex, currentStoryIndex]);

    // Handle pause/resume
    useEffect(() => {
        if (isPaused) {
            pauseStoryTimer();
        } else {
            resumeStoryTimer();
        }
    }, [isPaused]);

    const startStoryTimer = () => {
        stopStoryTimer();
        setProgress(0);
        pausedProgressRef.current = 0;
        startTimeRef.current = Date.now();

        intervalRef.current = setInterval(() => {
            if (!isPaused) {
                const elapsed = Date.now() - (startTimeRef.current || 0);
                const newProgress = (elapsed / STORY_DURATION) * 100;

                if (newProgress >= 100) {
                    handleNext();
                } else {
                    setProgress(newProgress);
                }
            }
        }, 50); // Update every 50ms for smooth progress
    };

    const pauseStoryTimer = () => {
        if (startTimeRef.current) {
            const elapsed = Date.now() - startTimeRef.current;
            pausedProgressRef.current = elapsed;
        }
    };

    const resumeStoryTimer = () => {
        if (pausedProgressRef.current > 0) {
            startTimeRef.current = Date.now() - pausedProgressRef.current;
        }
    };

    const stopStoryTimer = () => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
    };

    const togglePause = () => {
        setIsPaused(prev => !prev);
    };

    const handleNext = () => {
        // Check if there are more stories for the current user
        if (currentStoryIndex < currentUser.stories.length - 1) {
            // Same user, just advance to next story (no animation)
            setCurrentStoryIndex(prev => prev + 1);
        } else if (currentUserIndex < groupedStories.length - 1) {
            // Different user, slide left animation
            switchToNextUser();
        } else {
            // No more stories, close viewer
            onClose();
        }
    };

    const handlePrev = () => {
        // Check if there are previous stories for the current user
        if (currentStoryIndex > 0) {
            // Same user, just go back to previous story (no animation)
            setCurrentStoryIndex(prev => prev - 1);
        } else if (currentUserIndex > 0) {
            // Different user, slide right animation
            switchToPrevUser();
        } else {
            // First story of first user, just restart timer
            startStoryTimer();
        }
    };

    const switchToNextUser = () => {
        if (currentUserIndex < groupedStories.length - 1) {
            setIsTransitioning(true);
            setSlideDirection('left');
            setTimeout(() => {
                setCurrentUserIndex(prev => prev + 1);
                setCurrentStoryIndex(0);
                setSlideDirection(null);
                setIsTransitioning(false);
            }, 300);
        }
    };

    const switchToPrevUser = () => {
        if (currentUserIndex > 0) {
            setIsTransitioning(true);
            setSlideDirection('right');
            setTimeout(() => {
                setCurrentUserIndex(prev => prev - 1);
                const prevUserData = groupedStories[currentUserIndex - 1];
                setCurrentStoryIndex(prevUserData.stories.length - 1);
                setSlideDirection(null);
                setIsTransitioning(false);
            }, 300);
        }
    };

    // Render story card helper
    const renderStoryCard = (user: UserStories | null, storyIdx: number, position: 'prev' | 'current' | 'next') => {
        if (!user) return null;

        const story = user.stories[storyIdx];
        const isPrev = position === 'prev';
        const isNext = position === 'next';
        const isCurrent = position === 'current';

        // Base position for each card (no animation)
        let basePosition = 0;
        if (isPrev) basePosition = -100;
        if (isCurrent) basePosition = 0;
        if (isNext) basePosition = 100;

        // Apply slide offset (all cards move together)
        let slideOffset = 0;
        if (slideDirection === 'left') {
            slideOffset = -100; // Everything moves left
        } else if (slideDirection === 'right') {
            slideOffset = 100; // Everything moves right
        }

        const finalPosition = basePosition + slideOffset;

        // Scale and opacity based on final position
        const scale = finalPosition === 0 ? 1 : 0.6;
        const opacity = finalPosition === 0 ? 1 : 0.4;
        const zIndex = finalPosition === 0 ? 100 : 50;
        const brightness = finalPosition === 0 ? 1 : 0.7;

        const cardStyles: React.CSSProperties = {
            position: 'absolute',
            height: '100vh',
            aspectRatio: '9 / 16',
            display: 'flex',
            flexDirection: 'column',
            transition: 'all 0.4s cubic-bezier(0.4, 0.0, 0.2, 1)',
            transformStyle: 'preserve-3d',
            transform: `translateX(calc(-50% + ${finalPosition}%)) scale(${scale})`,
            opacity: opacity,
            zIndex: zIndex,
            left: '50%',
            filter: `brightness(${brightness})`,
            backgroundColor: '#000'
        };

        return (
            <div key={`${user.userName}-${storyIdx}-${position}`} style={cardStyles}>
                <img
                    src={story?.storyId}
                    alt="Story"
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                    }}
                />
            </div>
        );
    };

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                backgroundColor: 'rgba(0, 0, 0, 0.95)',
                zIndex: 1000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                perspective: '1000px'
            }}
            onClick={(e) => {
                // Close when clicking on backdrop
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            {/* Close Button */}
            <button
                onClick={onClose}
                style={{
                    position: 'absolute',
                    top: 20,
                    right: 20,
                    background: 'none',
                    border: 'none',
                    color: 'white',
                    fontSize: 28,
                    cursor: 'pointer',
                    zIndex: 1002,
                    width: 40,
                    height: 40,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                ✕
            </button>

            {/* Left Arrow - Previous User */}
            {prevUser && (
                <button
                    onClick={switchToPrevUser}
                    style={{
                        position: 'absolute',
                        left: '5%',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 50,
                        height: 50,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        border: 'none',
                        color: 'white',
                        fontSize: 24,
                        cursor: 'pointer',
                        zIndex: 1001,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
                >
                    ‹
                </button>
            )}

            {/* Right Arrow - Next User */}
            {nextUser && (
                <button
                    onClick={switchToNextUser}
                    style={{
                        position: 'absolute',
                        right: '5%',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        width: 50,
                        height: 50,
                        borderRadius: '50%',
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        border: 'none',
                        color: 'white',
                        fontSize: 24,
                        cursor: 'pointer',
                        zIndex: 1001,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'background-color 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
                >
                    ›
                </button>
            )}

            {/* 3D Cover Flow Carousel Container */}
            <div style={{
                position: 'relative',
                width: '100%',
                height: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
            }}>
                {/* Render prev, current, next cards */}
                {prevUser && renderStoryCard(prevUser, 0, 'prev')}
                {renderStoryCard(currentUser, currentStoryIndex, 'current')}
                {nextUser && renderStoryCard(nextUser, 0, 'next')}

                {/* Current Story Overlay (Progress, Header, Footer) */}
                <div style={{
                    position: 'absolute',
                    height: '100vh',
                    aspectRatio: '9 / 16',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 101,
                    pointerEvents: 'none'
                }}>
                    {/* Progress Bars */}
                    <div style={{
                        display: 'flex',
                        gap: 4,
                        padding: '20px 10px',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        pointerEvents: 'none'
                    }}>
                        {currentUser?.stories.map((story, index) => (
                            <div key={story.id} style={{
                                flex: 1,
                                height: 3,
                                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                borderRadius: 2,
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    width: index < currentStoryIndex ? '100%' : index === currentStoryIndex ? `${progress}%` : '0%',
                                    height: '100%',
                                    backgroundColor: 'white',
                                    transition: index === currentStoryIndex ? 'width 50ms linear' : 'none'
                                }} />
                            </div>
                        ))}
                    </div>

                    {/* Header */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0 16px',
                        marginTop: 40,
                        color: 'white',
                        pointerEvents: 'auto'
                    }}>
                        <img
                            src={currentUser?.userImage}
                            alt={currentUser?.userName}
                            style={{ width: 32, height: 32, borderRadius: '50%', marginRight: 12, cursor: 'pointer' }}
                            onClick={onClose}
                        />
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{currentUser?.userName}</span>
                        <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14, marginLeft: 12 }}>12h</span>
                        <div style={{ flex: 1 }} />
                        <button
                            onClick={togglePause}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'white',
                                fontSize: 20,
                                cursor: 'pointer'
                            }}
                        >
                            {isPaused ? '▶' : '⏸'}
                        </button>
                    </div>

                    {/* Footer - Reply, Like, Share */}
                    <div style={{
                        position: 'absolute',
                        bottom: 20,
                        left: 0,
                        right: 0,
                        padding: '0 16px',
                        pointerEvents: 'auto'
                    }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            marginBottom: 12
                        }}>
                            <input
                                type="text"
                                placeholder="Send message..."
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                onFocus={() => setIsPaused(true)}
                                onBlur={() => setIsPaused(false)}
                                style={{
                                    flex: 1,
                                    padding: '12px 16px',
                                    backgroundColor: 'transparent',
                                    border: '1px solid rgba(255, 255, 255, 0.3)',
                                    borderRadius: 24,
                                    color: 'white',
                                    fontSize: 14,
                                    outline: 'none'
                                }}
                            />
                            <button
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'white',
                                    fontSize: 24,
                                    cursor: 'pointer',
                                    padding: 8
                                }}
                            >
                                ♡
                            </button>
                            <button
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'white',
                                    fontSize: 24,
                                    cursor: 'pointer',
                                    padding: 8
                                }}
                            >
                                ✈
                            </button>
                        </div>
                    </div>
                </div>

                {/* Navigation Click Areas on Current Story */}
                <div style={{
                    position: 'absolute',
                    height: '100vh',
                    aspectRatio: '9 / 16',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 102,
                    display: 'flex'
                }}>
                    <div
                        onClick={handlePrev}
                        onMouseDown={() => setIsPaused(true)}
                        onMouseUp={() => setIsPaused(false)}
                        onMouseLeave={() => setIsPaused(false)}
                        style={{
                            width: '30%',
                            height: '100%',
                            cursor: 'pointer'
                        }}
                    />
                    <div
                        onClick={handleNext}
                        onMouseDown={() => setIsPaused(true)}
                        onMouseUp={() => setIsPaused(false)}
                        onMouseLeave={() => setIsPaused(false)}
                        style={{
                            width: '70%',
                            height: '100%',
                            cursor: 'pointer'
                        }}
                    />
                </div>
            </div>
        </div>
    );
}
