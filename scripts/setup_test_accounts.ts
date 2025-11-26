import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const hashedPassword = await bcrypt.hash('password123', 10);

    // Set password for test users
    const users = await Promise.all([
        prisma.user.update({
            where: { username: 'marksousaweb' },
            data: { password: hashedPassword }
        }),
        prisma.user.update({
            where: { username: 'Jovany.Wisoky' },
            data: { password: hashedPassword }
        })
    ]);

    console.log('Updated passwords for:', users.map(u => u.username).join(', '));
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
