import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const username = 'dm_test_user';
    const password = 'password123';

    console.log(`Updating password for ${username}...`);

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.update({
        where: { username },
        data: { password: hashedPassword }
    });

    console.log(`Password updated to bcrypt hash for ${username}`);
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
