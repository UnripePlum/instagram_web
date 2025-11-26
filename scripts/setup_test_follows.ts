import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    // Get test999 user
    const test999 = await prisma.user.findUnique({
        where: { username: 'test999' }
    });

    if (!test999) {
        console.error('❌ test999 user not found');
        process.exit(1);
    }

    // Get test1000, test1001, test1002 users
    const testUsers = await prisma.user.findMany({
        where: {
            username: {
                in: ['test1000', 'test1001', 'test1002']
            }
        }
    });

    if (testUsers.length === 0) {
        console.error('❌ No test users found to follow');
        process.exit(1);
    }

    // Make test999 follow all test users
    for (const user of testUsers) {
        // Check if already following
        const existingFollow = await prisma.follow.findFirst({
            where: {
                followerId: test999.id,
                followingId: user.id
            }
        });

        if (!existingFollow) {
            await prisma.follow.create({
                data: {
                    followerId: test999.id,
                    followingId: user.id
                }
            });
            console.log(`✅ test999 is now following ${user.username}`);
        } else {
            console.log(`ℹ️  test999 is already following ${user.username}`);
        }
    }

    console.log('\n✨ Follow setup complete!');
}

main()
    .catch(e => {
        console.error('❌ Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
