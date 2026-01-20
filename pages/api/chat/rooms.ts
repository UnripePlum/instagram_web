import { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    let userId = req.query.userId as string;

    if (req.method === 'POST') {
        userId = req.body.userId;
    }

    if (!userId) {
        return res.status(400).json({ error: 'User ID is required' });
    }

    if (req.method === 'GET') {
        try {
            const rooms = await prisma.chatRoom.findMany({
                where: {
                    users: {
                        some: {
                            id: userId
                        }
                    }
                },
                include: {
                    users: true,
                    messages: {
                        orderBy: {
                            createdAt: 'desc'
                        },
                        take: 1
                    }
                },
                orderBy: {
                    updatedAt: 'desc'
                }
            });
            res.status(200).json(rooms);
        } catch (error) {
            console.error('Failed to fetch rooms:', error);
            res.status(500).json({ error: 'Failed to fetch rooms' });
        }
    } else if (req.method === 'POST') {
        const { targetUserId } = req.body;

        if (!targetUserId) {
            return res.status(400).json({ error: 'Target User ID is required' });
        }

        try {
            // Check if room already exists
            const existingRoom = await prisma.chatRoom.findFirst({
                where: {
                    AND: [
                        { users: { some: { id: userId } } },
                        { users: { some: { id: targetUserId } } }
                    ]
                },
                include: {
                    users: true,
                    messages: {
                        orderBy: {
                            createdAt: 'desc'
                        },
                        take: 1
                    }
                }
            });

            if (existingRoom) {
                return res.status(200).json(existingRoom);
            }

            // Create new room
            const newRoom = await prisma.chatRoom.create({
                data: {
                    users: {
                        connect: [
                            { id: userId },
                            { id: targetUserId }
                        ]
                    }
                },
                include: {
                    users: true,
                    messages: {
                        orderBy: {
                            createdAt: 'desc'
                        },
                        take: 1
                    }
                }
            });
            res.status(201).json(newRoom);
        } catch (error) {
            console.error('Failed to create room:', error);
            res.status(500).json({ error: 'Failed to create room' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
