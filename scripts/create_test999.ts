import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const username = 'test999';
    const password = 'pass9999';

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
        where: { username }
    });

    if (existingUser) {
        // Update existing user's password and image
        const user = await prisma.user.update({
            where: { username },
            data: {
                password: hashedPassword,
                image: '/profiles/99.jpg'
            }
        });
        console.log('✅ Updated existing user:', user.username);
    } else {
        // Create new user
        const user = await prisma.user.create({
            data: {
                username,
                name: 'Test User 999',
                image: '/profiles/99.jpg',
                password: hashedPassword
            }
        });
        console.log('✅ Created new user:', user.username);
    }
}

main()
    .catch(e => {
        console.error('❌ Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

