import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method === 'POST') {
        const { username, password } = req.body;

        try {
            const user = await prisma.user.findUnique({
                where: { username },
            });

            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // In a real app, you should check for null password, but we set a default
            const isValid = await bcrypt.compare(password, user.password || '');

            if (!isValid) {
                return res.status(401).json({
                    error: 'Invalid credentials'
                });
            }

            // Return user data (excluding password)
            const { password: _, ...userData } = user;
            res.status(200).json(userData);
        } catch (error) {
            res.status(500).json({ error: 'Login failed' });
        }
    } else {
        res.setHeader('Allow', ['POST']);
        res.status(405).end(`Method ${req.method} Not Allowed`);
    }
}
