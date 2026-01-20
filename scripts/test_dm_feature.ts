import { PrismaClient } from '@prisma/client';
import { io } from 'socket.io-client';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting DM Verification...');

    // 1. Create Test Users
    const user1 = await upsertUser('dm_user_1', 'DM User 1');
    const user2 = await upsertUser('dm_user_2', 'DM User 2');

    console.log(`Users ready: ${user1.username} (${user1.id}) and ${user2.username} (${user2.id})`);

    // 2. Mutual Follow
    await followUser(user1.id, user2.id);
    await followUser(user2.id, user1.id);
    console.log('Mutual follow established.');

    // 3. Create Room (via API logic simulation)
    let room = await prisma.chatRoom.findFirst({
        where: {
            AND: [
                { users: { some: { id: user1.id } } },
                { users: { some: { id: user2.id } } }
            ]
        }
    });

    if (!room) {
        room = await prisma.chatRoom.create({
            data: {
                users: {
                    connect: [{ id: user1.id }, { id: user2.id }]
                }
            }
        });
        console.log('Created new chat room:', room.id);
    } else {
        console.log('Using existing chat room:', room.id);
    }

    // 4. Test Real-time Messaging
    console.log('Initializing Socket Server...');
    await fetch('http://localhost:3000/api/socket/io');
    console.log('Socket Server initialized.');

    console.log('Connecting sockets...');

    // Note: In a real app, the socket server is running on the Next.js server.
    // We need to ensure the dev server is running on port 3000.
    const socketUrl = 'http://localhost:3000';
    const socketOptions = {
        path: '/api/socket/io',
        transports: ['websocket'],
        forceNew: true
    };

    const socket1 = io(socketUrl, socketOptions);
    const socket2 = io(socketUrl, socketOptions);

    const testMessageContent = `Hello from ${user1.username} at ${new Date().toISOString()}`;

    // Promise to wait for message receipt
    const messageReceived = new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('Timeout waiting for message'));
        }, 5000);

        socket2.on('connect', () => {
            console.log('Socket 2 connected');
            socket2.emit('join_room', room!.id);
        });

        socket2.on('receive_message', (msg: any) => {
            if (msg.content === testMessageContent) {
                console.log('✅ Socket 2 received message:', msg.content);
                clearTimeout(timeout);
                resolve();
            }
        });
    });

    socket1.on('connect', async () => {
        console.log('Socket 1 connected');
        socket1.emit('join_room', room!.id);

        // Give a moment for joins to propagate
        setTimeout(async () => {
            console.log('Socket 1 sending message...');

            // Simulate API call to persist first (as per frontend logic)
            const savedMessage = await prisma.message.create({
                data: {
                    content: testMessageContent,
                    senderId: user1.id,
                    roomId: room!.id
                },
                include: { sender: true }
            });

            // Emit to socket
            socket1.emit('send_message', savedMessage);
        }, 1000);
    });

    try {
        await messageReceived;
        console.log('Real-time test PASSED.');
    } catch (e) {
        console.error('Real-time test FAILED:', e);
    } finally {
        socket1.disconnect();
        socket2.disconnect();
    }

    // 5. Verify Persistence
    const dbMessages = await prisma.message.findMany({
        where: { roomId: room.id },
        orderBy: { createdAt: 'desc' },
        take: 1
    });

    if (dbMessages[0].content === testMessageContent) {
        console.log('✅ Database persistence verified.');
    } else {
        console.error('❌ Database persistence failed. Last message:', dbMessages[0]);
    }
}

async function upsertUser(username: string, name: string) {
    const user = await prisma.user.findUnique({ where: { username } });
    if (user) return user;
    return prisma.user.create({
        data: {
            username,
            name,
            email: `${username}@example.com`,
            password: 'password123', // Simple password
            image: '/profiles/default.png'
        }
    });
}

async function followUser(followerId: string, followingId: string) {
    const exists = await prisma.follow.findUnique({
        where: {
            followerId_followingId: { followerId, followingId }
        }
    });
    if (!exists) {
        await prisma.follow.create({
            data: { followerId, followingId }
        });
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
