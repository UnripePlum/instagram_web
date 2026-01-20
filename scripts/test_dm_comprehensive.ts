import { PrismaClient } from '@prisma/client';
import { io, Socket } from 'socket.io-client';

const prisma = new PrismaClient();

async function main() {
    const TEST_USER = 'dm_test_user';
    const USER_1 = 'dm_user_1';
    const USER_2 = 'dm_user_2';

    console.log(`Starting Comprehensive DM Test...`);

    // 1. Get/Create Users
    const testUser = await upsertUser(TEST_USER, 'Test User');
    const user1 = await upsertUser(USER_1, 'DM User 1');
    const user2 = await upsertUser(USER_2, 'DM User 2');

    console.log(`Users ready: ${testUser.username}, ${user1.username}, ${user2.username}`);

    // 2. Ensure Mutual Follows
    await ensureMutualFollow(testUser.id, user1.id);
    await ensureMutualFollow(testUser.id, user2.id);
    console.log('Mutual follows established.');

    // 3. Create/Get Rooms
    const room1 = await ensureRoom(testUser.id, user1.id);
    const room2 = await ensureRoom(testUser.id, user2.id);
    console.log(`Rooms ready: ${room1.id} (with User 1), ${room2.id} (with User 2)`);

    // 4. Initialize Socket Server
    console.log('Initializing Socket Server...');
    await fetch('http://localhost:3000/api/socket/io');

    const socketOptions = {
        path: '/api/socket/io',
        transports: ['websocket'],
        forceNew: true
    };

    const socketTestUser = io('http://localhost:3000', socketOptions);
    const socketUser1 = io('http://localhost:3000', socketOptions);
    const socketUser2 = io('http://localhost:3000', socketOptions);

    // Helper to wrap socket connection in promise
    const connectSocket = (socket: Socket, name: string) => {
        return new Promise<void>((resolve) => {
            socket.on('connect', () => {
                console.log(`${name} connected`);
                resolve();
            });
        });
    };

    await Promise.all([
        connectSocket(socketTestUser, 'TestUser'),
        connectSocket(socketUser1, 'User1'),
        connectSocket(socketUser2, 'User2')
    ]);

    // Join Rooms
    socketTestUser.emit('join_room', room1.id);
    socketTestUser.emit('join_room', room2.id);
    socketUser1.emit('join_room', room1.id);
    socketUser2.emit('join_room', room2.id);

    // Test Flow
    try {
        // Step 1: TestUser sends to User1
        await sendAndVerify(socketTestUser, socketUser1, testUser, user1, room1, 'Hello User 1!');
        await new Promise(r => setTimeout(r, 500));

        // Step 2: User1 replies to TestUser
        await sendAndVerify(socketUser1, socketTestUser, user1, testUser, room1, 'Reply from User 1');
        await new Promise(r => setTimeout(r, 500));

        // Step 3: TestUser sends to User2
        await sendAndVerify(socketTestUser, socketUser2, testUser, user2, room2, 'Hello User 2!');
        await new Promise(r => setTimeout(r, 500));

        // Step 4: User2 replies to TestUser
        await sendAndVerify(socketUser2, socketTestUser, user2, testUser, room2, 'Reply from User 2');

        console.log('✅ All message exchanges verified successfully!');

    } catch (error) {
        console.error('❌ Test Failed:', error);
    } finally {
        socketTestUser.disconnect();
        socketUser1.disconnect();
        socketUser2.disconnect();
        await prisma.$disconnect();
    }
}

async function sendAndVerify(
    senderSocket: Socket,
    receiverSocket: Socket,
    sender: any,
    receiver: any,
    room: any,
    content: string
) {
    return new Promise<void>(async (resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(`Timeout waiting for message: "${content}"`)), 5000);

        receiverSocket.once('receive_message', (msg: any) => {
            if (msg.content === content && msg.senderId === sender.id) {
                console.log(`✅ Verified: ${sender.username} -> ${receiver.username}: "${content}"`);
                clearTimeout(timeout);
                resolve();
            }
        });

        // Persist and Send
        const savedMessage = await prisma.message.create({
            data: {
                content,
                senderId: sender.id,
                roomId: room.id
            },
            include: { sender: true }
        });
        senderSocket.emit('send_message', savedMessage);
    });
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

async function ensureMutualFollow(id1: string, id2: string) {
    await follow(id1, id2);
    await follow(id2, id1);
}

async function follow(followerId: string, followingId: string) {
    const exists = await prisma.follow.findUnique({
        where: { followerId_followingId: { followerId, followingId } }
    });
    if (!exists) {
        await prisma.follow.create({ data: { followerId, followingId } });
    }
}

async function ensureRoom(userId1: string, userId2: string) {
    let room = await prisma.chatRoom.findFirst({
        where: {
            AND: [
                { users: { some: { id: userId1 } } },
                { users: { some: { id: userId2 } } }
            ]
        }
    });
    if (!room) {
        room = await prisma.chatRoom.create({
            data: {
                users: { connect: [{ id: userId1 }, { id: userId2 }] }
            }
        });
    }
    return room;
}

main().catch(console.error);
