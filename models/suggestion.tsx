export class Suggestion {
    name: string;
    id: string;
    img: string;
    isFollowed?: boolean;

    constructor(name: string, id: string, img: string) {
        this.name = name;
        this.id = id;
        this.img = img;
    }
}