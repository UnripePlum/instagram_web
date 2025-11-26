import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function updateProfileImages() {
    try {
        // Find all users with /profiles/1.jpg
        const usersToUpdate = await prisma.user.findMany({
            where: {
                image: '/profiles/1.jpg'
            },
            select: {
                id: true,
                username: true,
                image: true
            }
        });

        console.log(`Found ${usersToUpdate.length} users with /profiles/1.jpg`);

        if (usersToUpdate.length === 0) {
            console.log('No users to update.');
            return;
        }

        // Update all users
        const result = await prisma.user.updateMany({
            where: {
                image: '/profiles/1.jpg'
            },
            data: {
                image: '/profiles/default.png'
            }
        });

        console.log(`Successfully updated ${result.count} users to /profiles/default.png`);

        // Verify the update
        const updatedUsers = await prisma.user.findMany({
            where: {
                id: {
                    in: usersToUpdate.map(u => u.id)
                }
            },
            select: {
                username: true,
                image: true
            }
        });

        console.log('\nUpdated users:');
        updatedUsers.forEach(user => {
            console.log(`  - ${user.username}: ${user.image}`);
        });

    } catch (error) {
        console.error('Error updating profile images:', error);
    } finally {
        await prisma.$disconnect();
    }
}

updateProfileImages();
