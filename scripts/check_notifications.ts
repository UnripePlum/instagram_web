import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    const users = await prisma.user.findMany({
        where: { username: { in: ['Shanna.Kiehn14', 'Jovany.Wisoky'] } }
    });

    const shanna = users.find(u => u.username === 'Shanna.Kiehn14');
    const jovany = users.find(u => u.username === 'Jovany.Wisoky');

    if (!shanna || !jovany) {
        console.log('Users not found');
        return;
    }

    console.log('Shanna ID:', shanna.id);
    console.log('Jovany ID:', jovany.id);

    // Check Follow Shanna -> Jovany
    const follow1 = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId: shanna.id,
                followingId: jovany.id
            }
        }
    });
    console.log('Follow record (Shanna -> Jovany):', follow1 ? 'EXISTS' : 'MISSING');

    // Check Follow Jovany -> Shanna (Follow Back)
    const follow2 = await prisma.follow.findUnique({
        where: {
            followerId_followingId: {
                followerId: jovany.id,
                followingId: shanna.id
            }
        }
    });
    console.log('Follow record (Jovany -> Shanna):', follow2 ? 'EXISTS' : 'MISSING');
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
