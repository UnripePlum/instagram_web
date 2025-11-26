import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'POST') {
        const { postId, userId, text } = req.body;

        if (!postId || !userId || !text) {
            return res.status(400).json({ error: 'Post ID, User ID, and Text are required' });
        }

        try {
            const comment = await prisma.comment.create({
                data: {
                    postId,
                    userId,
                    text,
                },
                include: {
                    user: {
                        select: {
                            username: true,
                            image: true,
                        },
                    },
                },
            });

            res.status(201).json(comment);
        } catch (error) {
            console.error('Error creating comment:', error);
            res.status(500).json({ error: 'Failed to create comment' });
        }
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
