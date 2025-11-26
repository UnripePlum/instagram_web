import { PrismaClient } from '@prisma/client';
import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    // Clear existing data
    await prisma.like.deleteMany();
    await prisma.comment.deleteMany();
    await prisma.post.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.user.deleteMany();

    const password = await bcrypt.hash('password', 10);

    // Create 100 Users
    const users = [];
    for (let i = 0; i < 100; i++) {
        const user = await prisma.user.create({
            data: {
                username: faker.internet.username(),
                name: faker.person.fullName(),
                image: `/profiles/${i + 1}.jpg`, // Use local image path
                password: password,
            },
        });
        users.push(user);
    }

    // Create Posts for some users
    for (const user of users) {
        if (Math.random() > 0.5) { // 50% chance to create a post
            await prisma.post.create({
                data: {
                    text: faker.lorem.sentence(),
                    img: faker.image.urlLoremFlickr({ category: 'nature' }),
                    userId: user.id,
                    comments: {
                        create: [
                            {
                                text: faker.lorem.sentence(),
                                userId: users[Math.floor(Math.random() * users.length)].id,
                            },
                        ],
                    },
                    likes: {
                        create: [
                            {
                                userId: users[Math.floor(Math.random() * users.length)].id,
                            },
                        ],
                    },
                },
            });
        }
    }

    // Create Follows
    for (const user of users) {
        // Follow 5 random users
        for (let i = 0; i < 5; i++) {
            const randomUser = users[Math.floor(Math.random() * users.length)];
            if (randomUser.id !== user.id) {
                try {
                    await prisma.follow.create({
                        data: {
                            followerId: user.id,
                            followingId: randomUser.id,
                        },
                    });
                } catch (e) {
                    // Ignore unique constraint violations (already following)
                }
            }
        }
    }

    // 4. Create Stories for followed users
    console.log('Creating stories...');

    const mainUser = users[0];

    // Get IDs of users that the main user follows
    const following = await prisma.follow.findMany({
        where: { followerId: mainUser.id },
        select: { followingId: true }
    });
    const followingIds = following.map(f => f.followingId);

    const followedUsers = await prisma.user.findMany({
        where: {
            id: {
                in: followingIds
            }
        }
    });

    for (const user of followedUsers) {
        // Create a recent story (within 24h)
        await prisma.story.create({
            data: {
                userId: user.id,
                image: faker.image.url(),
                createdAt: new Date(), // Now
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h from now
            }
        });

        // Create an old story (older than 24h)
        await prisma.story.create({
            data: {
                userId: user.id,
                image: faker.image.url(),
                createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000), // 25h ago
                expiresAt: new Date(Date.now() - 1 * 60 * 60 * 1000) // Expired 1h ago
            }
        });
    }

    console.log('Seeding finished.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
