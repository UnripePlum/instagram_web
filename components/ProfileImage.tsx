interface ProfileImageProps {
    src?: string | null;
    alt: string;
    size?: number;
    className?: string;
}

export default function ProfileImage({ src, alt, size = 32, className = '' }: ProfileImageProps) {
    const validSrc = src && src !== '/profiles/default.png' && src !== '';

    if (!validSrc) {
        // Default profile icon SVG
        return (
            <div
                className={className}
                style={{
                    width: size,
                    height: size,
                    borderRadius: '50%',
                    backgroundColor: '#dbdbdb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                }}
            >
                <svg
                    width={size * 0.6}
                    height={size * 0.6}
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <circle cx="12" cy="8" r="4" fill="#8e8e8e"/>
                    <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="#8e8e8e" strokeWidth="2" fill="#8e8e8e"/>
                </svg>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            className={className}
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                objectFit: 'cover',
                flexShrink: 0
            }}
            onError={(e) => {
                // If image fails to load, replace with icon
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const icon = document.createElement('div');
                icon.style.cssText = `
                    width: ${size}px;
                    height: ${size}px;
                    border-radius: 50%;
                    background-color: #dbdbdb;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                `;
                icon.innerHTML = `
                    <svg width="${size * 0.6}" height="${size * 0.6}" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="8" r="4" fill="#8e8e8e"/>
                        <path d="M4 20c0-4.418 3.582-8 8-8s8 3.582 8 8" stroke="#8e8e8e" stroke-width="2" fill="#8e8e8e"/>
                    </svg>
                `;
                target.parentNode?.replaceChild(icon, target);
            }}
        />
    );
}
