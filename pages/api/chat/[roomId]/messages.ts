import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    const { roomId } = req.query;

    if (!roomId || typeof roomId !== 'string') {
        return res.status(400).json({ error: 'Room ID is required' });
    }

    if (req.method === 'GET') {
        try {
            const messages = await prisma.message.findMany({
                where: { roomId },
                orderBy: { createdAt: 'asc' },
                include: { sender: true }
            });
            res.status(200).json(messages);
        } catch (error) {
            console.error('Failed to fetch messages:', error);
            res.status(500).json({ error: 'Failed to fetch messages' });
        }
    } else if (req.method === 'POST') {
        const { content, senderId, type = 'TEXT' } = req.body;

        if (!content || !senderId) {
            return res.status(400).json({ error: 'Content and Sender ID are required' });
        }

        try {
            const newMessage = await prisma.message.create({
                data: {
                    content,
                    senderId,
                    roomId,
                    type
                },
                include: { sender: true }
            });

            // Update room's updatedAt
            await prisma.chatRoom.update({
                where: { id: roomId },
                data: { updatedAt: new Date() }
            });

            // Broadcast message via socket.io
            const socket = res.socket as any;
            if (socket?.server?.io) {
                console.log('📡 Broadcasting message via socket to room:', roomId);
                socket.server.io.to(roomId).emit('receive_message', newMessage);
                console.log('✅ Message broadcasted successfully');
            } else {
                console.warn('⚠️ Socket.io not available, message not broadcasted');
            }

            res.status(201).json(newMessage);
        } catch (error) {
            console.error('Failed to send message:', error);
            res.status(500).json({ error: 'Failed to send message' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
