import type { NextApiRequest, NextApiResponse } from 'next';
import { IncomingForm, File } from 'formidable';
import fs from 'fs';
import path from 'path';

export const config = {
    api: {
        bodyParser: false,
    },
};

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST']);
        return res.status(405).end(`Method ${req.method} Not Allowed`);
    }

    try {
        const form = new IncomingForm({
            uploadDir: path.join(process.cwd(), 'public', 'posts'),
            keepExtensions: true,
            maxFileSize: 10 * 1024 * 1024, // 10MB
        });

        // Ensure upload directory exists
        const uploadDir = path.join(process.cwd(), 'public', 'posts');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const [fields, files] = await new Promise<[any, any]>((resolve, reject) => {
            form.parse(req, (err, fields, files) => {
                if (err) reject(err);
                resolve([fields, files]);
            });
        });

        const file = Array.isArray(files.file) ? files.file[0] : files.file;

        if (!file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        // Generate unique filename
        const timestamp = Date.now();
        const ext = path.extname(file.originalFilename || '');
        const filename = `post_${timestamp}${ext}`;
        const newPath = path.join(uploadDir, filename);

        // Move file to final location
        fs.renameSync(file.filepath, newPath);

        // Return relative URL
        const imageUrl = `/posts/${filename}`;

        return res.status(200).json({ imageUrl });
    } catch (error: any) {
        console.error('Upload error:', error);
        return res.status(500).json({ error: 'Failed to upload file' });
    }
}
