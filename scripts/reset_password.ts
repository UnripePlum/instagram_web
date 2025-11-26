import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const password = await bcrypt.hash('password123', 10);

    const users = ['Shanna.Kiehn14', 'Jovany.Wisoky'];

    for (const username of users) {
        await prisma.user.update({
            where: { username },
            data: { password }
        });
        console.log(`Updated password for ${username}`);
    }
}

main()
    .catch(e => console.error(e))
    .finally(async () => {
        await prisma.$disconnect();
    });
