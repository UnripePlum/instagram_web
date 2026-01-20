import React, { useState, useEffect, useRef } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from 'next/router';
import { dataSource } from '@/services/data_source_dummy';
import { Story } from "@/models/story";
import { Suggestion } from "@/models/suggestion";
import { Post } from "@/models/post";
import StoryViewer from "@/components/StoryViewer";
import PostDetailModal from "@/components/PostDetailModal";
import Carousel from "@/components/Carousel";
import CreatePostModal from "@/components/CreatePostModal";
import styles from '@/styles/Home.module.css';


export default function Home() {
    const [stories, setStories] = useState<Story[]>([]);
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
    const [posts, setPosts] = useState<Post[]>([]);
    const [activeStory, setActiveStory] = useState<Story | null>(null); // Story to be rendered in DOM (for exit animation)
    const [isCardVisible, setIsCardVisible] = useState(false); // Controls card opacity and transform
    const [hoverPosition, setHoverPosition] = useState<{ top: number; left: number } | null>(null);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const [isHoverCardFollowHovered, setIsHoverCardFollowHovered] = useState(false);
    const [hoveredSuggestionId, setHoveredSuggestionId] = useState<string | null>(null);

    const [isSeeAllHovered, setIsSeeAllHovered] = useState(false);
    const [showAllSuggestions, setShowAllSuggestions] = useState(false);
    const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [currentUser, setCurrentUser] = useState<any>(null);

    // Notification State
    const [notifications, setNotifications] = useState<any[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isNotificationOpen, setIsNotificationOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<Post | null>(null);
    const [showCreatePostModal, setShowCreatePostModal] = useState(false);

    // Like Animation State
    const [showHeart, setShowHeart] = useState<{ [key: string]: boolean }>({});

    // Comment State
    const [commentInputs, setCommentInputs] = useState<{ [key: string]: string }>({});
    const [commentErrors, setCommentErrors] = useState<{ [key: string]: string }>({});

    // Image Loading State
    const [imageLoadingStates, setImageLoadingStates] = useState<{ [key: string]: boolean }>({});

    // Infinite Scroll State
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const observerTarget = useRef(null);

    // Helper functions for viewed stories
    const isStoryViewed = (storyId: string): boolean => {
        if (typeof window === 'undefined') return false;
        const viewedStories = JSON.parse(localStorage.getItem('viewedStories') || '[]');
        return viewedStories.includes(storyId);
    };

    const markStoryAsViewed = (storyId: string) => {
        if (typeof window === 'undefined') return;
        const viewedStories = JSON.parse(localStorage.getItem('viewedStories') || '[]');
        if (!viewedStories.includes(storyId)) {
            viewedStories.push(storyId);
            localStorage.setItem('viewedStories', JSON.stringify(viewedStories));
        }
    };

    const handleSearchChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchQuery(query);

        if (query.length > 0) {
            try {
                const res = await fetch(`/api/users/search?q=${query}`);
                const data = await res.json();
                setSearchResults(data);
            } catch (error) {
                console.error("Failed to search users:", error);
            }
        } else {
            setSearchResults([]);
        }
    };

    const toggleNotifications = async () => {
        if (!isNotificationOpen) {
            // Mark as read when opening
            if (unreadCount > 0 && currentUser) {
                try {
                    await fetch('/api/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: currentUser.id })
                    });
                    setUnreadCount(0);
                } catch (error) {
                    console.error("Failed to mark notifications as read", error);
                }
            }
        }
        setIsNotificationOpen(!isNotificationOpen);
    };

    const handleFollow = async (targetUserId: string, fromNotification: boolean = false) => {
        if (!currentUser || !currentUser.id) return;

        try {
            const res = await fetch('/api/users/follow', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    followerId: currentUser.id,
                    followingId: targetUserId
                })
            });

            if (res.ok) {
                if (fromNotification) {
                    // Update the specific notification's actor isFollowed state
                    setNotifications(prev => prev.map(n =>
                        n.actor.id === targetUserId
                            ? { ...n, actor: { ...n.actor, isFollowed: true } }
                            : n
                    ));
                } else {
                    // Update the specific user in suggestions to show as followed
                    setSuggestions(prev => prev.map(s =>
                        s.id === targetUserId ? { ...s, isFollowed: true } : s
                    ));
                }
            } else {
                console.error("Failed to follow user");
            }
        } catch (error) {
            console.error("Error following user:", error);
        }
    };

    // Use useEffect to fetch data only when component first mounts.
    // Without this, data requests repeat on every render, causing an infinite loop.
    const router = useRouter();

    // ... (keep existing state)

    const handleLogout = () => {
        localStorage.removeItem('user');
        router.push('/login');
    };

    // ... (keep existing handlers)

    useEffect(() => {
        const fetchData = async () => {
            try {
                const storedUser = localStorage.getItem('user');
                if (!storedUser) {
                    router.push('/login');
                    return;
                }

                const currentUserData = JSON.parse(storedUser);
                setCurrentUser(currentUserData);
                const userId = currentUserData.id;
                const username = currentUserData.username;

                const [storiesRes, suggestionsRes] = await Promise.all([
                    fetch(`/api/stories?userId=${userId}`),
                    fetch(`/api/users/suggestions?userId=${userId}`)
                ]);

                const storiesData = await storiesRes.json();
                const suggestionsData = await suggestionsRes.json();

                setStories(storiesData);

                // Fetch Notifications
                if (currentUserData && currentUserData.id) {
                    const notifRes = await fetch(`/api/notifications?userId=${currentUserData.id}`);
                    const notifData = await notifRes.json();
                    setNotifications(notifData.notifications || []);
                    setUnreadCount(notifData.unreadCount || 0);
                }

                if (Array.isArray(suggestionsData)) {
                    const mappedSuggestions = suggestionsData.map((s: any) => ({
                        id: s.id,
                        name: s.username,
                        img: s.image || '/profiles/default.png',
                        isFollowed: false // Initialize as false
                    }));
                    setSuggestions(mappedSuggestions);
                } else {
                    console.error("Suggestions data is not an array:", suggestionsData);
                    setSuggestions([]);
                }

                // Fetch posts after currentUser is set, passing userId directly
                fetchPosts(1, userId);
            } catch (error) {
                console.error("Failed to fetch data:", error);
            }
        };

        fetchData();
    }, []);

    const handleLike = async (post: Post) => {
        if (!currentUser) return;

        // Optimistic Update
        const isLiked = isPostLiked(post);
        const newLikedState = !isLiked;

        setPosts(prev => prev.map(p => {
            if (p.id === post.id) {
                let newLikes = [...p.likes];
                if (newLikedState) {
                    newLikes.push({ user: { username: currentUser.username } });
                } else {
                    newLikes = newLikes.filter(l => l.user?.username !== currentUser?.username);
                }
                return { ...p, likes: newLikes };
            }
            return p;
        }));

        try {
            await fetch('/api/posts/like', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ postId: post.id, userId: currentUser.id })
            });
        } catch (error) {
            console.error("Failed to toggle like:", error);
            // Revert on error (omitted for brevity, but recommended in prod)
        }
    };

    const isPostLiked = (post: Post) => {
        try {
            if (!currentUser) return false;
            if (!post.likes || !Array.isArray(post.likes)) return false;

            return post.likes.some((like: any) => {
                if (!like) return false;
                if (!like.user) return false;
                return like.user.username === currentUser.username;
            });
        } catch (e) {
            console.error("Error checking like status:", e);
            return false;
        }
    };

    const handleDoubleClick = (post: Post) => {
        // Show heart animation
        setShowHeart(prev => ({ ...prev, [post.id]: true }));
        setTimeout(() => {
            setShowHeart(prev => ({ ...prev, [post.id]: false }));
        }, 1000);

        // Like if not already liked
        if (!isPostLiked(post)) {
            handleLike(post);
        }
    };

    const handleCommentChange = (postId: string, text: string) => {
        setCommentInputs(prev => ({ ...prev, [postId]: text }));
    };

    const handleCommentSubmit = async (postId: string) => {
        const text = commentInputs[postId];
        if (!text || !text.trim() || !currentUser) return;

        try {
            const res = await fetch('/api/posts/comment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ postId, userId: currentUser.id, text })
            });

            if (res.ok) {
                const newComment = await res.json();

                // Optimistic update or refetch
                setPosts(prev => prev.map(p => {
                    if (p.id === postId) {
                        return {
                            ...p,
                            comments: [...p.comments, {
                                user: currentUser.username,
                                text: newComment.text,
                                createdAt: newComment.createdAt
                            }]
                        };
                    }
                    return p;
                }));

                // Clear input and error
                setCommentInputs(prev => ({ ...prev, [postId]: '' }));
                setCommentErrors(prev => ({ ...prev, [postId]: '' }));
            } else {
                console.error("Failed to post comment");
                setCommentErrors(prev => ({ ...prev, [postId]: 'Unable to post comment.' }));
            }
        } catch (error) {
            console.error("Error posting comment:", error);
            setCommentErrors(prev => ({ ...prev, [postId]: 'Please check your internet connection.' }));
        }
    };

    const fetchPosts = async (pageNum: number, userId?: string) => {
        if (isLoading) return;
        setIsLoading(true);
        try {
            const userIdToUse = userId || currentUser?.id || '';
            const res = await fetch(`/api/posts?page=${pageNum}&limit=5&userId=${userIdToUse}`);
            const data = await res.json();

            if (data.length === 0) {
                setHasMore(false);
            } else {
                const formattedPosts = data.map((post: any) => ({
                    id: post.id,
                    user: post.user?.username || 'Unknown',
                    userImage: post.user?.image || '/profiles/default.png',
                    img: post.img,
                    images: post.images || [], // Add images support
                    likes: post.likes || [],
                    text: post.text,
                    likedBy: post.likes?.[0]?.user?.username || 'others',
                    comments: post.comments?.map((c: any) => ({
                        user: c.user?.username || 'Unknown',
                        text: c.text,
                        createdAt: c.createdAt
                    })) || []
                }));

                if (pageNum === 1) {
                    // Replace posts on page 1 (initial load or refresh)
                    setPosts(formattedPosts);
                } else {
                    // Append posts on subsequent pages
                    setPosts(prev => {
                        // Filter out duplicates just in case
                        const newPosts = formattedPosts.filter((p: any) => !prev.some(existing => existing.id === p.id));
                        return [...prev, ...newPosts];
                    });
                }
            }
        } catch (error) {
            console.error("Failed to fetch posts:", error);
        } finally {
            setIsLoading(false);
        }
    };



    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && hasMore && !isLoading) {
                    setPage(prev => {
                        const nextPage = prev + 1;
                        fetchPosts(nextPage);
                        return nextPage;
                    });
                }
            },
            { threshold: 1.0 }
        );

        if (observerTarget.current) {
            observer.observe(observerTarget.current);
        }

        return () => {
            if (observerTarget.current) {
                observer.unobserve(observerTarget.current);
            }
        };
    }, [hasMore, isLoading]);

    const handleStoryEnter = (e: React.MouseEvent<HTMLDivElement>, story: Story) => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        const storyElement = e.currentTarget;
        const mainElement = storyElement.closest('main');
        if (!mainElement) return;

        const storyRect = storyElement.getBoundingClientRect();
        const mainRect = mainElement.getBoundingClientRect();

        setActiveStory(story);
        setHoverPosition({
            top: storyRect.bottom - mainRect.top + 10, // 10px gap
            left: storyRect.left - mainRect.left + storyRect.width / 2,
        });

        // Start animation after card is rendered in DOM.
        timeoutRef.current = setTimeout(() => {
            setIsCardVisible(true);
        }, 50);
    };

    const handleStoryLeave = () => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        // 사용자가 카드로 마우스를 옮길 시간을 주기 위해 지연을 둡니다.
        timeoutRef.current = setTimeout(() => {
            setIsCardVisible(false);
            // 퇴장 애니메이션이 끝난 후 DOM에서 카드를 제거합니다.
            timeoutRef.current = setTimeout(() => {
                setActiveStory(null);
            }, 200); // CSS transition 시간과 일치
        }, 300);
    };


    return (
        <>
            <Head>
                <title>Instagram UI Clone</title>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Lobster+Two:wght@400;700&family=Pacifico&display=swap" rel="stylesheet" />
            </Head>
            <div className={styles.container}>
                <header className={styles.header}>
                    <div className={styles.headerContent}>
                        <div className={styles.logoContainer}>
                            <img src="/instagram-logo.png" alt="Instagram Icon" style={{ height: 30 }} />
                            <div className={styles.logoText}>
                                Instagram
                            </div>
                        </div>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                placeholder="Search"
                                className={styles.searchInput}
                                value={searchQuery}
                                onChange={handleSearchChange}
                            />
                            {searchResults.length > 0 && (
                                <div className={styles.searchResults}>
                                    {searchResults.map(user => (
                                        <Link href={`/profile/${user.username}`} key={user.id} style={{ textDecoration: 'none', color: 'inherit' }}>
                                            <div className={styles.searchResultItem}>
                                                <img src={user.image} alt={user.username} className={styles.searchResultImage} />
                                                <div className={styles.searchResultInfo}>
                                                    <div className={styles.searchResultUsername}>{user.username}</div>
                                                    <div className={styles.searchResultName}>{user.name}</div>
                                                    <span className={styles.moreIcon}>...</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className={styles.navIcons}>
                            <span onClick={() => window.location.href = '/'} style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960"
                                width="24px" fill="#262626"><path
                                    d="M240-200h120v-240h240v240h120v-360L480-740 240-560v360Zm-80 80v-480l320-240 320 240v480H520v-240h-80v240H160Zm320-350Z" /></svg></span>
                            <Link href="/direct/inbox" style={{ textDecoration: 'none', color: 'inherit' }}>
                                <span style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960"
                                    width="24px" fill="#262626"><path
                                        d="M120-160v-640l760 320-760 320Zm80-120 474-200-474-200v140l240 60-240 60v140Zm0 0v-400 400Z" /></svg></span>
                            </Link>
                            <span onClick={() => setShowCreatePostModal(true)} style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626">
                                <path d="M440-440H200v-80h240v-240h80v240h240v80H520v240h-80v-240Z" />
                            </svg></span>
                            <Link href="/direct/inbox" style={{ textDecoration: 'none', color: 'inherit' }}>
                                <span style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960"
                                    width="24px" fill="#262626"><path
                                        d="m300-300 280-80 80-280-280 80-80 280Zm180-120q-25 0-42.5-17.5T420-480q0-25 17.5-42.5T480-540q25 0 42.5 17.5T540-480q0 25-17.5 42.5T480-420Zm0 340q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Zm0-320Z" /></svg></span>
                            </Link>
                            <div style={{ position: 'relative' }}>
                                <span onClick={toggleNotifications} style={{ cursor: 'pointer' }}>
                                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960"
                                        width="24px" fill="#262626"><path
                                            d="m480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Zm0-108q96-86 158-147.5t98-107q36-45.5 50-81t14-70.5q0-60-40-100t-100-40q-47 0-87 26.5T518-680h-76q-15-41-55-67.5T300-774q-60 0-100 40t-40 100q0 35 14 70.5t50 81q36 45.5 98 107T480-228Zm0-273Z" /></svg>
                                    {unreadCount > 0 && (
                                        <div style={{
                                            position: 'absolute',
                                            bottom: '0',
                                            right: '0',
                                            width: '5px',
                                            height: '5px',
                                            backgroundColor: '#ed4956',
                                            borderRadius: '50%',
                                            border: '1px solid white'
                                        }}></div>
                                    )}
                                </span>
                                {isNotificationOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: '40px',
                                        right: '-10px',
                                        width: '350px',
                                        backgroundColor: 'white',
                                        borderRadius: '6px',
                                        boxShadow: '0 0 5px 1px rgba(0, 0, 0, 0.0975)',
                                        zIndex: 1000,
                                        maxHeight: '362px',
                                        overflowY: 'auto'
                                    }}>
                                        <div style={{
                                            position: 'absolute',
                                            top: '-6px',
                                            right: '14px',
                                            width: '14px',
                                            height: '14px',
                                            backgroundColor: 'white',
                                            transform: 'rotate(45deg)',
                                            boxShadow: '-1px -1px 1px -1px rgba(0, 0, 0, 0.1)',
                                            zIndex: -1
                                        }}></div>
                                        {notifications.length === 0 ? (
                                            <div style={{ padding: '16px', textAlign: 'center', color: '#8e8e8e' }}>No notifications</div>
                                        ) : (
                                            notifications.map(notif => {
                                                const isFollowed = notif.actor.isFollowed;
                                                const isFollowNotification = notif.type === 'FOLLOW';

                                                return (
                                                    <div key={notif.id} style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        padding: '12px 16px',
                                                        borderBottom: '1px solid #dbdbdb'
                                                    }}>
                                                        <Link href={`/profile/${notif.actor.username}`}>
                                                            <img src={notif.actor.image} alt={notif.actor.username} style={{
                                                                width: '44px',
                                                                height: '44px',
                                                                borderRadius: '50%',
                                                                marginRight: '12px',
                                                                cursor: 'pointer'
                                                            }} />
                                                        </Link>
                                                        <div style={{ flex: 1, fontSize: '14px' }}>
                                                            <span style={{ fontWeight: 600, marginRight: '4px' }}>{notif.actor.username}</span>
                                                            <span>{notif.message.replace(notif.actor.username, '')}</span>
                                                            <div style={{ color: '#8e8e8e', fontSize: '12px' }}>
                                                                {new Date(notif.createdAt).toLocaleDateString()}
                                                            </div>
                                                        </div>
                                                        {isFollowNotification && (
                                                            <button
                                                                onClick={() => !isFollowed && handleFollow(notif.actor.id, true)}
                                                                style={{
                                                                    padding: '5px 16px',
                                                                    backgroundColor: isFollowed ? 'transparent' : '#0095f6',
                                                                    color: isFollowed ? '#262626' : 'white',
                                                                    border: isFollowed ? '1px solid #dbdbdb' : 'none',
                                                                    borderRadius: '4px',
                                                                    fontWeight: 600,
                                                                    fontSize: '14px',
                                                                    cursor: isFollowed ? 'default' : 'pointer',
                                                                    marginLeft: '12px'
                                                                }}
                                                            >
                                                                {isFollowed ? 'Following' : 'Follow'}
                                                            </button>
                                                        )}
                                                        {notif.postImage && (
                                                            <img src={notif.postImage} alt="post" style={{
                                                                width: '44px',
                                                                height: '44px',
                                                                objectFit: 'cover',
                                                                marginLeft: '12px'
                                                            }} />
                                                        )}
                                                    </div>
                                                );
                                            })
                                        )}
                                    </div>
                                )}
                            </div>
                            <Link href={`/profile/${currentUser?.username || 'marksousaweb'}`}>
                                <img src={currentUser?.image || "/profiles/default.png"} alt="profile" style={{ width: 26, height: 26, borderRadius: "50%", cursor: 'pointer' }} />
                            </Link>
                        </div>
                    </div>
                </header>
                <div className={styles.mainContent}>
                    {/* Main feed */}
                    <main className={styles.feed}>
                        {/* Stories - Only show if there are stories */}
                        {stories.length > 0 && (
                            <section className={styles.stories}>
                                {stories.map((story, index) => (
                                    <div
                                        key={story.id}
                                        className={styles.storyItem}
                                        onMouseEnter={(e) => handleStoryEnter(e, story)}
                                        onMouseLeave={handleStoryLeave}
                                    >
                                        <div
                                            onClick={() => setViewingStoryIndex(index)}
                                            style={{
                                                cursor: 'pointer'
                                            }}>
                                            <div className={`${styles.storyRing} ${isStoryViewed(story.id) ? styles.storyRingViewed : ''}`}>
                                                <div className={styles.storyInnerRing}>
                                                    <img
                                                        src={story.img}
                                                        alt={story.name}
                                                        className={styles.storyImage}
                                                    />
                                                </div>
                                            </div>
                                            <Link href={`/profile/${story.name}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                                <div className={styles.storyName}>{story.name}</div>
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </section>
                        )}
                        {/* Posts */}
                        {posts.map((post, idx) => (
                            <section
                                key={idx}
                                className={styles.post}
                            >
                                <div className={styles.postHeader}>
                                    <Link href={`/profile/${post.user}`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center' }}>
                                        <img src={post.userImage} alt={post.user}
                                            className={styles.postUserImage} />
                                        <span className={styles.postUsername}>{post.user}</span>
                                    </Link>
                                    <span className={styles.postOptions}><svg xmlns="http://www.w3.org/2000/svg"
                                        height="24px" viewBox="0 -960 960 960"
                                        width="24px" fill="#262626"><path
                                            d="M240-400q-33 0-56.5-23.5T160-480q0-33 23.5-56.5T240-560q33 0 56.5 23.5T320-480q0 33-23.5 56.5T240-400Zm240 0q-33 0-56.5-23.5T400-480q0-33 23.5-56.5T480-560q33 0 56.5 23.5T560-480q0 33-23.5 56.5T480-400Zm240 0q-33 0-56.5-23.5T640-480q0-33 23.5-56.5T720-560q33 0 56.5 23.5T800-480q0 33-23.5 56.5T720-400Z" /></svg></span>
                                </div>
                                <div style={{ position: 'relative' }} onDoubleClick={() => handleDoubleClick(post)}>
                                    {post.images && post.images.length > 1 ? (
                                        <Carousel images={post.images} onDoubleClick={() => handleDoubleClick(post)} />
                                    ) : (
                                        <div className={styles.postImageContainer}>
                                            {imageLoadingStates[post.id] !== false && (
                                                <div className={styles.postImageShimmer} />
                                            )}
                                            <img
                                                src={post.img}
                                                alt="post"
                                                className={styles.postImage}
                                                onLoad={() => setImageLoadingStates(prev => ({ ...prev, [post.id]: false }))}
                                                style={{ opacity: imageLoadingStates[post.id] === false ? 1 : 0 }}
                                            />
                                        </div>
                                    )}
                                    {showHeart[post.id] && (
                                        <div className={styles.heartOverlay}>
                                            <svg xmlns="http://www.w3.org/2000/svg" height="100px" viewBox="0 -960 960 960" width="100px" fill="white" style={{ filter: 'drop-shadow(0 0 10px rgba(0,0,0,0.3))' }}>
                                                <path d="m480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Zm0-108q96-86 158-147.5t98-107q36-45.5 50-81t14-70.5q0-60-40-100t-100-40q-47 0-87 26.5T518-680h-76q-15-41-55-67.5T300-774q-60 0-100 40t-40 100q0 35 14 70.5t50 81q36 45.5 98 107T480-228Zm0-273Z" />
                                            </svg>
                                        </div>
                                    )}
                                </div>
                                <div className={styles.postActions}>
                                    <div className={styles.actionIcons}>
                                        <span onClick={() => handleLike(post)} style={{ cursor: 'pointer' }}>
                                            {isPostLiked(post) ? (
                                                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#ed4956">
                                                    <path d="m480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Z" />
                                                </svg>
                                            ) : (
                                                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626">
                                                    <path d="m480-120-58-52q-101-91-167-157T150-447.5Q111-500 95.5-544T80-634q0-94 63-157t157-63q52 0 99 22t81 62q34-40 81-62t99-22q94 0 157 63t63 157q0 46-15.5 90T810-447.5Q771-395 705-329T538-172l-58 52Zm0-108q96-86 158-147.5t98-107q36-45.5 50-81t14-70.5q0-60-40-100t-100-40q-47 0-87 26.5T518-680h-76q-15-41-55-67.5T300-774q-60 0-100 40t-40 100q0 35 14 70.5t50 81q36 45.5 98 107T480-228Zm0-273Z" />
                                                </svg>
                                            )}
                                        </span>
                                        <span onClick={() => setSelectedPost(post)} style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px"
                                            viewBox="0 -960 960 960" width="24px" fill="#262626"><path
                                                d="M240-400h480v-80H240v80Zm0-120h480v-80H240v80Zm0-120h480v-80H240v80ZM880-80 720-240H160q-33 0-56.5-23.5T80-320v-480q0-33 23.5-56.5T160-880h640q33 0 56.5 23.5T880-800v720ZM160-320h594l46 45v-525H160v480Zm0 0v-480 480Z" /></svg></span>
                                        <span><svg xmlns="http://www.w3.org/2000/svg" height="24px"
                                            viewBox="0 -960 960 960" width="24px" fill="#262626"><path
                                                d="m397-115-99-184-184-99 71-70 145 25 102-102-317-135 84-86 385 68 124-124q23-23 57-23t57 23q23 23 23 56.5T822-709L697-584l68 384-85 85-136-317-102 102 26 144-71 71Z" /></svg></span>
                                    </div>
                                    <div className={styles.likes}>
                                        Liked by <b>{post.likedBy}</b> and others
                                    </div>
                                    <div className={styles.caption}>
                                        <b>matheus_knaak</b> {post.text}
                                    </div>
                                    {post.comments.length > 0 && (
                                        <div
                                            className={styles.commentsLink}
                                            onClick={() => setSelectedPost(post)}
                                            style={{ cursor: 'pointer' }}
                                        >
                                            View all {post.comments.length} comments
                                        </div>
                                    )}
                                    <div className={styles.timestamp}>14 h</div>
                                </div>
                                <div className={styles.commentInputContainer}>
                                    <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960"
                                        width="24px" fill="#262626"><path
                                            d="M440-440H200v-80h240v-240h80v240h240v80H520v240h-80v-240Z" /></svg>
                                    <input
                                        type="text"
                                        placeholder="Add a comment..."
                                        className={styles.commentInput}
                                        value={commentInputs[post.id] || ''}
                                        onChange={(e) => handleCommentChange(post.id, e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                handleCommentSubmit(post.id);
                                            }
                                        }}
                                    />
                                    <button
                                        className={styles.postButton}
                                        onClick={() => handleCommentSubmit(post.id)}
                                        disabled={!commentInputs[post.id] || !commentInputs[post.id].trim()}
                                        style={{ opacity: (!commentInputs[post.id] || !commentInputs[post.id].trim()) ? 0.3 : 1 }}
                                    >
                                        Post
                                    </button>
                                </div>
                                {commentErrors[post.id] && (
                                    <div style={{ color: 'red', fontSize: '12px', padding: '0 16px 16px' }}>
                                        {commentErrors[post.id]}
                                    </div>
                                )}
                            </section>
                        ))}

                        {/* Loading Indicator & Observer Target */}
                        <div ref={observerTarget} style={{ height: '20px', margin: '20px 0', textAlign: 'center' }}>
                            {isLoading && (
                                <div style={{ display: 'inline-block', width: '20px', height: '20px', border: '2px solid #dbdbdb', borderTop: '2px solid #262626', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                            )}
                            <style jsx>{`
                                @keyframes spin {
                                    0% { transform: rotate(0deg); }
                                    100% { transform: rotate(360deg); }
                                }
                            `}</style>
                        </div>
                        {/* Hover Card - Rendered outside the scrolling section for correct positioning */}
                        {activeStory && hoverPosition && (
                            <div
                                className={styles.hoverCard}
                                style={{
                                    top: `${hoverPosition.top}px`,
                                    left: `${hoverPosition.left}px`,
                                    // Animation styles
                                    opacity: isCardVisible ? 1 : 0,
                                    transform: `translateX(-50%) ${isCardVisible ? 'translateY(0)' : 'translateY(-10px)'}`,
                                }}
                                onMouseEnter={() => {
                                    if (timeoutRef.current) clearTimeout(timeoutRef.current);
                                }}
                                onMouseLeave={handleStoryLeave}
                            >
                                <div className={styles.hoverCardHeader}>
                                    <img src={activeStory.img} alt={activeStory.name}
                                        style={{ width: '56px', height: '56px', borderRadius: '50%' }} />
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: '14px' }}>{activeStory.name}</div>
                                        <div style={{ color: '#8e8e8e', fontSize: '14px' }}>{activeStory.name}</div>
                                    </div>
                                </div>
                                <Link href={`/profile/${activeStory.name}`} style={{ textDecoration: 'none', width: '100%' }}>
                                    <button
                                        className={styles.hoverCardButton}
                                        style={{
                                            // Hover effect
                                            backgroundColor: isHoverCardFollowHovered ? '#0073b1' : '#0095f6',
                                            width: '100%'
                                        }}
                                        onMouseEnter={() => setIsHoverCardFollowHovered(true)}
                                        onMouseLeave={() => setIsHoverCardFollowHovered(false)}
                                    >
                                        View Profile
                                    </button>
                                </Link>
                            </div>
                        )}
                    </main>
                    {/* Sidebar */}
                    <aside className={styles.sidebar}>
                        <div className={styles.sidebarProfile}>
                            <Link href={`/profile/${currentUser?.username || 'marksousaweb'}`}>
                                <img src={currentUser?.image || "/profiles/default.png"} alt="profile" className={styles.sidebarProfileImage} style={{ cursor: 'pointer' }} />
                            </Link>
                            <div className={styles.sidebarProfileInfo}>
                                <Link href={`/profile/${currentUser?.username || 'marksousaweb'}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                    <div className={styles.sidebarUsername}>{currentUser?.username || 'marksousaweb'}</div>
                                </Link>
                                <div className={styles.sidebarName}>{currentUser?.name || 'Mark Sousa | Design Web'}</div>
                            </div>
                            <button className={styles.switchButton} onClick={handleLogout}>Switch
                            </button>
                        </div>
                        <div className={styles.suggestionsHeader}>
                            <div className={styles.suggestionsTitle}>Suggestions For You
                            </div>
                            <button
                                className={styles.seeAllButton}
                                style={{
                                    opacity: isSeeAllHovered ? 0.6 : 1,
                                }}
                                onMouseEnter={() => setIsSeeAllHovered(true)}
                                onMouseLeave={() => setIsSeeAllHovered(false)}
                                onClick={() => setShowAllSuggestions(true)}
                            >
                                See All
                            </button>
                        </div>
                        {suggestions.map((sug) => (
                            <div key={sug.id} className={styles.suggestionItem}>
                                <Link href={`/profile/${sug.name}`} style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'inherit', flex: 1 }}>
                                    <img src={sug.img} alt={sug.name}
                                        className={styles.suggestionImage} />
                                    <div className={styles.suggestionInfo}>
                                        <div className={styles.suggestionUsername}>{sug.name}</div>
                                        <div className={styles.suggestionRelation}>Suggested for you
                                        </div>
                                    </div>
                                </Link>
                                <button
                                    className={sug.isFollowed ? styles.followingButton : styles.followButton}
                                    style={{
                                        opacity: hoveredSuggestionId === sug.id ? 0.6 : 1,
                                        cursor: 'pointer',
                                        color: sug.isFollowed ? '#262626' : '#0095f6', // Black text for following, Blue for follow
                                        backgroundColor: 'transparent',
                                        border: 'none',
                                        fontWeight: 600
                                    }}
                                    onMouseEnter={() => setHoveredSuggestionId(sug.id)}
                                    onMouseLeave={() => setHoveredSuggestionId(null)}
                                    onClick={() => !sug.isFollowed && handleFollow(sug.id)}
                                >
                                    {sug.isFollowed ? 'Following' : 'Follow'}
                                </button>
                            </div>
                        ))}
                    </aside>
                </div>
            </div>
            {viewingStoryIndex !== null && (
                <StoryViewer
                    stories={stories}
                    initialStoryIndex={viewingStoryIndex}
                    onClose={() => setViewingStoryIndex(null)}
                    onStoryView={(storyId) => markStoryAsViewed(storyId)}
                />
            )}
            {selectedPost && (
                <PostDetailModal
                    post={selectedPost}
                    onClose={() => setSelectedPost(null)}
                />
            )}
            {showAllSuggestions && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.6)',
                        zIndex: 1000,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center'
                    }}
                    onClick={() => setShowAllSuggestions(false)}
                >
                    <div
                        style={{
                            backgroundColor: 'white',
                            borderRadius: '12px',
                            width: '400px',
                            maxHeight: '80vh',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div style={{
                            padding: '16px',
                            borderBottom: '1px solid #dbdbdb',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Suggested</h2>
                            <button
                                onClick={() => setShowAllSuggestions(false)}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    fontSize: '24px',
                                    cursor: 'pointer',
                                    color: '#262626',
                                    padding: 0
                                }}
                            >
                                ✕
                            </button>
                        </div>
                        {/* List */}
                        <div style={{ overflowY: 'auto', padding: '8px 16px' }}>
                            {suggestions.map((sug) => (
                                <div key={sug.id} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '8px 0'
                                }}>
                                    <Link href={`/profile/${sug.name}`} style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'inherit', flex: 1 }}>
                                        <img src={sug.img} alt={sug.name} style={{
                                            width: '44px',
                                            height: '44px',
                                            borderRadius: '50%',
                                            marginRight: '12px'
                                        }} />
                                        <div>
                                            <div style={{ fontWeight: 600, fontSize: '14px' }}>{sug.name}</div>
                                            <div style={{ color: '#8e8e8e', fontSize: '13px' }}>Suggested for you</div>
                                        </div>
                                    </Link>
                                    <button
                                        className={styles.followButton}
                                        onClick={() => !sug.isFollowed && handleFollow(sug.id)}
                                        style={{
                                            opacity: sug.isFollowed ? 0.5 : 1,
                                            cursor: sug.isFollowed ? 'default' : 'pointer'
                                        }}
                                    >
                                        {sug.isFollowed ? 'Following' : 'Follow'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Create Post Modal */}
            {showCreatePostModal && (
                <CreatePostModal
                    onClose={() => setShowCreatePostModal(false)}
                    onPostCreated={() => {
                        // Refresh posts
                        setPage(1);
                        setPosts([]);
                        fetchPosts(1);
                    }}
                />
            )}
        </>
    );
}