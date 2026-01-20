import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Updating post images to use picsum.photos URLs...\n');

    // Get all posts
    const posts = await prisma.post.findMany({
        include: { user: true }
    });

    console.log(`Found ${posts.length} posts to update\n`);

    for (const post of posts) {
        const username = post.user.username;
        const newImageUrl = `https://picsum.photos/seed/${username}post/800/800`;

        await prisma.post.update({
            where: { id: post.id },
            data: {
                img: newImageUrl,
                images: [newImageUrl]
            }
        });

        console.log(`✓ Updated post for ${username}: ${newImageUrl}`);
    }

    console.log('\n✅ All post images updated successfully!');
}

main()
    .catch((e) => {
        console.error('Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
