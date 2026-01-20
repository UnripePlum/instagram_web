import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import ChatList from '@/components/dm/ChatList';
import ChatRoom from '@/components/dm/ChatRoom';
import UserListModal from '@/components/UserListModal';
import { useChatStore } from '@/store/useChatStore';
import styles from '@/styles/Home.module.css'; // Reuse header styles or create new ones
import Link from 'next/link';

export default function Inbox() {
    const router = useRouter();
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [isNewChatModalOpen, setIsNewChatModalOpen] = useState(false);
    const [followingUsers, setFollowingUsers] = useState<any[]>([]);
    const { rooms, setRooms, setActiveRoom, socket } = useChatStore();

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            router.push('/login');
            return;
        }
        setCurrentUser(JSON.parse(storedUser));
    }, [router]);

    const handleOpenNewChat = async () => {
        if (!currentUser?.username) return;
        try {
            const res = await fetch(`/api/users/${currentUser.username}/following`);
            const data = await res.json();
            setFollowingUsers(data);
            setIsNewChatModalOpen(true);
        } catch (error) {
            console.error("Failed to fetch following users:", error);
        }
    };

    const handleUserSelect = async (user: any) => {
        if (!currentUser?.id) return;
        try {
            const res = await fetch('/api/chat/rooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: currentUser.id,
                    targetUserId: user.id
                })
            });
            const room = await res.json();

            // Add to store if not exists
            if (!rooms.some(r => r.id === room.id)) {
                setRooms([room, ...rooms]);
                if (socket) socket.emit('join_room', room.id);
            }

            setActiveRoom(room.id);
            setIsNewChatModalOpen(false);
        } catch (error) {
            console.error("Failed to create room:", error);
        }
    };

    if (!currentUser) return null;

    return (
        <div style={{ backgroundColor: '#fafafa', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <Head>
                <title>Inbox • Chats</title>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Lobster+Two:wght@400;700&family=Pacifico&display=swap" rel="stylesheet" />
            </Head>

            {/* Header (Simplified version of Home header) */}
            <header className={styles.header}>
                <div className={styles.headerContent}>
                    <div className={styles.logoContainer}>
                        <img src="/instagram-logo.png" alt="Instagram Icon" style={{ height: 30 }} />
                        <div className={styles.logoText}>
                            Instagram
                        </div>
                    </div>
                    <div className={styles.navIcons}>
                        <Link href="/">
                            <svg aria-label="Home" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24">
                                <path d="M9.005 16.545a2.997 2.997 0 0 1 2.997-2.997A2.997 2.997 0 0 1 15 16.545V22h7V11.543L12 2 2 11.543V22h7.005Z" fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"></path>
                            </svg>
                        </Link>
                        <Link href="/direct/inbox">
                            <svg aria-label="Direct" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24">
                                <line fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" x1="22" x2="9.218" y1="3" y2="10.083"></line>
                                <polygon fill="none" points="11.698 20.334 22 3.001 2 3.001 9.218 10.084 11.698 20.334" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"></polygon>
                            </svg>
                        </Link>
                        <Link href={`/profile/${currentUser.username}`}>
                            <img src={currentUser.image || "/profiles/default.png"} alt="profile" style={{ width: 26, height: 26, borderRadius: "50%" }} />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <div style={{ flex: 1, padding: '20px', display: 'flex', justifyContent: 'center' }}>
                <div style={{
                    width: '100%',
                    maxWidth: '935px',
                    backgroundColor: 'white',
                    border: '1px solid #dbdbdb',
                    borderRadius: '4px',
                    display: 'flex',
                    height: 'calc(100vh - 100px)', // Adjust based on header + padding
                    overflow: 'hidden'
                }}>
                    <ChatList currentUser={currentUser} onOpenNewChat={handleOpenNewChat} />
                    <ChatRoom currentUser={currentUser} onOpenNewChat={handleOpenNewChat} />
                </div>
            </div>

            {isNewChatModalOpen && (
                <UserListModal
                    title="New Message"
                    users={followingUsers}
                    onClose={() => setIsNewChatModalOpen(false)}
                    currentUser={currentUser}
                    onUserSelect={handleUserSelect}
                />
            )}
        </div>
    );
}
