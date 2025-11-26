import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    const { postId, userId } = req.body;

    if (!postId || !userId) {
        return res.status(400).json({ error: 'Missing postId or userId' });
    }

    try {
        // Check if like exists
        const existingLike = await prisma.like.findUnique({
            where: {
                userId_postId: {
                    userId,
                    postId,
                },
            },
        });

        let liked = false;

        if (existingLike) {
            // Unlike
            await prisma.like.delete({
                where: {
                    id: existingLike.id,
                },
            });
        } else {
            // Like
            await prisma.like.create({
                data: {
                    userId,
                    postId,
                },
            });
            liked = true;

            // Create notification (if not liking own post)
            const post = await prisma.post.findUnique({
                where: { id: postId },
                select: { userId: true, img: true } // Get post owner and image
            });

            if (post && post.userId !== userId) {
                await prisma.notification.create({
                    data: {
                        type: 'LIKE',
                        message: 'liked your photo.',
                        userId: post.userId, // Receiver (Post owner)
                        actorId: userId,     // Sender (Liker)
                        postId: postId,
                    },
                });
            }
        }

        // Get updated like count
        const likeCount = await prisma.like.count({
            where: {
                postId,
            },
        });

        res.status(200).json({ liked, likeCount });
    } catch (error) {
        console.error('Failed to toggle like:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}
