import React, { useEffect, useState } from 'react';
import { useChatStore } from '@/store/useChatStore';
import UserListModal from '@/components/UserListModal';

interface ChatListProps {
    currentUser: any;
    onOpenNewChat: () => void;
}

const ChatList: React.FC<ChatListProps> = ({ currentUser, onOpenNewChat }) => {
    const { rooms, setRooms, activeRoomId, setActiveRoom, initializeSocket, socket } = useChatStore();

    useEffect(() => {
        initializeSocket();

        const fetchRooms = async () => {
            if (!currentUser?.id) return;
            try {
                const res = await fetch(`/api/chat/rooms?userId=${currentUser.id}`);
                const data = await res.json();
                if (Array.isArray(data)) {
                    setRooms(data);
                } else {
                    console.error("Fetched rooms data is not an array:", data);
                    setRooms([]);
                }
            } catch (error) {
                console.error("Failed to fetch rooms:", error);
            }
        };

        fetchRooms();

        // Poll for new rooms every 5 seconds to detect new chats
        const pollInterval = setInterval(() => {
            fetchRooms();
        }, 5000);

        return () => clearInterval(pollInterval);
    }, [currentUser, initializeSocket, setRooms]);

    // Listen for socket connection to join rooms
    useEffect(() => {
        if (socket && rooms.length > 0) {
            console.log('🔗 Joining rooms:', rooms.map(r => r.id));
            // Add small delay to ensure socket is fully connected
            setTimeout(() => {
                rooms.forEach(room => {
                    socket.emit('join_room', room.id);
                    console.log(`✅ Joined room: ${room.id}`);
                });
            }, 100);
        } else {
            if (!socket) console.log('⚠️ Socket not available');
            if (rooms.length === 0) console.log('⚠️ No rooms to join');
        }
    }, [socket, rooms]);

    const getOtherUser = (users: any[]) => {
        if (!users || !Array.isArray(users)) return null;
        return users.find(u => u.id !== currentUser?.id) || users[0];
    };

    return (
        <div style={{ width: '350px', borderRight: '1px solid #dbdbdb', height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #dbdbdb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>
                    {currentUser?.username}
                </div>
                <div onClick={onOpenNewChat} style={{ cursor: 'pointer' }}>
                    <svg aria-label="New message" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24">
                        <path d="M12.202 3.203H5.25a3 3 0 0 0-3 3V18.75a3 3 0 0 0 3 3h12.547a3 3 0 0 0 3-3v-6.952" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                        <path d="M10.002 17.226H6.774v-3.228L18.607 2.165a1.417 1.417 0 0 1 2.004 0l1.224 1.225a1.417 1.417 0 0 1 0 2.004Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                        <line fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="16.848" x2="20.076" y1="3.924" y2="7.153"></line>
                    </svg>
                </div>
            </div>
            <div style={{ overflowY: 'auto', flex: 1 }}>
                {rooms.filter(room => room && Array.isArray(room.users)).map(room => {
                    const otherUser = getOtherUser(room.users);
                    const lastMessage = room.messages[0];
                    const isActive = room.id === activeRoomId;

                    return (
                        <div
                            key={room.id}
                            onClick={() => setActiveRoom(room.id)}
                            style={{
                                padding: '8px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                cursor: 'pointer',
                                backgroundColor: isActive ? '#efefef' : 'transparent'
                            }}
                        >
                            <img
                                src={otherUser?.image || '/profiles/default.png'}
                                alt={otherUser?.username}
                                style={{ width: '56px', height: '56px', borderRadius: '50%', marginRight: '12px' }}
                            />
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 400 }}>{otherUser?.username}</div>
                                <div style={{ color: '#8e8e8e', fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                                    {lastMessage ? (
                                        <>
                                            {lastMessage.senderId === currentUser?.id ? 'You: ' : ''}
                                            {lastMessage.content}
                                            <span style={{ margin: '0 4px' }}>·</span>
                                            {new Date(lastMessage.createdAt).toLocaleDateString()}
                                        </>
                                    ) : 'Active now'}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default ChatList;
