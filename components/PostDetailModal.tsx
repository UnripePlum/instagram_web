import React, { useState, useEffect } from 'react';
import { Post } from '@/models/post';
import Carousel from './Carousel';
import styles from '@/styles/Home.module.css'; // Reusing home styles for consistency, or create new module

interface PostDetailModalProps {
    post: Post;
    onClose: () => void;
}

const PostDetailModal: React.FC<PostDetailModalProps> = ({ post, onClose }) => {
    const [commentText, setCommentText] = useState('');
    const [localComments, setLocalComments] = useState(post.comments);
    const [isMobile, setIsMobile] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const formatRelativeTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d`;
        if (hours > 0) return `${hours}h`;
        if (minutes > 0) return `${minutes}m`;
        return 'now';
    };

    const handleCommentSubmit = async () => {
        if (!commentText.trim()) return;

        const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
        if (!currentUser.id) return;

        const optimisticComment = {
            user: currentUser.username,
            text: commentText,
            createdAt: new Date().toISOString()
        };

        // Optimistic UI update
        setLocalComments(prev => [...prev, optimisticComment]);
        setCommentText('');

        // Send to server
        try {
            const res = await fetch('/api/posts/comment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    postId: post.id,
                    userId: currentUser.id,
                    text: optimisticComment.text
                })
            });

            if (res.ok) {
                const serverComment = await res.json();
                // Replace optimistic comment with server response
                setLocalComments(prev => [
                    ...prev.slice(0, -1),
                    {
                        user: serverComment.user?.username || currentUser.username,
                        text: serverComment.text,
                        createdAt: serverComment.createdAt
                    }
                ]);
            } else {
                // Revert on error
                setLocalComments(prev => prev.slice(0, -1));
            }
        } catch (error) {
            console.error('Error posting comment:', error);
            // Revert on error
            setLocalComments(prev => prev.slice(0, -1));
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '20px'
        }} onClick={onClose}>
            <div style={{
                backgroundColor: 'white',
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                maxWidth: '98vw',
                maxHeight: '98vh',
                width: isMobile ? '95vw' : 'fit-content',
                height: isMobile ? '95vh' : 'fit-content',
                borderRadius: '4px',
                overflow: isMobile ? 'auto' : 'hidden'
            }} onClick={e => e.stopPropagation()}>

                {/* Left/Top: Image - Square Container */}
                <div style={{
                    width: isMobile ? '100%' : 'min(95vh, 70vw)',
                    height: isMobile ? 'auto' : 'min(95vh, 70vw)',
                    aspectRatio: isMobile ? '1 / 1' : '1 / 1',
                    maxWidth: isMobile ? '100%' : 'none',
                    maxHeight: isMobile ? '70vh' : 'none',
                    backgroundColor: 'black',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    flexShrink: 0
                }}>
                    {post.images && post.images.length > 1 ? (
                        <Carousel images={post.images} />
                    ) : (
                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                            {!imageLoaded && (
                                <div style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    background: 'linear-gradient(90deg, #efefef 0%, #f5f5f5 20%, #efefef 40%, #efefef 100%)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 1.5s infinite'
                                }} />
                            )}
                            <img
                                src={post.img}
                                alt="Post"
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    opacity: imageLoaded ? 1 : 0,
                                    transition: 'opacity 0.2s'
                                }}
                                onLoad={() => setImageLoaded(true)}
                            />
                        </div>
                    )}
                </div>

                {/* Right/Bottom: Comments & Info */}
                <div style={{
                    width: isMobile ? '100%' : 'min(500px, 28vw)',
                    minWidth: isMobile ? 'auto' : '400px',
                    height: isMobile ? 'auto' : 'min(95vh, 70vw)',
                    maxHeight: isMobile ? 'none' : 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    borderLeft: isMobile ? 'none' : '1px solid #dbdbdb',
                    borderTop: isMobile ? '1px solid #dbdbdb' : 'none',
                    flexShrink: 0
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '14px 16px',
                        borderBottom: '1px solid #dbdbdb',
                        display: 'flex',
                        alignItems: 'center'
                    }}>
                        <img
                            src={post.userImage}
                            alt={post.user}
                            style={{ width: '32px', height: '32px', borderRadius: '50%', marginRight: '10px' }}
                        />
                        <span style={{ fontWeight: 'bold', fontSize: '14px' }}>{post.user}</span>
                    </div>

                    {/* Comments List */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: '16px'
                    }}>
                        {/* Caption as first comment */}
                        <div style={{ display: 'flex', marginBottom: '16px' }}>
                            <img
                                src={post.userImage}
                                alt={post.user}
                                style={{ width: '32px', height: '32px', borderRadius: '50%', marginRight: '10px' }}
                            />
                            <div>
                                <span style={{ fontWeight: 'bold', fontSize: '14px', marginRight: '5px' }}>{post.user}</span>
                                <span style={{ fontSize: '14px' }}>{post.text}</span>
                                <div style={{ fontSize: '12px', color: '#8e8e8e', marginTop: '4px' }}>14h</div>
                            </div>
                        </div>

                        {/* Actual Comments */}
                        {localComments.map((c, i) => (
                            <div key={i} style={{ display: 'flex', marginBottom: '16px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '50%', marginRight: '10px', backgroundColor: '#efefef', flexShrink: 0 }}>
                                    {/* Placeholder for commenter avatar if not available in comment object, or use a default */}
                                    <img src="/profiles/default.png" alt="user" style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
                                </div>
                                <div>
                                    <span style={{ fontWeight: 'bold', fontSize: '14px', marginRight: '5px' }}>{c.user}</span>
                                    <span style={{ fontSize: '14px' }}>{c.text}</span>
                                    <div style={{ fontSize: '12px', color: '#8e8e8e', marginTop: '4px' }}>
                                        {c.createdAt ? formatRelativeTime(c.createdAt) : 'now'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Footer (Actions & Input) */}
                    <div style={{
                        borderTop: '1px solid #dbdbdb',
                        padding: '10px 16px'
                    }}>
                        <div style={{ display: 'flex', gap: '16px', marginBottom: '10px' }}>
                            {/* Like Icon */}
                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626"><path d="m480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Zm0-108q96-86 158-147.5t98-107q36-45.5 50-81t14-70.5q0-60-40-100t-100-40q-47 0-87 26.5T518-680h-76q-15-41-55-67.5T300-774q-60 0-100 40t-40 100q0 35 14 70.5t50 81q36 45.5 98 107T480-228Zm0-273Z" /></svg>
                            {/* Comment Icon */}
                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626"><path d="M240-400h480v-80H240v80Zm0-120h480v-80H240v80Zm0-120h480v-80H240v80ZM880-80 720-240H160q-33 0-56.5-23.5T80-320v-480q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v720ZM160-320h594l46 45v-525H160v480Zm0 0v-480 480Z" /></svg>
                            {/* Share Icon */}
                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626"><path d="m397-115-99-184-184-99 71-70 145 25 102-102-317-135 84-86 385 68 124-124q23-23 57-23t57 23q23 23 23 56.5T822-709L697-584l68 384-85 85-136-317-102 102 26 144-71 71Z" /></svg>
                        </div>
                        <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '14px' }}>
                            Liked by {post.likedBy} and others
                        </div>
                        <div style={{ fontSize: '10px', color: '#8e8e8e', marginBottom: '16px', textTransform: 'uppercase' }}>
                            14 HOURS AGO
                        </div>
                        <div style={{ display: 'flex', borderTop: '1px solid #efefef', paddingTop: '16px' }}>
                            <input
                                type="text"
                                placeholder="Add a comment..."
                                value={commentText}
                                onChange={e => setCommentText(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter' && commentText.trim()) {
                                        handleCommentSubmit();
                                    }
                                }}
                                style={{
                                    flex: 1,
                                    border: 'none',
                                    outline: 'none',
                                    fontSize: '14px'
                                }}
                            />
                            <button
                                onClick={handleCommentSubmit}
                                style={{
                                    border: 'none',
                                    backgroundColor: 'transparent',
                                    color: commentText ? '#0095f6' : '#bce3fd',
                                    fontWeight: 'bold',
                                    cursor: commentText ? 'pointer' : 'default'
                                }}
                                disabled={!commentText}
                            >
                                Post
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <style jsx>{`
                @keyframes shimmer {
                    0% {
                        background-position: -200% 0;
                    }
                    100% {
                        background-position: 200% 0;
                    }
                }
            `}</style>
        </div>
    );
};

export default PostDetailModal;

