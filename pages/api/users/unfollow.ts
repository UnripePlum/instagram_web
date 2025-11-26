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

        try {
            // Delete Follow record
            await prisma.follow.deleteMany({
                where: {
                    followerId,
                    followingId,
                },
            });

            // Delete corresponding FOLLOW notification
            await prisma.notification.deleteMany({
                where: {
                    type: 'FOLLOW',
                    userId: followingId,
                    actorId: followerId,
                },
            });

            res.status(200).json({ success: true });
        } catch (error) {
            console.error('Error unfollowing user:', error);
            res.status(500).json({ error: 'Failed to unfollow user' });
        }
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
