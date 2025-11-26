import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        const stories = await prisma.$queryRaw`SELECT * FROM "Story" LIMIT 1`;
        console.log('Stories:', stories);
    } catch (e) {
        console.error(e);
    }
}

main()
    .finally(async () => {
        await prisma.$disconnect();
    });
