import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { username: 'Jovany.Wisoky' },
        include: {
            posts: {
                orderBy: { createdAt: 'desc' },
                take: 1
            }
        }
    });

    if (!user) {
        console.log('User not found');
        return;
    }

    console.log('User:', user.username);
    console.log('First post:', JSON.stringify(user.posts[0], null, 2));
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
