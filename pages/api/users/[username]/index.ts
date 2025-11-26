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
                include: {
                    _count: {
                        select: {
                            posts: true,
                            followers: true,
                            following: true,
                        },
                    },
                    posts: {
                        orderBy: {
                            id: 'desc',
                        },
                        select: {
                            id: true,
                            img: true,
                            likes: {
                                select: {
                                    id: true
                                }
                            },
                            comments: {
                                select: {
                                    id: true
                                }
                            }
                        }
                    },
                },
            });

            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            let isFollowed = false;
            if (viewerId && typeof viewerId === 'string') {
                const follow = await prisma.follow.findUnique({
                    where: {
                        followerId_followingId: {
                            followerId: viewerId,
                            followingId: user.id,
                        },
                    },
                });
                isFollowed = !!follow;
            }

            const profileData = {
                id: user.id,
                username: user.username,
                name: user.name,
                image: user.image || '/profiles/default.png',
                isFollowed,
                stats: {
                    posts: user._count.posts,
                    followers: user._count.following, // 'following' relation in Prisma is actually 'followers' (UserFollowing)
                    following: user._count.followers, // 'followers' relation in Prisma is actually 'following' (UserFollowers)
                },
                posts: user.posts.map(p => ({
                    id: p.id,
                    img: p.img,
                    likesCount: p.likes.length,
                    commentsCount: p.comments.length
                })),
            };

            res.status(200).json(profileData);
        } catch (error) {
            console.error('Error fetching profile:', error);
            res.status(500).json({ error: 'Failed to fetch profile' });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
