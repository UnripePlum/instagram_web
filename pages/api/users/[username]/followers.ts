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

            const followers = await prisma.follow.findMany({
                where: { followingId: user.id },
                include: {
                    follower: {
                        select: {
                            id: true,
                            username: true,
                            name: true,
                            image: true,
                        }
                    }
                }
            });

            const followersWithStatus = await Promise.all(followers.map(async f => {
                let isFollowed = false;
                if (viewerId && typeof viewerId === 'string') {
                    const follow = await prisma.follow.findUnique({
                        where: {
                            followerId_followingId: {
                                followerId: viewerId,
                                followingId: f.follower.id,
                            },
                        },
                    });
                    isFollowed = !!follow;
                }
                return {
                    ...f.follower,
                    isFollowed
                };
            }));

            res.status(200).json(followersWithStatus);
        } catch (error) {
            console.error('Error fetching followers:', error);
            res.status(500).json({ error: 'Failed to fetch followers' });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
