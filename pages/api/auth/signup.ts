import type { NextApiRequest, NextApiResponse } from 'next';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    const { email, fullName, username, password } = req.body;

    // Validation
    if (!email || !fullName || !username || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    if (username.length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    try {
        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: {
                username: {
                    equals: username,
                    mode: 'insensitive'
                }
            }
        });

        if (existingUser) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        // Check if email already exists
        const existingEmail = await prisma.user.findFirst({
            where: { email }
        });

        if (existingEmail) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user with default profile image
        const user = await prisma.user.create({
            data: {
                username,
                name: fullName,
                email,
                password: hashedPassword,
                image: '/profiles/default.png' // Default profile image
            }
        });

        // Return user without password
        const { password: _, ...userWithoutPassword } = user;

        return res.status(201).json(userWithoutPassword);
    } catch (error: any) {
        console.error('Signup error:', error);
        return res.status(500).json({ error: 'Failed to create account' });
    }
}
