import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { username: 'Jovany.Wisoky' }
    });

    if (!user) {
        console.log('User not found');
        return;
    }

    // Update the carousel post with external URLs
    const updated = await prisma.post.updateMany({
        where: {
            userId: user.id,
            text: 'Carousel Test Post'
        },
        data: {
            img: 'https://loremflickr.com/640/640/nature?lock=1',
            images: [
                'https://loremflickr.com/640/640/nature?lock=1',
                'https://loremflickr.com/640/640/nature?lock=2',
                'https://loremflickr.com/640/640/nature?lock=3'
            ]
        }
    });

    console.log('Updated posts:', updated.count);
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
