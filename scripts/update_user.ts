import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.update({
        where: { id: '77a23edd-d3be-4578-bcda-c7508bfc831d' },
        data: {
            username: 'marksousaweb',
            name: 'Mark Sousa | Design Web'
        }
    });
    console.log('Updated User:', user);
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
