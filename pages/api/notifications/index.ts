import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        const { userId } = req.query;

        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'User ID is required' });
        }

        try {
            const notifications = await prisma.notification.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                take: 10,
                include: {
                    actor: {
                        select: {
                            username: true,
                            image: true,
                        },
                    },
                    post: {
                        select: {
                            img: true,
                        },
                    },
                },
            });

            const unreadCount = await prisma.notification.count({
                where: {
                    userId,
                    read: false,
                },
            });

            const formattedNotifications = await Promise.all(notifications.map(async n => {
                const isFollowed = await prisma.follow.findUnique({
                    where: {
                        followerId_followingId: {
                            followerId: userId,
                            followingId: n.actorId,
                        },
                    },
                });

                return {
                    id: n.id,
                    type: n.type,
                    message: n.message,
                    read: n.read,
                    createdAt: n.createdAt,
                    actor: {
                        id: n.actorId,
                        username: n.actor.username,
                        image: n.actor.image || '/profiles/default.png',
                        isFollowed: !!isFollowed
                    },
                    postImage: n.post?.img
                };
            }));

            res.status(200).json({ notifications: formattedNotifications, unreadCount });
        } catch (error) {
            console.error('Error fetching notifications:', error);
            res.status(500).json({ error: 'Failed to fetch notifications' });
        }
    } else if (req.method === 'POST') {
        // Mark as read
        const { userId } = req.body;
        if (!userId || typeof userId !== 'string') {
            return res.status(400).json({ error: 'User ID is required' });
        }

        try {
            await prisma.notification.updateMany({
                where: { userId, read: false },
                data: { read: true }
            });
            res.status(200).json({ success: true });
        } catch (error) {
            console.error('Error marking notifications as read:', error);
            res.status(500).json({ error: 'Failed to update notifications' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
