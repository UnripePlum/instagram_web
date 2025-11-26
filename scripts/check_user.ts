import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { username: 'testuser999' },
        select: {
            id: true,
            username: true,
            email: true,
            name: true,
            createdAt: true
        }
    });
    console.log('User testuser999:', JSON.stringify(user, null, 2));
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
