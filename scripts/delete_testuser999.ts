import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const username = 'testuser999';
    console.log(`Deleting user: ${username}...`);

    const user = await prisma.user.findUnique({ where: { username } });

    if (!user) {
        console.log('User not found.');
        return;
    }

    // Delete related data first (cascade usually handles this, but being explicit is safer)
    // Prisma cascade delete should handle relations if configured, but let's rely on cascade for now
    // or delete explicitly if needed.
    // Given the schema, we might need to delete messages/rooms/posts etc.
    // But let's try deleting the user directly first.

    try {
        // 1. Delete Follows (both as follower and following)
        await prisma.follow.deleteMany({
            where: {
                OR: [
                    { followerId: user.id },
                    { followingId: user.id }
                ]
            }
        });

        // 2. Delete Likes
        await prisma.like.deleteMany({ where: { userId: user.id } });

        // 3. Delete Comments
        await prisma.comment.deleteMany({ where: { userId: user.id } });

        // 4. Delete Messages (sent by user)
        await prisma.message.deleteMany({ where: { senderId: user.id } });

        // 5. Delete ChatRooms (where user is a participant - this is tricky with implicit m-n, 
        // but explicit ChatRoom model has users relation. 
        // We need to disconnect or delete rooms. Let's delete rooms where this user is present if possible,
        // or just let cascade handle it if we delete the user? 
        // Actually, implicit m-n might be hard to clean up manually without raw query or finding all rooms.
        // Let's try deleting messages first, then rooms if they become empty?
        // Simpler: Delete all rooms this user is part of.
        const userRooms = await prisma.chatRoom.findMany({
            where: { users: { some: { id: user.id } } }
        });
        for (const room of userRooms) {
            // Delete all messages in these rooms first
            await prisma.message.deleteMany({ where: { roomId: room.id } });
            await prisma.chatRoom.delete({ where: { id: room.id } });
        }

        // 6. Delete Posts (and their related likes/comments/notifications)
        // First delete notifications related to user's posts
        const userPosts = await prisma.post.findMany({ where: { userId: user.id } });
        for (const post of userPosts) {
            await prisma.like.deleteMany({ where: { postId: post.id } });
            await prisma.comment.deleteMany({ where: { postId: post.id } });
            await prisma.notification.deleteMany({ where: { postId: post.id } });
            await prisma.post.delete({ where: { id: post.id } });
        }

        // 7. Delete Stories
        await prisma.story.deleteMany({ where: { userId: user.id } });

        // 8. Delete Notifications (received and sent)
        await prisma.notification.deleteMany({
            where: {
                OR: [
                    { userId: user.id },
                    { actorId: user.id }
                ]
            }
        });

        // Finally delete user
        await prisma.user.delete({
            where: { id: user.id }
        });
        console.log(`Successfully deleted user: ${username} and all related data.`);
    } catch (error) {
        console.error('Failed to delete user:', error);
    }
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
