import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'GET') {
        const { q } = req.query;

        if (!q || typeof q !== 'string') {
            return res.status(200).json([]);
        }

        try {
            const users = await prisma.user.findMany({
                where: {
                    OR: [
                        {
                            username: {
                                contains: q,
                                mode: 'insensitive',
                            },
                        },
                        {
                            name: {
                                contains: q,
                                mode: 'insensitive',
                            },
                        },
                    ],
                },
                select: {
                    id: true,
                    username: true,
                    name: true,
                    image: true,
                },
                take: 10, // Limit results
            });

            const formattedUsers = users.map(u => ({
                id: u.id,
                username: u.username,
                name: u.name,
                image: u.image || '/profiles/default.png',
            }));

            res.status(200).json(formattedUsers);
        } catch (error) {
            console.error('Error searching users:', error);
            res.status(500).json({ error: 'Failed to search users' });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
