import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const hashedPassword = await bcrypt.hash('pass9999', 10);

    // Create 3 test accounts
    const testAccounts = [
        { username: 'test1000', name: 'Test User 1000', image: '/profiles/default.png', storyImage: '/story_example_1.png' },
        { username: 'test1001', name: 'Test User 1001', image: '/profiles/2.jpg', storyImage: '/story_example_2.png' },
        { username: 'test1002', name: 'Test User 1002', image: '/profiles/3.jpg', storyImage: '/story_dummy.jpg' }
    ];

    for (const account of testAccounts) {
        // Check if user already exists
        let user = await prisma.user.findUnique({
            where: { username: account.username }
        });

        if (user) {
            // Update existing user
            user = await prisma.user.update({
                where: { username: account.username },
                data: {
                    password: hashedPassword,
                    image: account.image,
                    name: account.name
                }
            });
            console.log(`✅ Updated existing user: ${user.username}`);
        } else {
            // Create new user
            user = await prisma.user.create({
                data: {
                    username: account.username,
                    name: account.name,
                    image: account.image,
                    password: hashedPassword
                }
            });
            console.log(`✅ Created new user: ${user.username}`);
        }

        // Delete existing stories for this user (to avoid duplicates)
        await prisma.story.deleteMany({
            where: { userId: user.id }
        });

        // Create a story for this user
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24); // Stories expire in 24 hours

        const story = await prisma.story.create({
            data: {
                image: account.storyImage,
                userId: user.id,
                expiresAt: expiresAt
            }
        });
        console.log(`   📸 Created story for ${user.username}`);
    }

    console.log('\n✨ All test accounts and stories created successfully!');
    console.log('Username/Password: test1000/pass9999, test1001/pass9999, test1002/pass9999');
}

main()
    .catch(e => {
        console.error('❌ Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });