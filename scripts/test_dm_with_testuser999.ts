import { PrismaClient } from '@prisma/client';
import { io } from 'socket.io-client';

const prisma = new PrismaClient();

async function main() {
    const CURRENT_USERNAME = 'testuser999'; // Assuming this is the current user
    const PARTNER_USERNAME = 'dm_user_1';

    console.log(`Testing DM between ${CURRENT_USERNAME} and ${PARTNER_USERNAME}...`);

    // 1. Get/Create Users
    const currentUser = await upsertUser(CURRENT_USERNAME, 'Test User 999');
    const partnerUser = await upsertUser(PARTNER_USERNAME, 'DM User 1');

    console.log(`Users ready: ${currentUser.username} and ${partnerUser.username}`);

    // 2. Ensure Mutual Follow
    await followUser(currentUser.id, partnerUser.id);
    await followUser(partnerUser.id, currentUser.id);
    console.log('Mutual follow ensured.');

    // 3. Create/Get Room
    let room = await prisma.chatRoom.findFirst({
        where: {
            AND: [
                { users: { some: { id: currentUser.id } } },
                { users: { some: { id: partnerUser.id } } }
            ]
        }
    });

    if (!room) {
        room = await prisma.chatRoom.create({
            data: {
                users: {
                    connect: [{ id: currentUser.id }, { id: partnerUser.id }]
                }
            }
        });
        console.log('Created new chat room.');
    } else {
        console.log('Using existing chat room.');
    }

    // 4. Send Message from Partner to Current User
    console.log('Initializing Socket Server...');
    await fetch('http://localhost:3000/api/socket/io');

    const socket = io('http://localhost:3000', {
        path: '/api/socket/io',
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        timeout: 20000,
    });

    socket.on('connect', async () => {
        console.log('Socket connected. Sending message...');
        socket.emit('join_room', room!.id);

        const messageContent = `Hello ${CURRENT_USERNAME}! This is a test message sent at ${new Date().toLocaleTimeString()}.`;

        // Persist to DB
        const savedMessage = await prisma.message.create({
            data: {
                content: messageContent,
                senderId: partnerUser.id,
                roomId: room!.id
            },
            include: { sender: true }
        });

        // Emit
        socket.emit('send_message', savedMessage);
        console.log(`✅ Message sent from ${PARTNER_USERNAME}: "${messageContent}"`);

        console.log('Disconnecting...');
        socket.disconnect();
        process.exit(0);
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

async function upsertUser(username: string, name: string) {
    const user = await prisma.user.findUnique({ where: { username } });
    if (user) return user;
    return prisma.user.create({
        data: {
            username,
            name,
            email: `${username}@example.com`,
            password: 'password123',
            image: '/profiles/default.png'
        }
    });
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    });
