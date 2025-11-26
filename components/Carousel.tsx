import React, { useState } from 'react';

interface CarouselProps {
    images: string[];
    aspectRatio?: string; // e.g., "1/1", "4/5"
    onDoubleClick?: () => void;
}

const Carousel: React.FC<CarouselProps> = ({ images, aspectRatio = "1/1", onDoubleClick }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [imageLoadingStates, setImageLoadingStates] = useState<{ [key: number]: boolean }>({});

    const nextSlide = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (currentIndex < images.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    const prevSlide = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    return (
        <div style={{ position: 'relative', width: '100%', paddingBottom: '100%', overflow: 'hidden' }}>
            {/* Image Container */}
            <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                display: 'flex',
                transform: `translateX(-${currentIndex * 100}%)`,
                transition: 'transform 0.3s ease-in-out'
            }}
                onDoubleClick={onDoubleClick}
            >
                {images.map((img, index) => (
                    <div key={index} style={{ minWidth: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#efefef', position: 'relative' }}>
                        {imageLoadingStates[index] !== false && (
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                background: 'linear-gradient(90deg, #efefef 0%, #f5f5f5 20%, #efefef 40%, #efefef 100%)',
                                backgroundSize: '200% 100%',
                                animation: 'shimmer 1.5s infinite'
                            }} />
                        )}
                        <img
                            src={img}
                            alt={`Slide ${index}`}
                            style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                opacity: imageLoadingStates[index] === false ? 1 : 0,
                                transition: 'opacity 0.2s'
                            }}
                            onLoad={() => setImageLoadingStates(prev => ({ ...prev, [index]: false }))}
                        />
                    </div>
                ))}
            </div>

            {/* Navigation Arrows */}
            {currentIndex > 0 && (
                <button
                    onClick={prevSlide}
                    style={{
                        position: 'absolute',
                        top: '50%',
                        left: '10px',
                        transform: 'translateY(-50%)',
                        backgroundColor: 'rgba(255, 255, 255, 0.7)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '30px',
                        height: '30px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" height="20px" viewBox="0 -960 960 960" width="20px" fill="#262626"><path d="M560-240 320-480l240-240 56 56-184 184 184 184-56 56Z" /></svg>
                </button>
            )}
            {currentIndex < images.length - 1 && (
                <button
                    onClick={nextSlide}
                    style={{
                        position: 'absolute',
                        top: '50%',
                        right: '10px',
                        transform: 'translateY(-50%)',
                        backgroundColor: 'rgba(255, 255, 255, 0.7)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '30px',
                        height: '30px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 10
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" height="20px" viewBox="0 -960 960 960" width="20px" fill="#262626"><path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z" /></svg>
                </button>
            )}

            {/* Dots Indicator */}
            <div style={{
                position: 'absolute',
                bottom: '15px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '5px',
                zIndex: 10
            }}>
                {images.map((_, index) => (
                    <div
                        key={index}
                        style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: index === currentIndex ? '#0095f6' : 'rgba(255, 255, 255, 0.5)',
                            transition: 'background-color 0.2s'
                        }}
                    />
                ))}
            </div>

            {/* Multiple Images Icon (Top Right) */}
            <div style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                zIndex: 10
            }}>
                <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#ffffff" style={{ filter: 'drop-shadow(0px 0px 2px rgba(0,0,0,0.5))' }}>
                    <path d="M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm0-80h640v-480H160v480Zm80-80h480v-320H240v320Zm-80 80v-480 480Z" />
                </svg>
            </div>
            <style jsx>{`
                @keyframes shimmer {
                    0% {
                        background-position: -200% 0;
                    }
                    100% {
                        background-position: 200% 0;
                    }
                }
            `}</style>
        </div>
    );
};

export default Carousel;

