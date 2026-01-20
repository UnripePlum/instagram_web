import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { faker } from '@faker-js/faker';

const prisma = new PrismaClient();

async function main() {
    console.log('Creating 5 fake accounts with posts...\n');

    const fakeAccounts = [
        { username: 'travel_explorer', name: 'Alex Johnson', bio: 'Travel enthusiast 🌍', profileImg: 'https://picsum.photos/seed/travel1/200/200', postImg: 'https://picsum.photos/seed/travel2/800/800' },
        { username: 'foodie_life', name: 'Sarah Chen', bio: 'Food blogger 🍕', profileImg: 'https://picsum.photos/seed/food1/200/200', postImg: 'https://picsum.photos/seed/food2/800/800' },
        { username: 'fitness_guru', name: 'Mike Rodriguez', bio: 'Fitness coach 💪', profileImg: 'https://picsum.photos/seed/fitness1/200/200', postImg: 'https://picsum.photos/seed/fitness2/800/800' },
        { username: 'art_lover', name: 'Emma Williams', bio: 'Digital artist 🎨', profileImg: 'https://picsum.photos/seed/art1/200/200', postImg: 'https://picsum.photos/seed/art2/800/800' },
        { username: 'tech_geek', name: 'David Kim', bio: 'Tech reviewer 💻', profileImg: 'https://picsum.photos/seed/tech1/200/200', postImg: 'https://picsum.photos/seed/tech2/800/800' }
    ];

    const defaultPassword = await bcrypt.hash('password123', 10);

    for (const account of fakeAccounts) {
        console.log(`Creating user: ${account.username}...`);

        // Create user
        const user = await prisma.user.upsert({
            where: { username: account.username },
            update: {
                image: account.profileImg
            },
            create: {
                username: account.username,
                name: account.name,
                email: `${account.username}@example.com`,
                password: defaultPassword,
                image: account.profileImg
            }
        });

        console.log(`✓ User created: ${user.username} (${user.id})`);

        // Check if post already exists
        const existingPost = await prisma.post.findFirst({
            where: { userId: user.id }
        });

        if (!existingPost) {
            // Create a post for this user
            const postText = faker.lorem.sentence();
            const post = await prisma.post.create({
                data: {
                    userId: user.id,
                    text: postText,
                    img: account.postImg,
                    images: [account.postImg]
                }
            });

            console.log(`✓ Post created for ${user.username}: "${postText}"\n`);
        } else {
            console.log(`✓ Post already exists for ${user.username}\n`);
        }
    }

    console.log('\n✅ All accounts and posts created successfully!');
    console.log('\nAccount credentials:');
    console.log('Username: travel_explorer, foodie_life, fitness_guru, art_lover, tech_geek');
    console.log('Password: password123');
}

main()
    .catch((e) => {
        console.error('Error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
