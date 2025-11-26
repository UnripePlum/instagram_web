import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        const { username, viewerId } = req.query;

        if (!username || typeof username !== 'string') {
            return res.status(400).json({ error: 'Username is required' });
        }

        try {
            const user = await prisma.user.findUnique({
                where: { username },
            });

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            const following = await prisma.follow.findMany({
                where: { followerId: user.id },
                include: {
                    following: {
                        select: {
                            id: true,
                            username: true,
                            name: true,
                            image: true,
                        }
                    }
                }
            });

            const followingWithStatus = await Promise.all(following.map(async f => {
                let isFollowed = false;
                if (viewerId && typeof viewerId === 'string') {
                    const follow = await prisma.follow.findUnique({
                        where: {
                            followerId_followingId: {
                                followerId: viewerId,
                                followingId: f.following.id,
                            },
                        },
                    });
                    isFollowed = !!follow;
                }
                return {
                    ...f.following,
                    isFollowed
                };
            }));

            res.status(200).json(followingWithStatus);
        } catch (error) {
            console.error('Error fetching following:', error);
            res.status(500).json({ error: 'Failed to fetch following' });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
