import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 5;
        const skip = (page - 1) * limit;

        try {
            const posts = await prisma.post.findMany({
                skip,
                take: limit,
                include: {
                    user: true,
                    comments: {
                        include: {
                            user: true,
                        },
                        orderBy: {
                            createdAt: 'asc',
                        },
                    },
                    likes: {
                        include: {
                            user: true,
                        },
                    },
                },
                orderBy: {
                    createdAt: 'desc',
                },
            });
            res.status(200).json(posts);
        } catch (error) {
            res.status(500).json({ error: 'Failed to fetch posts' });
        }
    } else if (req.method === 'POST') {
        const { text, img, images, userId } = req.body;

        if (!userId || !img) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        try {
            const post = await prisma.post.create({
                data: {
                    text: text || '',
                    img,
                    images: images || [img],
                    userId,
                },
                include: {
                    user: true,
                    comments: {
                        include: {
                            user: true,
                        },
                    },
                    likes: {
                        include: {
                            user: true,
                        },
                    },
                },
            });
            res.status(201).json(post);
        } catch (error) {
            console.error('Error creating post:', error);
            res.status(500).json({ error: 'Failed to create post' });
        }
    } else {
        res.setHeader('Allow', ['GET', 'POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
