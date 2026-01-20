import { createImage, default as getCroppedImg } from './canvasUtils';

describe('canvasUtils', () => {
    // Save original implementations
    const originalImage = global.Image;
    const originalCreateElement = document.createElement;

    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterAll(() => {
        // Restore original implementations
        global.Image = originalImage;
        document.createElement = originalCreateElement;
    });

    describe('createImage', () => {
        it('should resolve with the loaded image', async () => {
            const mockImage = {} as any;

            // Mock global Image constructor
            global.Image = jest.fn(() => {
                const img = {
                    addEventListener: jest.fn((event, callback) => {
                        if (event === 'load') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    setAttribute: jest.fn(),
                    src: '',
                };
                mockImage.instance = img;
                return img;
            }) as any;

            const promise = createImage('valid-url');
            await expect(promise).resolves.toBeDefined();
        });

        it('should reject with an error if image fails to load', async () => {
            // Mock global Image constructor to simulate error
            global.Image = jest.fn(() => {
                const img = {
                    addEventListener: jest.fn((event, callback) => {
                        if (event === 'error') {
                            setTimeout(() => callback(new Error('Load error')), 0);
                        }
                    }),
                    setAttribute: jest.fn(),
                    src: '',
                };
                return img;
            }) as any;

            const promise = createImage('invalid-url');
            await expect(promise).rejects.toThrow('Load error');
        });
    });

    describe('getCroppedImg', () => {
        let mockContext: any;
        let mockCanvas: any;
        let createObjectURLSpy: any;

        beforeEach(() => {
            // Mock URL.createObjectURL
            if (global.URL.createObjectURL) {
                createObjectURLSpy = jest.spyOn(global.URL, 'createObjectURL').mockImplementation(() => 'blob:url');
            } else {
                 // In case it's not defined in the environment
                 global.URL.createObjectURL = jest.fn(() => 'blob:url');
            }

            // Mock Canvas Context
            mockContext = {
                translate: jest.fn(),
                rotate: jest.fn(),
                scale: jest.fn(),
                drawImage: jest.fn(),
                getImageData: jest.fn(() => ({ data: [] })),
                putImageData: jest.fn(),
            };

            // Mock Canvas
            mockCanvas = {
                getContext: jest.fn(() => mockContext),
                toBlob: jest.fn((callback) => callback(new Blob(['test'], { type: 'image/jpeg' }))),
                width: 0,
                height: 0,
            };

            // Mock document.createElement
            jest.spyOn(document, 'createElement').mockImplementation((tagName) => {
                if (tagName === 'canvas') {
                    return mockCanvas;
                }
                return originalCreateElement.call(document, tagName);
            });

            // Mock Image for getCroppedImg (it calls createImage internally)
            global.Image = jest.fn(() => {
                const img = {
                    addEventListener: jest.fn((event, callback) => {
                        if (event === 'load') {
                            setTimeout(() => callback(), 0);
                        }
                    }),
                    setAttribute: jest.fn(),
                    src: '',
                    width: 100,
                    height: 100,
                };
                return img;
            }) as any;
        });

        afterEach(() => {
            jest.restoreAllMocks();
            if (createObjectURLSpy) {
                createObjectURLSpy.mockRestore();
            }
        });

        it('should return a cropped image URL on success', async () => {
            const result = await getCroppedImg(
                'valid-url',
                { x: 0, y: 0, width: 50, height: 50 },
                0
            );
            expect(result).toBe('blob:url');
            expect(mockContext.drawImage).toHaveBeenCalled();
            expect(mockContext.putImageData).toHaveBeenCalled();
        });

        it('should return null if canvas context cannot be obtained', async () => {
            mockCanvas.getContext.mockReturnValue(null);

            const result = await getCroppedImg(
                'valid-url',
                { x: 0, y: 0, width: 50, height: 50 },
                0
            );

            expect(result).toBeNull();
        });

        it('should reject if createImage fails', async () => {
            // Mock Image to fail
             global.Image = jest.fn(() => {
                const img = {
                    addEventListener: jest.fn((event, callback) => {
                        if (event === 'error') {
                            setTimeout(() => callback(new Error('Load error')), 0);
                        }
                    }),
                    setAttribute: jest.fn(),
                    src: '',
                };
                return img;
            }) as any;

            await expect(getCroppedImg(
                'invalid-url',
                { x: 0, y: 0, width: 50, height: 50 },
                0
            )).rejects.toThrow('Load error');
        });

        it('should reject if canvas.toBlob fails (returns null)', async () => {
             // Mock toBlob to return null (e.g. empty canvas)
             mockCanvas.toBlob = jest.fn((callback) => callback(null));

             await expect(getCroppedImg(
                'valid-url',
                { x: 0, y: 0, width: 50, height: 50 },
                0
            )).rejects.toThrow('Canvas is empty');
        });
    });
});
