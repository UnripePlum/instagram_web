import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'POST') {
        const { followerId, followingId } = req.body;

        if (!followerId || !followingId) {
            return res.status(400).json({ error: 'Follower ID and Following ID are required' });
        }

        if (followerId === followingId) {
            return res.status(400).json({ error: 'You cannot follow yourself' });
        }

        try {
            // Check if already following
            const existingFollow = await prisma.follow.findUnique({
                where: {
                    followerId_followingId: {
                        followerId,
                        followingId,
                    },
                },
            });

            if (existingFollow) {
                return res.status(400).json({ error: 'Already following this user' });
            }

            // Create Follow record
            await prisma.follow.create({
                data: {
                    followerId,
                    followingId,
                },
            });

            // Get follower details for notification
            const follower = await prisma.user.findUnique({
                where: { id: followerId },
                select: { username: true }
            });

            // Create or update Notification record (spam prevention)
            if (follower) {
                // Check for existing notification
                const existingNotification = await prisma.notification.findFirst({
                    where: {
                        type: 'FOLLOW',
                        userId: followingId,
                        actorId: followerId,
                    },
                });

                if (existingNotification) {
                    // Update existing notification timestamp
                    await prisma.notification.update({
                        where: { id: existingNotification.id },
                        data: {
                            createdAt: new Date(),
                            read: false, // Mark as unread again
                        },
                    });
                } else {
                    // Create new notification
                    await prisma.notification.create({
                        data: {
                            type: 'FOLLOW',
                            message: `${follower.username} started following you.`,
                            userId: followingId,
                            actorId: followerId,
                            read: false,
                        },
                    });
                }
            }

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('Error following user:', error);
            res.status(500).json({ error: 'Failed to follow user' });
        }
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
