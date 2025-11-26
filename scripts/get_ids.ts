import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findFirst();
    const post = await prisma.post.findFirst();

    if (!user || !post) {
        console.log('User or Post not found');
        return;
    }

    console.log('User ID:', user.id);
    console.log('Post ID:', post.id);
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
