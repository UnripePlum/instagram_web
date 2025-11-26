export interface Post {
    id: string;
    user: string;
    userImage: string;
    img: string;
    images?: string[]; // Optional for carousel
    likes: Array<{ user: { username: string } }>;
    likedBy?: string; // Optional, added for UI convenience
    text: string;
    comments: Array<{ user: string; text: string; createdAt: string }>;
}