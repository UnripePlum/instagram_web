import fetch from 'node-fetch';

async function sendMessageViaAPI() {
    const roomId = 'cmifoacwh00083pqhubu6gbvh';
    const senderId = '7137d3f8-91ed-4538-ac65-2ca2c178ff4d'; // dm_user_1

    const timestamp = new Date().toLocaleTimeString();
    const content = `🧪 Real-time test from dm_user_1! (${timestamp})`;

    console.log(`📤 Sending message via API to room ${roomId}...`);
    console.log(`   Content: "${content}"`);
    console.log(`   Sender: dm_user_1`);

    try {
        const response = await fetch(`http://localhost:3000/api/chat/${roomId}/messages`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content,
                senderId,
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const message = await response.json();

        console.log(`\n✅ Message sent successfully!`);
        console.log(`   ID: ${message.id}`);
        console.log(`   From: ${message.sender.username}`);
        console.log(`   Created: ${message.createdAt}`);
        console.log(`\n📡 Message has been broadcast via Socket.IO`);
        console.log(`   👀 Check the browser window - the message should appear in real-time!`);

    } catch (error) {
        console.error('❌ Failed to send message:', error);
    }
}

sendMessageViaAPI().catch(console.error);
