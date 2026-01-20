import { Server as NetServer } from 'http';
import { NextApiRequest } from 'next';
import { Server as ServerIO } from 'socket.io';
import { NextApiResponse } from 'next';

export type NextApiResponseServerIO = NextApiResponse & {
    socket: any & {
        server: NetServer & {
            io: ServerIO;
        };
    };
};

export const config = {
    api: {
        bodyParser: false,
    },
};

const ioHandler = (req: NextApiRequest, res: NextApiResponseServerIO) => {
    if (!res.socket.server.io) {
        const path = '/api/socket/io';
        const httpServer: NetServer = res.socket.server as any;
        const io = new ServerIO(httpServer, {
            path: path,
            addTrailingSlash: false,
            cors: {
                origin: '*',
                methods: ['GET', 'POST']
            },
            pingTimeout: 60000,
            pingInterval: 25000,
            transports: ['websocket', 'polling'],
        });

        io.on('connection', (socket) => {
            console.log('Socket connected:', socket.id);

            socket.on('join_room', (roomId: string) => {
                socket.join(roomId);
                console.log(`Socket ${socket.id} joined room ${roomId}`);
            });

            socket.on('send_message', (message: any) => {
                console.log('📤 Server received send_message:', message);
                console.log('📡 Broadcasting to room:', message.roomId);
                // Broadcast to everyone in the room INCLUDING sender (for simplicity in optimistic UI confirmation)
                // Or exclude sender if frontend handles optimistic UI perfectly.
                // For now, broadcast to room.
                io.to(message.roomId).emit('receive_message', message);
                console.log('✅ Message broadcasted');
            });

            socket.on('typing', (data: { roomId: string, username: string, isTyping: boolean }) => {
                socket.to(data.roomId).emit('typing_status', data);
            });

            socket.on('disconnect', () => {
                console.log('Socket disconnected:', socket.id);
            });
        });

        res.socket.server.io = io;
    }
    res.end();
};

export default ioHandler;
