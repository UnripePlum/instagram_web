import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import Head from 'next/head';
import styles from '@/styles/Profile.module.css';
import homeStyles from '@/styles/Home.module.css'; // Reuse header styles
import UserListModal from '@/components/UserListModal';
import PostDetailModal from '@/components/PostDetailModal';
import { Post } from '@/models/post';

interface UserProfile {
    id: string;
    username: string;
    name: string;
    image: string;
    isFollowed?: boolean;
    stats: {
        posts: number;
        followers: number;
        following: number;
    };
    posts: {
        id: string;
        img: string;
        likesCount: number;
        commentsCount: number;
    }[];
}

export default function Profile() {
    const router = useRouter();
    const { username } = router.query;
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [showFollowersModal, setShowFollowersModal] = useState(false);
    const [showFollowingModal, setShowFollowingModal] = useState(false);
    const [modalUsers, setModalUsers] = useState<any[]>([]);
    const [modalTitle, setModalTitle] = useState('');
    const [selectedPost, setSelectedPost] = useState<Post | null>(null);
    const [imageLoadingStates, setImageLoadingStates] = useState<{ [key: string]: boolean }>({});

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setCurrentUser(JSON.parse(storedUser));
        }
    }, []);

    useEffect(() => {
        if (username) {
            let url = `/api/users/${username}`;
            if (currentUser && currentUser.id) {
                url += `?viewerId=${currentUser.id}`;
            }

            fetch(url)
                .then(res => {
                    if (!res.ok) throw new Error('User not found');
                    return res.json();
                })
                .then(data => {
                    setUser(data);
                    setLoading(false);
                })
                .catch(err => {
                    console.error(err);
                    setLoading(false);
                });
        }
    }, [username, currentUser?.id]);

    const handleFollow = async () => {
        if (!currentUser || !user) return;

        const isFollowing = user.isFollowed;
        const url = isFollowing ? '/api/users/unfollow' : '/api/users/follow';

        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    followerId: currentUser.id,
                    followingId: user.id
                })
            });

            if (res.ok) {
                setUser(prev => prev ? ({
                    ...prev,
                    isFollowed: !isFollowing,
                    stats: {
                        ...prev.stats,
                        followers: prev.stats.followers + (isFollowing ? -1 : 1)
                    }
                }) : null);
            }
        } catch (error) {
            console.error("Error toggling follow:", error);
        }
    };

    const openFollowersModal = async () => {
        if (!user) return;
        setModalTitle('Followers');
        setModalUsers([]);
        setShowFollowersModal(true);
        try {
            let url = `/api/users/${user.username}/followers`;
            if (currentUser?.id) url += `?viewerId=${currentUser.id}`;
            const res = await fetch(url);
            const data = await res.json();
            setModalUsers(data);
        } catch (error) {
            console.error("Failed to fetch followers", error);
        }
    };

    const openFollowingModal = async () => {
        if (!user) return;
        setModalTitle('Following');
        setModalUsers([]);
        setShowFollowingModal(true);
        try {
            let url = `/api/users/${user.username}/following`;
            if (currentUser?.id) url += `?viewerId=${currentUser.id}`;
            const res = await fetch(url);
            const data = await res.json();
            setModalUsers(data);
        } catch (error) {
            console.error("Failed to fetch following", error);
        }
    };

    const handleModalFollowToggle = async (targetUserId: string) => {
        if (!currentUser) return;

        // Optimistic update
        setModalUsers(prev => prev.map(u =>
            u.id === targetUserId ? { ...u, isFollowed: !u.isFollowed } : u
        ));

        try {
            const targetUser = modalUsers.find(u => u.id === targetUserId);
            const isFollowing = targetUser?.isFollowed; // This is the state BEFORE the toggle because of optimistic update logic above... wait.
            // Actually, let's check the current state in the list.
            // If I just toggled it, I need to know what action to take.
            // Let's do it properly.

            const userToToggle = modalUsers.find(u => u.id === targetUserId);
            if (!userToToggle) return;

            const action = userToToggle.isFollowed ? 'unfollow' : 'follow'; // Since we already toggled in UI? No, let's do logic first.

            // Revert optimistic update for logic check
            // Better way:
            const isCurrentlyFollowing = userToToggle.isFollowed;
            const url = isCurrentlyFollowing ? '/api/users/unfollow' : '/api/users/follow';

            // Now update UI
            /* setModalUsers(prev => prev.map(u => 
               u.id === targetUserId ? { ...u, isFollowed: !u.isFollowed } : u
           )); */

            // Wait, the previous logic was:
            // 1. Update UI
            // 2. Send Request

            // Let's stick to that but be careful.
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    followerId: currentUser.id,
                    followingId: targetUserId
                })
            });

            if (!res.ok) {
                // Revert if failed
                setModalUsers(prev => prev.map(u =>
                    u.id === targetUserId ? { ...u, isFollowed: !u.isFollowed } : u
                ));
            } else {
                // If we followed/unfollowed the main profile user from the list, update the main profile button too
                if (user && targetUserId === user.id) {
                    setUser(prev => prev ? ({
                        ...prev,
                        isFollowed: !prev.isFollowed,
                        stats: {
                            ...prev.stats,
                            followers: prev.stats.followers + (isCurrentlyFollowing ? -1 : 1)
                        }
                    }) : null);
                }
            }

        } catch (error) {
            console.error(error);
        }
    };

    if (loading) return <div>Loading...</div>;
    if (!user) return <div>User not found</div>;

    return (
        <>
            <Head>
                <title>{user.name} (@{user.username}) • Instagram photos and videos</title>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Lobster+Two:wght@400;700&family=Pacifico&display=swap" rel="stylesheet" />
            </Head>

            {/* Reusing Header from Home (Ideally should be a component) */}
            <header className={homeStyles.header}>
                <div className={homeStyles.headerContent}>
                    <div className={homeStyles.logoContainer} onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
                        <img src="/instagram-logo.png" alt="Instagram Icon" style={{ height: 30 }} />
                        <div className={homeStyles.logoText}>Instagram</div>
                    </div>
                    {/* Search bar could be added here too, reusing logic */}
                    <div style={{ width: 268 }}></div>
                    <div className={homeStyles.navIcons}>
                        <span onClick={() => router.push('/')} style={{ cursor: 'pointer' }}><svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#262626"><path d="M240-200h120v-240h240v240h120v-360L480-740 240-560v360Zm-80 80v-480l320-240 320 240v480H520v-240h-80v240H160Zm320-350Z" /></svg></span>
                        {/* Other icons... */}
                    </div>
                </div>
            </header>

            <div className={styles.container}>
                <div className={styles.header}>
                    <div className={styles.profileImageContainer}>
                        <img src={user.image} alt={user.username} className={styles.profileImage} />
                    </div>
                    <div className={styles.profileInfo}>
                        <div className={styles.usernameRow}>
                            <h2 className={styles.username}>{user.username}</h2>
                            {currentUser && currentUser.username === user.username ? (
                                <button className={styles.editButton}>Edit Profile</button>
                            ) : (
                                <button
                                    className={user.isFollowed ? styles.followingButton : styles.followButton}
                                    onClick={handleFollow}
                                    style={{
                                        backgroundColor: user.isFollowed ? 'transparent' : '#0095f6',
                                        color: user.isFollowed ? '#262626' : 'white',
                                        border: user.isFollowed ? '1px solid #dbdbdb' : 'none',
                                        padding: '5px 20px',
                                        borderRadius: '4px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        marginLeft: '20px'
                                    }}
                                >
                                    {user.isFollowed ? 'Following' : 'Follow'}
                                </button>
                            )}
                        </div>
                        <div className={styles.statsRow}>
                            <div className={styles.stat}><span className={styles.statNumber}>{user.stats.posts}</span> posts</div>
                            <div className={styles.stat} onClick={openFollowersModal} style={{ cursor: 'pointer' }}><span className={styles.statNumber}>{user.stats.followers}</span> followers</div>
                            <div className={styles.stat} onClick={openFollowingModal} style={{ cursor: 'pointer' }}><span className={styles.statNumber}>{user.stats.following}</span> following</div>
                        </div>
                        <div className={styles.nameRow}>
                            <div className={styles.name}>{user.name}</div>
                        </div>
                    </div>
                </div>

                <div className={styles.postsGrid}>
                    {user.posts.map(post => (
                        <div
                            key={post.id}
                            className={styles.postItem}
                            onClick={() => {
                                // Convert profile post to Post format for modal
                                const modalPost: Post = {
                                    id: post.id,
                                    user: user.username,
                                    userImage: user.image,
                                    img: post.img,
                                    images: [],
                                    likes: [],
                                    text: '',
                                    likedBy: 'others',
                                    comments: []
                                };
                                setSelectedPost(modalPost);
                            }}
                            style={{ cursor: 'pointer' }}
                        >
                            {imageLoadingStates[post.id] !== false && (
                                <div className={styles.postImageShimmer} />
                            )}
                            <img
                                src={post.img}
                                alt="Post"
                                className={styles.postImage}
                                onLoad={() => setImageLoadingStates(prev => ({ ...prev, [post.id]: false }))}
                                style={{ opacity: imageLoadingStates[post.id] === false ? 1 : 0, transition: 'opacity 0.2s' }}
                            />
                            <div className={styles.postOverlay}>
                                <div className={styles.overlayStat}>
                                    ❤️ {post.likesCount}
                                </div>
                                <div className={styles.overlayStat}>
                                    💬 {post.commentsCount}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {selectedPost && (
                <PostDetailModal
                    post={selectedPost}
                    onClose={() => setSelectedPost(null)}
                />
            )}

            {(showFollowersModal || showFollowingModal) && (
                <UserListModal
                    title={modalTitle}
                    users={modalUsers}
                    onClose={() => {
                        setShowFollowersModal(false);
                        setShowFollowingModal(false);
                    }}
                    onFollowToggle={(targetId) => {
                        // We need to pass a function that handles the toggle.
                        // But wait, the handleModalFollowToggle needs to know the current state.
                        // Let's simplify and just pass the ID, and handle state in the parent.
                        // But I need to know if I should follow or unfollow.
                        // The modal user object has isFollowed.

                        // Let's just update the local state in handleModalFollowToggle
                        // The logic there was a bit messy. Let's rewrite it cleanly.

                        const targetUser = modalUsers.find(u => u.id === targetId);
                        if (targetUser) {
                            const isFollowing = targetUser.isFollowed;
                            const url = isFollowing ? '/api/users/unfollow' : '/api/users/follow';

                            // Optimistic update
                            setModalUsers(prev => prev.map(u =>
                                u.id === targetId ? { ...u, isFollowed: !isFollowing } : u
                            ));

                            fetch(url, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                    followerId: currentUser.id,
                                    followingId: targetId
                                })
                            }).then(res => {
                                if (!res.ok) {
                                    setModalUsers(prev => prev.map(u =>
                                        u.id === targetId ? { ...u, isFollowed: isFollowing } : u
                                    ));
                                } else {
                                    if (user && targetId === user.id) {
                                        setUser(prev => prev ? ({
                                            ...prev,
                                            isFollowed: !isFollowing,
                                            stats: {
                                                ...prev.stats,
                                                followers: prev.stats.followers + (isFollowing ? -1 : 1)
                                            }
                                        }) : null);
                                    }
                                }
                            });
                        }
                    }}
                    currentUser={currentUser}
                />
            )}
        </>
    );
}
