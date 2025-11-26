import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany({
        where: {
            username: {
                in: ['Cristal.Deckow48', 'Jaquan_Towne7']
            }
        },
        include: {
            posts: true
        }
    });

    for (const user of users) {
        console.log(`User: ${user.username}`);
        for (const post of user.posts) {
            console.log(`  Post ID: ${post.id}, Image URL: ${post.img}`);
        }
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
