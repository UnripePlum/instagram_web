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
            return res.status(400).json({ error: 'User ID is required' });
        }

        try {
            // Use raw query to bypass stale Prisma Client cache in dev server
            const stories: any[] = await prisma.$queryRaw`
        SELECT s.*, u.username, u.image as "userImage", u.id as "userId"
        FROM "Story" s
        JOIN "User" u ON s."userId" = u.id
        WHERE s."userId" IN (
            SELECT "followingId" FROM "Follow" WHERE "followerId" = ${userId}
        )
        AND s."expiresAt" > NOW()
        ORDER BY s."createdAt" DESC
      `;

            // Format all stories with user info
            const formattedStories = stories.map(s => ({
                id: s.id,
                name: s.username,
                img: s.userImage || '/profiles/default.png',
                storyId: s.image, // The actual story image URL
                isViewed: false
            }));

            res.status(200).json(formattedStories);
        } catch (error: any) {
            console.error('Error fetching stories:', error);
            res.status(500).json({ error: 'Failed to fetch stories', details: error.message });
        }
    } else {
        res.setHeader('Allow', ['GET']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
