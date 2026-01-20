import React, { useState } from 'react';
import Link from 'next/link';

interface User {
    id: string;
    username: string;
    name: string;
    image: string;
    isFollowed?: boolean;
}

interface UserListModalProps {
    title: string;
    users: User[];
    onClose: () => void;
    onFollowToggle?: (userId: string) => void;
    onUserSelect?: (user: User) => void;
    currentUser: any;
}

const UserListModal: React.FC<UserListModalProps> = ({ title, users, onClose, onFollowToggle, onUserSelect, currentUser }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

    const filteredUsers = users.filter(user =>
        user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleChatClick = () => {
        if (selectedUserId && onUserSelect) {
            const user = users.find(u => u.id === selectedUserId);
            if (user) {
                onUserSelect(user);
                onClose();
            }
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1000
        }} onClick={onClose}>
            <div style={{
                backgroundColor: 'white',
                borderRadius: '12px',
                width: '400px',
                maxHeight: '600px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                height: '80%'
            }} onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div style={{
                    padding: '10px',
                    borderBottom: '1px solid #dbdbdb',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'relative',
                    fontWeight: 600,
                    fontSize: '16px'
                }}>
                    {title}
                    <button onClick={onClose} style={{
                        position: 'absolute',
                        right: '10px',
                        background: 'none',
                        border: 'none',
                        fontSize: '24px',
                        cursor: 'pointer',
                        padding: 0,
                        lineHeight: 1
                    }}>&times;</button>
                </div>

                {/* Search Bar */}
                {onUserSelect && (
                    <div style={{ padding: '10px 16px', borderBottom: '1px solid #dbdbdb', display: 'flex', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, marginRight: '10px', minWidth: '30px' }}>To:</span>
                        <input
                            type="text"
                            placeholder="Search..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                                border: 'none',
                                outline: 'none',
                                width: '100%',
                                fontSize: '14px'
                            }}
                        />
                    </div>
                )}

                {/* User List */}
                <div style={{ overflowY: 'auto', flex: 1 }}>
                    <div style={{ padding: '10px 16px', fontWeight: 600, fontSize: '14px', color: '#262626' }}>Suggested</div>
                    {filteredUsers.length === 0 ? (
                        <div style={{ padding: '20px', textAlign: 'center', color: '#8e8e8e' }}>No users found.</div>
                    ) : (
                        filteredUsers.map(user => (
                            <div key={user.id}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    padding: '8px 16px',
                                    justifyContent: 'space-between',
                                    cursor: onUserSelect ? 'pointer' : 'default',
                                    backgroundColor: selectedUserId === user.id ? '#efefef' : 'transparent'
                                }}
                                onClick={() => {
                                    if (onUserSelect) {
                                        setSelectedUserId(selectedUserId === user.id ? null : user.id);
                                    }
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'inherit', flex: 1 }}>
                                    <img src={user.image || '/profiles/default.png'} alt={user.username} style={{
                                        width: '44px',
                                        height: '44px',
                                        borderRadius: '50%',
                                        marginRight: '12px'
                                    }} />
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: '14px' }}>{user.username}</div>
                                        <div style={{ color: '#8e8e8e', fontSize: '14px' }}>{user.name}</div>
                                    </div>
                                </div>

                                {onUserSelect ? (
                                    <div style={{
                                        width: '24px',
                                        height: '24px',
                                        borderRadius: '50%',
                                        border: selectedUserId === user.id ? 'none' : '1px solid #dbdbdb',
                                        backgroundColor: selectedUserId === user.id ? '#0095f6' : 'transparent',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                    }}>
                                        {selectedUserId === user.id && (
                                            <svg aria-label="Selected" color="#ffffff" fill="#ffffff" height="16" role="img" viewBox="0 0 24 24" width="16">
                                                <polyline fill="none" points="21.648 5.352 9.002 17.998 2.352 11.348" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"></polyline>
                                            </svg>
                                        )}
                                    </div>
                                ) : (
                                    currentUser && currentUser.id !== user.id && onFollowToggle && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onFollowToggle(user.id);
                                            }}
                                            style={{
                                                padding: '5px 16px',
                                                backgroundColor: user.isFollowed ? 'transparent' : '#0095f6',
                                                color: user.isFollowed ? '#262626' : 'white',
                                                border: user.isFollowed ? '1px solid #dbdbdb' : 'none',
                                                borderRadius: '4px',
                                                fontWeight: 600,
                                                fontSize: '14px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {user.isFollowed ? 'Following' : 'Follow'}
                                        </button>
                                    )
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer Button */}
                {onUserSelect && (
                    <div style={{ padding: '16px', borderTop: '1px solid #dbdbdb' }}>
                        <button
                            onClick={handleChatClick}
                            disabled={!selectedUserId}
                            style={{
                                width: '100%',
                                padding: '10px',
                                backgroundColor: selectedUserId ? '#0095f6' : '#b2dffc',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                fontWeight: 600,
                                fontSize: '14px',
                                cursor: selectedUserId ? 'pointer' : 'default'
                            }}
                        >
                            Chat
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default UserListModal;
