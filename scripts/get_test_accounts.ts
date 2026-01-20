import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function getTestAccounts() {
    const users = await prisma.user.findMany({
        select: {
            username: true,
            email: true,
        },
        orderBy: {
            username: 'asc'
        }
    });

    console.log(JSON.stringify(users, null, 2));
}

getTestAccounts()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
