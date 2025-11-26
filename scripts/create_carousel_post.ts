import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findFirst();
    if (!user) {
        console.log('No user found');
        return;
    }

    const post = await prisma.post.create({
        data: {
            text: 'Carousel Test Post',
            img: '/posts/1.jpg', // Fallback
            images: [
                '/posts/1.jpg',
                '/posts/2.jpg',
                '/posts/3.jpg'
            ],
            userId: user.id,
        },
    });

    console.log('Created carousel post:', post);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
