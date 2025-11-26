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
            // If no user ID provided, return random users (fallback)
            try {
                const count = await prisma.user.count();
                const skip = Math.max(0, Math.floor(Math.random() * (count - 5)));
                const suggestions = await prisma.user.findMany({
                    take: 5,
                    skip: skip,
                    select: {
                        id: true,
                        username: true,
                        image: true,
                    },
                });
                return res.status(200).json(suggestions);
            } catch (error) {
                return res.status(500).json({ error: 'Failed to fetch suggestions' });
            }
        }

        try {
            // Find users that the current user is NOT following
            // 1. Get list of users currently followed
            const following = await prisma.follow.findMany({
                where: { followerId: userId },
                select: { followingId: true },
            });

            const followingIds = following.map((f) => f.followingId);
            followingIds.push(userId); // Exclude self

            // 2. Find users not in that list
            const suggestions = await prisma.user.findMany({
                where: {
                    id: {
                        notIn: followingIds,
                    },
                },
                take: 5,
                select: {
                    id: true,
                    username: true,
                    image: true,
                },
            });

            res.status(200).json(suggestions);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch suggestions' });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
