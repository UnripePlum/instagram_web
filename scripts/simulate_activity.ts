import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // 1. Get current user (marksousaweb)
    const currentUser = await prisma.user.findUnique({
        where: { username: 'marksousaweb' }
    });

    if (!currentUser) {
        console.error('User marksousaweb not found');
        return;
    }

    console.log('Current user:', currentUser.username);

    // 2. Get 4 other random users
    const otherUsers = await prisma.user.findMany({
        where: {
            NOT: { id: currentUser.id }
        },
        take: 4
    });

    if (otherUsers.length < 4) {
        console.error('Not enough users to simulate activity');
        return;
    }

    const [user1, user2, user3, user4] = otherUsers;

    // 3. User 1 & 2 Follow currentUser
    console.log(`Simulating follows from ${user1.username} and ${user2.username}...`);

    // Create Follow records
    await prisma.follow.createMany({
        data: [
            { followerId: user1.id, followingId: currentUser.id },
            { followerId: user2.id, followingId: currentUser.id }
        ],
        skipDuplicates: true
    });

    // Create Notification records for Follows
    await prisma.notification.createMany({
        data: [
            {
                type: 'FOLLOW',
                message: `${user1.username} started following you.`,
                userId: currentUser.id,
                actorId: user1.id,
                read: false
            },
            {
                type: 'FOLLOW',
                message: `${user2.username} started following you.`,
                userId: currentUser.id,
                actorId: user2.id,
                read: false
            }
        ]
    });

    // 4. User 3 & 4 Like a post by currentUser
    // Get a post by currentUser
    const post = await prisma.post.findFirst({
        where: { userId: currentUser.id }
    });

    if (!post) {
        console.error('Current user has no posts to like');
    } else {
        console.log(`Simulating likes from ${user3.username} and ${user4.username} on post ${post.id}...`);

        // Create Like records
        await prisma.like.createMany({
            data: [
                { userId: user3.id, postId: post.id },
                { userId: user4.id, postId: post.id }
            ],
            skipDuplicates: true
        });

        // Create Notification records for Likes
        await prisma.notification.createMany({
            data: [
                {
                    type: 'LIKE',
                    message: `${user3.username} liked your photo.`,
                    userId: currentUser.id,
                    actorId: user3.id,
                    postId: post.id,
                    read: false
                },
                {
                    type: 'LIKE',
                    message: `${user4.username} liked your photo.`,
                    userId: currentUser.id,
                    actorId: user4.id,
                    postId: post.id,
                    read: false
                }
            ]
        });
    }

    console.log('Simulation complete!');
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
