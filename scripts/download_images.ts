import fs from 'fs';
import path from 'path';
import https from 'https';

const DOWNLOAD_DIR = path.join(process.cwd(), 'public', 'profiles');
const COUNT = 100;

if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
}

async function downloadImage(url: string, filepath: string): Promise<void> {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            if (res.statusCode === 200) {
                const file = fs.createWriteStream(filepath);
                res.pipe(file);
                file.on('finish', () => {
                    file.close();
                    resolve();
                });
            } else {
                res.resume();
                reject(new Error(`Request Failed With a Status Code: ${res.statusCode}`));
            }
        }).on('error', (err) => {
            reject(err);
        });
    });
}

async function main() {
    console.log(`Downloading ${COUNT} images...`);

    try {
        // Fetch 100 users from randomuser.me
        const response = await fetch(`https://randomuser.me/api/?results=${COUNT}`);
        const data = await response.json();
        const results = data.results;

        for (let i = 0; i < results.length; i++) {
            const imageUrl = results[i].picture.large;
            const filename = `${i + 1}.jpg`;
            const filepath = path.join(DOWNLOAD_DIR, filename);

            console.log(`Downloading ${filename} from ${imageUrl}...`);
            await downloadImage(imageUrl, filepath);
        }

        console.log('All images downloaded successfully!');
    } catch (error) {
        console.error('Error downloading images:', error);
    }
}

main();
