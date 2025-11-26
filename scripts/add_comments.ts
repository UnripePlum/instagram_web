import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // Find a post
    const post = await prisma.post.findFirst();
    if (!post) {
        console.log('No posts found');
        return;
    }

    // Find a user to be the commenter
    const user = await prisma.user.findFirst();
    if (!user) {
        console.log('No users found');
        return;
    }

    console.log(`Adding comments to post ${post.id} by user ${user.username}`);

    for (let i = 0; i < 5; i++) {
        await prisma.comment.create({
            data: {
                text: `Test comment ${i + 1}`,
                postId: post.id,
                userId: user.id
            }
        });
    }

    console.log('Added 5 comments.');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
