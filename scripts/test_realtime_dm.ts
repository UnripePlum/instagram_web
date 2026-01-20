import { PrismaClient } from '@prisma/client';
import { io } from 'socket.io-client';

const prisma = new PrismaClient();

async function main() {
    console.log('🚀 Starting Real-time DM Test...\n');

    // Find users
    const dmUser2 = await prisma.user.findUnique({ where: { username: 'dm_user_2' } });
    const dmTestUser = await prisma.user.findUnique({ where: { username: 'dm_test_user' } });

    if (!dmUser2 || !dmTestUser) {
        console.error('❌ Users not found. Please ensure dm_user_2 and dm_test_user exist.');
        return;
    }

    console.log(`✅ Found users:`);
    console.log(`   - dm_user_2: ${dmUser2.id}`);
    console.log(`   - dm_test_user: ${dmTestUser.id}\n`);

    // Find or create chat room
    let room = await prisma.chatRoom.findFirst({
        where: {
            AND: [
                { users: { some: { id: dmUser2.id } } },
                { users: { some: { id: dmTestUser.id } } }
            ]
        }
    });

    if (!room) {
        room = await prisma.chatRoom.create({
            data: {
                users: {
                    connect: [{ id: dmUser2.id }, { id: dmTestUser.id }]
                }
            }
        });
        console.log(`✅ Created new chat room: ${room.id}\n`);
    } else {
        console.log(`✅ Using existing chat room: ${room.id}\n`);
    }

    // Initialize socket connection
    console.log('🔌 Connecting to socket server...');
    await fetch('http://localhost:3000/api/socket/io');

    const socketUrl = 'http://localhost:3000';
    const socketOptions = {
        path: '/api/socket/io',
        transports: ['websocket'] as any,
        forceNew: true
    };

    const socket = io(socketUrl, socketOptions);

    await new Promise<void>((resolve) => {
        socket.on('connect', () => {
            console.log('✅ Socket connected\n');
            resolve();
        });
    });

    // Join room
    socket.emit('join_room', room.id);
    console.log(`✅ Joined room: ${room.id}\n`);

    // Wait a moment for join to propagate
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Send message from dm_user_2 via API (which will broadcast via socket)
    const testMessage = `Hello from dm_user_2 at ${new Date().toLocaleTimeString()}! 👋`;
    console.log(`📤 Sending message via API: "${testMessage}"\n`);

    // Use API to create message (this will automatically broadcast via socket)
    const apiResponse = await fetch(`http://localhost:3000/api/chat/${room.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            content: testMessage,
            senderId: dmUser2.id
        })
    });

    if (!apiResponse.ok) {
        console.error('❌ API request failed:', apiResponse.statusText);
        return;
    }

    const savedMessage = await apiResponse.json();
    console.log('✅ Message created via API\n');

    // Wait for message to be delivered and processed
    console.log('⏳ Waiting for message to be delivered...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Verify message in database
    const messages = await prisma.message.findMany({
        where: { roomId: room.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
            sender: {
                select: {
                    username: true
                }
            }
        }
    });

    console.log('📨 Recent messages in chat room:');
    messages.reverse().forEach((msg, idx) => {
        console.log(`   ${idx + 1}. [${msg.sender.username}]: ${msg.content}`);
    });

    console.log('\n✅ Test complete!');
    console.log('👀 Check the browser - the message should appear in dm_test_user\'s inbox in real-time!\n');

    socket.disconnect();
}

main()
    .catch(e => {
        console.error('❌ Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
