import { PrismaClient } from '@prisma/client';
import { io, Socket } from 'socket.io-client';

const prisma = new PrismaClient();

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

async function testRealtimeDM() {
    console.log('🧪 Starting Real-time DM Reception Test\n');

    // Get test users
    const user1 = await prisma.user.findUnique({ where: { username: 'dm_test_user' } });
    const user2 = await prisma.user.findUnique({ where: { username: 'dm_user_1' } });

    if (!user1 || !user2) {
        console.error('❌ Test users not found');
        return;
    }

    console.log(`👤 User 1: ${user1.username} (${user1.id})`);
    console.log(`👤 User 2: ${user2.username} (${user2.id})\n`);

    // Find or create chat room
    let room = await prisma.chatRoom.findFirst({
        where: {
            users: {
                every: {
                    id: { in: [user1.id, user2.id] }
                }
            }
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
        console.log(`✅ Created new chat room: ${room.id}`);
    } else {
        console.log(`✅ Using existing chat room: ${room.id}`);
    }

    console.log('\n📡 Setting up Socket.IO connections...\n');

    // Setup Socket.IO clients for both users
    const socket1: Socket = io('http://localhost:3000', {
        path: '/api/socket/io',
        addTrailingSlash: false,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        timeout: 20000,
    });

    const socket2: Socket = io('http://localhost:3000', {
        path: '/api/socket/io',
        addTrailingSlash: false,
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        timeout: 20000,
    });

    let socket1Connected = false;
    let socket2Connected = false;
    let messagesReceived: Message[] = [];

    // User 1 socket events
    socket1.on('connect', () => {
        console.log(`✅ User 1 (${user1.username}) connected: ${socket1.id}`);
        socket1Connected = true;
        socket1.emit('join_room', room!.id);
        console.log(`   Joined room: ${room!.id}`);
    });

    socket1.on('receive_message', (message: Message) => {
        console.log(`\n📨 User 1 RECEIVED message:`);
        console.log(`   From: ${message.sender.username}`);
        console.log(`   Content: "${message.content}"`);
        console.log(`   Message ID: ${message.id}`);
        messagesReceived.push(message);
    });

    socket1.on('connect_error', (error) => {
        console.error(`❌ User 1 connection error:`, error.message);
    });

    socket1.on('disconnect', () => {
        console.log(`❌ User 1 disconnected`);
    });

    // User 2 socket events
    socket2.on('connect', () => {
        console.log(`✅ User 2 (${user2.username}) connected: ${socket2.id}`);
        socket2Connected = true;
        socket2.emit('join_room', room!.id);
        console.log(`   Joined room: ${room!.id}`);
    });

    socket2.on('receive_message', (message: Message) => {
        console.log(`\n📨 User 2 RECEIVED message:`);
        console.log(`   From: ${message.sender.username}`);
        console.log(`   Content: "${message.content}"`);
        console.log(`   Message ID: ${message.id}`);
        messagesReceived.push(message);
    });

    socket2.on('connect_error', (error) => {
        console.error(`❌ User 2 connection error:`, error.message);
    });

    socket2.on('disconnect', () => {
        console.log(`❌ User 2 disconnected`);
    });

    // Wait for both sockets to connect and join rooms
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (!socket1Connected || !socket2Connected) {
        console.error('\n❌ Failed to establish socket connections');
        socket1.disconnect();
        socket2.disconnect();
        return;
    }

    console.log('\n🚀 Starting message exchange test...\n');

    // Test 1: User 2 sends message to User 1
    console.log('📤 Test 1: User 2 sending message to User 1...');
    const message1Content = `Hello from ${user2.username}! (${new Date().toLocaleTimeString()})`;

    const savedMessage1 = await prisma.message.create({
        data: {
            content: message1Content,
            senderId: user2.id,
            roomId: room.id,
            type: 'TEXT'
        },
        include: { sender: true }
    });

    socket2.emit('send_message', savedMessage1);
    console.log(`   Sent: "${message1Content}"`);

    // Wait for message to be received
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Test 2: User 1 sends reply to User 2
    console.log('\n📤 Test 2: User 1 sending reply to User 2...');
    const message2Content = `Reply from ${user1.username}! (${new Date().toLocaleTimeString()})`;

    const savedMessage2 = await prisma.message.create({
        data: {
            content: message2Content,
            senderId: user1.id,
            roomId: room.id,
            type: 'TEXT'
        },
        include: { sender: true }
    });

    socket1.emit('send_message', savedMessage2);
    console.log(`   Sent: "${message2Content}"`);

    // Wait for message to be received
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Results
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS');
    console.log('='.repeat(60));
    console.log(`Total messages received: ${messagesReceived.length}`);
    console.log(`Expected: 2 (each user receives the other's message)`);

    if (messagesReceived.length === 2) {
        console.log('\n✅ SUCCESS: Real-time message reception is working!');
        console.log('\nReceived messages:');
        messagesReceived.forEach((msg, idx) => {
            console.log(`  ${idx + 1}. From ${msg.sender.username}: "${msg.content}"`);
        });
    } else {
        console.log('\n❌ FAILED: Not all messages were received in real-time');
        console.log(`   Only received ${messagesReceived.length} out of 2 expected messages`);
    }

    // Cleanup
    console.log('\n🧹 Cleaning up...');
    socket1.disconnect();
    socket2.disconnect();
    await prisma.$disconnect();
    console.log('✅ Test complete!\n');
}

testRealtimeDM().catch(console.error);
