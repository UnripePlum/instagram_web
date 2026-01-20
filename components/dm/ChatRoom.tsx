import React, { useState, useEffect, useRef } from 'react';
import { useChatStore } from '@/store/useChatStore';

interface ChatRoomProps {
    currentUser: any;
    onOpenNewChat: () => void;
}

const ChatRoom: React.FC<ChatRoomProps> = ({ currentUser, onOpenNewChat }) => {
    const { activeRoomId, rooms, setMessages, addMessage, socket } = useChatStore();
    // Use a selector to properly subscribe to the specific room's messages
    const roomMessages = useChatStore((state) =>
        state.activeRoomId ? state.messages[state.activeRoomId] || [] : []
    );
    const [newMessage, setNewMessage] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const activeRoom = rooms.find(r => r.id === activeRoomId);
    const otherUser = activeRoom?.users?.find(u => u.id !== currentUser?.id);

    useEffect(() => {
        const fetchMessages = async () => {
            if (!activeRoomId) return;
            try {
                const res = await fetch(`/api/chat/${activeRoomId}/messages`);
                const data = await res.json();
                setMessages(activeRoomId, data);
            } catch (error) {
                console.error("Failed to fetch messages:", error);
            }
        };

        fetchMessages();
    }, [activeRoomId, setMessages]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [roomMessages]);

    // Ensure we join the active room
    useEffect(() => {
        if (socket && activeRoomId) {
            console.log('📍 ChatRoom joining room:', activeRoomId, 'with socket:', socket.id);
            // Add small delay to ensure socket is fully connected
            setTimeout(() => {
                socket.emit('join_room', activeRoomId);
                console.log('✅ ChatRoom joined room:', activeRoomId);
            }, 100);
        } else {
            console.log('⚠️ ChatRoom cannot join - socket:', !!socket, 'activeRoomId:', activeRoomId);
        }
    }, [socket, activeRoomId]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !activeRoomId || !currentUser) return;

        const tempId = `temp-${Date.now()}`;
        const messageContent = newMessage;
        setNewMessage('');

        // Optimistic update
        const tempMessage = {
            id: tempId,
            content: messageContent,
            senderId: currentUser.id,
            roomId: activeRoomId,
            createdAt: new Date().toISOString(),
            sender: {
                username: currentUser.username,
                image: currentUser.image
            },
            type: 'TEXT',
            isRead: false
        };

        addMessage(tempMessage);

        try {
            // Save to DB
            const res = await fetch(`/api/chat/${activeRoomId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: messageContent,
                    senderId: currentUser.id
                })
            });
            const savedMessage = await res.json();

            // Replace temp message with real one
            // @ts-ignore - replaceMessage exists in store but might need type update in component usage if not inferred
            useChatStore.getState().replaceMessage(tempId, savedMessage);

            // Emit to socket
            if (socket) {
                socket.emit('send_message', savedMessage);
            }

        } catch (error) {
            console.error("Failed to send message:", error);
            // TODO: Handle error state (e.g. show retry button)
        }
    };

    if (!activeRoomId) {
        return (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                <div style={{ border: '2px solid #262626', borderRadius: '50%', padding: '20px', marginBottom: '10px' }}>
                    <svg aria-label="Direct" color="#262626" fill="#262626" height="50" role="img" viewBox="0 0 96 96" width="50">
                        <circle cx="48" cy="48" fill="none" r="47" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></circle>
                        <line fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" x1="69.286" x2="26.714" y1="33.214" y2="62.786"></line>
                        <path d="M47.929 72.857c0-13.803 11.197-25 25-25M48.071 22.857c0 13.803-11.197 25-25 25" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                    </svg>
                </div>
                <div style={{ fontSize: '22px', fontWeight: 300 }}>Your Messages</div>
                <div style={{ color: '#8e8e8e', marginTop: '10px' }}>Send private photos and messages to a friend or group.</div>
                <button onClick={onOpenNewChat} style={{ marginTop: '20px', backgroundColor: '#0095f6', color: 'white', border: 'none', padding: '5px 9px', borderRadius: '4px', fontWeight: 600, cursor: 'pointer' }}>Send Message</button>
            </div>
        );
    }

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
            {/* Header */}
            <div style={{ padding: '20px', borderBottom: '1px solid #dbdbdb', display: 'flex', alignItems: 'center' }}>
                <img
                    src={otherUser?.image || '/profiles/default.png'}
                    alt={otherUser?.username}
                    style={{ width: '24px', height: '24px', borderRadius: '50%', marginRight: '12px' }}
                />
                <div style={{ fontWeight: 600 }}>{otherUser?.username}</div>
                <div style={{ marginLeft: 'auto' }}>
                    <svg aria-label="Conversation information" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24">
                        <circle cx="12" cy="12" fill="none" r="11" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></circle>
                        <line fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="11.959" x2="11.959" y1="11" y2="17"></line>
                        <line fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" x1="11.959" x2="11.959" y1="7" y2="7"></line>
                    </svg>
                </div>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {roomMessages.map((msg, idx) => {
                    const isMe = msg.senderId === currentUser?.id;
                    // Check if previous message was from same user to group them
                    const isSequence = idx > 0 && roomMessages[idx - 1].senderId === msg.senderId;

                    return (
                        <div key={msg.id} style={{
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '60%',
                            display: 'flex',
                            alignItems: 'flex-end'
                        }}>
                            {!isMe && !isSequence && (
                                <img
                                    src={msg.sender.image || '/profiles/default.png'}
                                    alt={msg.sender.username}
                                    style={{ width: '24px', height: '24px', borderRadius: '50%', marginRight: '8px', marginBottom: '4px' }}
                                />
                            )}
                            {!isMe && isSequence && <div style={{ width: '32px' }}></div>}

                            <div style={{
                                backgroundColor: isMe ? '#efefef' : 'white',
                                border: isMe ? 'none' : '1px solid #dbdbdb',
                                borderRadius: '22px',
                                padding: '16px',
                                fontSize: '14px',
                                lineHeight: '18px'
                            }}>
                                {msg.content}
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={{ padding: '20px' }}>
                <form
                    onSubmit={handleSendMessage}
                    style={{
                        border: '1px solid #dbdbdb',
                        borderRadius: '22px',
                        padding: '0 16px',
                        display: 'flex',
                        alignItems: 'center',
                        height: '44px'
                    }}
                >
                    <svg aria-label="Emoji" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24" style={{ marginRight: '16px', cursor: 'pointer' }}>
                        <path d="M15.83 10.997a1.167 1.167 0 1 0 1.167 1.167 1.167 1.167 0 0 0-1.167-1.167Zm-6.5 1.167a1.167 1.167 0 1 0-1.166 1.167 1.167 1.167 0 0 0 1.166-1.167Zm5.163 3.24a3.406 3.406 0 0 1-4.982.007 1 1 0 1 0-1.557 1.256 5.397 5.397 0 0 0 8.09 0 1 1 0 0 0-1.55-1.263ZM12 .503a11.5 11.5 0 1 0 11.5 11.5A11.513 11.513 0 0 0 12 .503Zm0 21a9.5 9.5 0 1 1 9.5-9.5 9.51 9.51 0 0 1-9.5 9.5Z"></path>
                    </svg>
                    <input
                        type="text"
                        placeholder="Message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        style={{ flex: 1, border: 'none', outline: 'none' }}
                    />
                    {newMessage.trim() ? (
                        <button type="submit" style={{ border: 'none', background: 'none', color: '#0095f6', fontWeight: 600, cursor: 'pointer' }}>Send Message</button>
                    ) : (
                        <>
                            <svg aria-label="Add Photo or Video" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24" style={{ marginLeft: '16px', cursor: 'pointer' }}>
                                <path d="M6.549 5.013A1.557 1.557 0 1 0 8.106 6.57a1.557 1.557 0 0 0-1.557-1.557Z" fillRule="evenodd"></path>
                                <path d="m2 18.605 3.901-3.9a.908.908 0 0 1 1.284 0l2.807 2.806a.908.908 0 0 0 1.283 0l5.534-5.534a.908.908 0 0 1 1.283 0l3.905 3.905" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                                <rect height="18" rx="3" ry="3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" width="18" x="3" y="3"></rect>
                            </svg>
                            <svg aria-label="Like" color="#262626" fill="#262626" height="24" role="img" viewBox="0 0 24 24" width="24" style={{ marginLeft: '16px', cursor: 'pointer' }}>
                                <path d="M16.792 3.904A4.989 4.989 0 0 1 21.5 9.122c0 3.072-2.652 4.959-5.197 7.222-2.512 2.243-3.865 3.469-4.303 3.752-.477-.309-2.143-1.823-4.303-3.752C5.141 14.072 2.5 12.167 2.5 9.122a4.989 4.989 0 0 1 4.708-5.218 4.21 4.21 0 0 1 3.675 1.941c.84 1.175.98 1.763 1.12 1.763s.278-.588 1.11-1.766a4.17 4.17 0 0 1 3.679-1.938m0-2a6.04 6.04 0 0 0-4.797 2.127 6.052 6.052 0 0 0-4.787-2.127A6.985 6.985 0 0 0 .5 9.122c0 3.61 2.55 5.827 5.015 7.97.283.246.569.494.853.747l1.027.918a44.998 44.998 0 0 0 3.518 3.018 2 2 0 0 0 2.174 0 45.263 45.263 0 0 0 3.626-3.115l.922-.824c.293-.26.59-.519.885-.774 2.334-2.025 4.98-4.32 4.98-7.94a6.985 6.985 0 0 0-6.708-7.218Z"></path>
                            </svg>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
};

export default ChatRoom;
