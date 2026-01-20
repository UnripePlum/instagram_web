import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface Message {
    id: string;
    content: string;
    senderId: string;
    roomId: string;
    createdAt: string;
    sender: {
        username: string;
        image: string | null;
    };
}

interface ChatRoom {
    id: string;
    users: {
        id: string;
        username: string;
        image: string | null;
    }[];
    messages: Message[];
    updatedAt: string;
}

interface ChatState {
    socket: Socket | null;
    isConnected: boolean;
    rooms: ChatRoom[];
    activeRoomId: string | null;
    messages: { [roomId: string]: Message[] };

    initializeSocket: () => void;
    setRooms: (rooms: ChatRoom[]) => void;
    setActiveRoom: (roomId: string) => void;
    addMessage: (message: Message) => void;
    setMessages: (roomId: string, messages: Message[]) => void;
    replaceMessage: (tempId: string, message: Message) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
    socket: null,
    isConnected: false,
    rooms: [],
    activeRoomId: null,
    messages: {},

    initializeSocket: () => {
        if (get().socket) return;

        const socket = io({
            path: '/api/socket/io',
            addTrailingSlash: false,
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 5,
            timeout: 20000,
        });

        socket.on('connect', () => {
            console.log('Socket connected, ID:', socket.id);
            set({ isConnected: true });
        });

        socket.on('disconnect', () => {
            console.log('Socket disconnected');
            set({ isConnected: false });
        });

        socket.on('receive_message', (message: Message) => {
            console.log('🔔 Received message via socket:', message);
            const { activeRoomId, messages, rooms } = get();

            // Update messages map
            const roomMessages = messages[message.roomId] || [];
            console.log('📝 Current room messages:', roomMessages.length);

            // Avoid duplicates
            if (!roomMessages.some(m => m.id === message.id)) {
                console.log('✅ Adding new message to room:', message.roomId);
                set({
                    messages: {
                        ...messages,
                        [message.roomId]: [...roomMessages, message]
                    }
                });
            } else {
                console.log('⚠️ Duplicate message, skipping');
            }

            // Update room list (last message preview)
            const updatedRooms = rooms.map(room => {
                if (room.id === message.roomId) {
                    return {
                        ...room,
                        messages: [message], // Update preview
                        updatedAt: new Date().toISOString()
                    };
                }
                return room;
            }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

            set({ rooms: updatedRooms });
            console.log('✅ Message processed successfully');
        });

        set({ socket });
    },

    setRooms: (rooms) => set({ rooms }),
    setActiveRoom: (roomId) => set({ activeRoomId: roomId }),

    addMessage: (message) => {
        const { messages } = get();
        const roomMessages = messages[message.roomId] || [];
        set({
            messages: {
                ...messages,
                [message.roomId]: [...roomMessages, message]
            }
        });
    },

    setMessages: (roomId, messages) => set((state) => ({
        messages: {
            ...state.messages,
            [roomId]: messages
        }
    })),

    replaceMessage: (tempId, newMessage) => {
        const { messages } = get();
        const roomMessages = messages[newMessage.roomId] || [];

        const updatedMessages = roomMessages.map(msg =>
            msg.id === tempId ? newMessage : msg
        );

        set({
            messages: {
                ...messages,
                [newMessage.roomId]: updatedMessages
            }
        });
    }
}));
