import React from 'react';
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
    onFollowToggle: (userId: string) => void;
    currentUser: any;
}

const UserListModal: React.FC<UserListModalProps> = ({ title, users, onClose, onFollowToggle, currentUser }) => {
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
                maxHeight: '400px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
            }} onClick={e => e.stopPropagation()}>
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
                <div style={{ overflowY: 'auto', flex: 1 }}>
                    {users.length === 0 ? (
                        <div style={{ padding: '20px', textAlign: 'center', color: '#8e8e8e' }}>No users found.</div>
                    ) : (
                        users.map(user => (
                            <div key={user.id} style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '8px 16px',
                                justifyContent: 'space-between'
                            }}>
                                <Link href={`/profile/${user.username}`} style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'inherit' }} onClick={onClose}>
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
                                </Link>
                                {currentUser && currentUser.id !== user.id && (
                                    <button
                                        onClick={() => onFollowToggle(user.id)}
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
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserListModal;
