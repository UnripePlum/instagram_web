import React, { useState, useRef } from 'react';
import Cropper from 'react-easy-crop';
import getCroppedImg from '@/utils/canvasUtils';
import styles from '@/styles/CreatePostModal.module.css';

type Step = 'upload' | 'crop' | 'filter' | 'share';

interface CreatePostModalProps {
    onClose: () => void;
    onPostCreated?: () => void;
}

const FILTERS = [
    { name: 'Normal', value: 'none', style: {} },
    { name: 'Aden', value: 'aden', style: { filter: 'contrast(0.9) brightness(1.2) saturate(0.85) hue-rotate(-20deg)' } },
    { name: 'Clarendon', value: 'clarendon', style: { filter: 'contrast(1.2) saturate(1.35)' } },
    { name: 'Crema', value: 'crema', style: { filter: 'sepia(0.5) contrast(1.25) brightness(1.15) saturate(0.9) hue-rotate(-2deg)' } },
    { name: 'Gingham', value: 'gingham', style: { filter: 'brightness(1.05) hue-rotate(-10deg)' } },
    { name: 'Juno', value: 'juno', style: { filter: 'sepia(0.35) contrast(1.15) brightness(1.15) saturate(1.8)' } },
    { name: 'Lark', value: 'lark', style: { filter: 'sepia(0.25) contrast(1.2) brightness(1.3) saturate(1.25)' } },
    { name: 'Ludwig', value: 'ludwig', style: { filter: 'sepia(0.25) contrast(1.05) brightness(1.05) saturate(2)' } },
    { name: 'Moon', value: 'moon', style: { filter: 'grayscale(1) contrast(1.1) brightness(1.1)' } },
    { name: 'Reyes', value: 'reyes', style: { filter: 'sepia(0.75) contrast(0.75) brightness(1.25) saturate(1.4)' } },
    { name: 'Slumber', value: 'slumber', style: { filter: 'sepia(0.35) contrast(1.25) saturate(1.25)' } },
];

export default function CreatePostModal({ onClose, onPostCreated }: CreatePostModalProps) {
    const [currentStep, setCurrentStep] = useState<Step>('upload');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [selectedFilter, setSelectedFilter] = useState<string>('none');
    const [caption, setCaption] = useState<string>('');
    const [isUploading, setIsUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    // Crop state
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
    const [minZoom, setMinZoom] = useState(1);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            processFile(file);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) {
            processFile(file);
        }
    };

    const processFile = (file: File) => {
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onload = (e) => {
            setImagePreview(e.target?.result as string);
            setCurrentStep('crop');
        };
        reader.readAsDataURL(file);
    };

    const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    };

    const onMediaLoaded = (mediaSize: { width: number; height: number }) => {
        // Default to contain (zoom = 1)
        setZoom(1);
        setMinZoom(1);
    };

    const handleNext = async () => {
        if (currentStep === 'crop') {
            try {
                const croppedImage = await getCroppedImg(imagePreview, croppedAreaPixels);
                if (croppedImage) {
                    setImagePreview(croppedImage);
                    // Convert blob URL to File object for upload
                    const response = await fetch(croppedImage);
                    const blob = await response.blob();
                    const file = new File([blob], "cropped_image.jpg", { type: "image/jpeg" });
                    setSelectedFile(file);
                }
                setCurrentStep('filter');
            } catch (e) {
                console.error(e);
            }
        } else if (currentStep === 'filter') {
            setCurrentStep('share');
        }
    };

    const handleBack = () => {
        if (currentStep === 'filter') {
            setCurrentStep('crop');
        } else if (currentStep === 'crop') {
            setCurrentStep('upload');
            setSelectedFile(null);
            setImagePreview('');
        } else if (currentStep === 'share') {
            setCurrentStep('filter');
        }
    };

    const handleShare = async () => {
        if (!selectedFile) return;

        setIsUploading(true);
        try {
            // Get current user
            const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
            if (!currentUser.id) {
                alert('Please log in to create a post');
                return;
            }

            // Upload image
            const formData = new FormData();
            formData.append('file', selectedFile);
            formData.append('filter', selectedFilter);

            const uploadRes = await fetch('/api/posts/upload', {
                method: 'POST',
                body: formData,
            });

            if (!uploadRes.ok) throw new Error('Failed to upload image');

            const { imageUrl } = await uploadRes.json();

            // Create post
            const createRes = await fetch('/api/posts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: currentUser.id,
                    img: imageUrl,
                    images: [imageUrl],
                    text: caption,
                }),
            });

            if (!createRes.ok) throw new Error('Failed to create post');

            // Success
            onPostCreated?.();
            onClose();
        } catch (error) {
            console.error('Error creating post:', error);
            alert('Failed to create post. Please try again.');
        } finally {
            setIsUploading(false);
        }
    };

    const getStepTitle = () => {
        switch (currentStep) {
            case 'upload': return '새 게시물 만들기';
            case 'crop': return '자르기';
            case 'filter': return '편집';
            case 'share': return '새 게시물 만들기';
        }
    };

    const selectedFilterStyle = FILTERS.find(f => f.value === selectedFilter)?.style || {};

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className={styles.header}>
                    {currentStep !== 'upload' && (
                        <button className={styles.backButton} onClick={handleBack}>
                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#000">
                                <path d="m313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z" />
                            </svg>
                        </button>
                    )}
                    <h2 className={styles.title}>{getStepTitle()}</h2>
                    {currentStep !== 'upload' && currentStep !== 'share' && (
                        <button className={styles.nextButton} onClick={handleNext}>다음</button>
                    )}
                    {currentStep === 'share' && (
                        <button
                            className={styles.shareButton}
                            onClick={handleShare}
                            disabled={isUploading}
                        >
                            {isUploading ? '업로드 중...' : '공유하기'}
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className={styles.content}>
                    {currentStep === 'upload' && (
                        <div
                            className={`${styles.uploadStep} ${isDragging ? styles.dragging : ''}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                        >
                            <div className={styles.uploadIcon}>
                                <svg xmlns="http://www.w3.org/2000/svg" height="96px" viewBox="0 -960 960 960" width="96px" fill="#262626">
                                    <path d="M200-120q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h360v80H200v560h560v-360h80v360q0 33-23.5 56.5T760-120H200Zm480-480v-80h-80v-80h80v-80h80v80h80v80h-80v80h-80ZM240-280h480L570-480 450-320l-90-120-120 160Zm-40-480v560-560Z" />
                                </svg>
                            </div>
                            <p className={styles.uploadText}>사진과 동영상을 여기에 끌어다 놓으세요</p>
                            <button className={styles.uploadButton} onClick={() => fileInputRef.current?.click()}>
                                컴퓨터에서 선택
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleFileSelect}
                                style={{ display: 'none' }}
                            />
                        </div>
                    )}

                    {currentStep === 'crop' && (
                        <div className={styles.cropStep}>
                            <div className={styles.cropperContainer}>
                                <Cropper
                                    image={imagePreview}
                                    crop={crop}
                                    zoom={zoom}
                                    minZoom={minZoom}
                                    maxZoom={minZoom * 3}
                                    aspect={1}
                                    onCropChange={setCrop}
                                    onCropComplete={onCropComplete}
                                    onZoomChange={setZoom}
                                    onMediaLoaded={onMediaLoaded}
                                    showGrid={true}
                                    style={{ containerStyle: { width: '100%', height: '100%' } }}
                                />
                            </div>
                            <div className={styles.cropControls}>
                                <div className={styles.zoomControl}>
                                    <input
                                        type="range"
                                        value={zoom}
                                        min={minZoom}
                                        max={minZoom * 3}
                                        step={0.1}
                                        aria-labelledby="Zoom"
                                        onChange={(e) => setZoom(Number(e.target.value))}
                                        className={styles.zoomSlider}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {currentStep === 'filter' && (
                        <div className={styles.filterStep}>
                            <div className={styles.imageContainer}>
                                <img
                                    src={imagePreview}
                                    alt="Preview"
                                    className={styles.previewImage}
                                    style={selectedFilterStyle}
                                />
                            </div>
                            <div className={styles.filterGrid}>
                                {FILTERS.map(filter => (
                                    <div
                                        key={filter.value}
                                        className={`${styles.filterItem} ${selectedFilter === filter.value ? styles.active : ''}`}
                                        onClick={() => setSelectedFilter(filter.value)}
                                    >
                                        <img
                                            src={imagePreview}
                                            alt={filter.name}
                                            className={styles.filterPreview}
                                            style={filter.style}
                                        />
                                        <span className={styles.filterName}>{filter.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {currentStep === 'share' && (
                        <div className={styles.shareStep}>
                            <div className={styles.shareLayout}>
                                <div className={styles.imagePreviewContainer}>
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className={styles.finalPreview}
                                        style={selectedFilterStyle}
                                    />
                                </div>
                                <div className={styles.shareForm}>
                                    <div className={styles.userInfo}>
                                        <img
                                            src={JSON.parse(localStorage.getItem('user') || '{}').image || '/profiles/default.png'}
                                            alt="profile"
                                            className={styles.userImage}
                                        />
                                        <span className={styles.username}>
                                            {JSON.parse(localStorage.getItem('user') || '{}').username || 'user'}
                                        </span>
                                    </div>
                                    <textarea
                                        className={styles.captionInput}
                                        placeholder="문구를 입력하세요..."
                                        value={caption}
                                        onChange={(e) => setCaption(e.target.value)}
                                        maxLength={2200}
                                    />
                                    <div className={styles.characterCount}>{caption.length}/2200</div>
                                    <div className={styles.shareOptions}>
                                        <div className={styles.shareOption}>
                                            <span>위치 추가</span>
                                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#8e8e8e">
                                                <path d="M480-480q33 0 56.5-23.5T560-560q0-33-23.5-56.5T480-640q-33 0-56.5 23.5T400-560q0 33 23.5 56.5T480-480Zm0 294q122-112 181-203.5T720-552q0-109-69.5-178.5T480-800q-101 0-170.5 69.5T240-552q0 71 59 162.5T480-186Zm0 106Q319-217 239.5-334.5T160-552q0-150 96.5-239T480-880q127 0 223.5 89T800-552q0 100-79.5 217.5T480-80Zm0-480Z" />
                                            </svg>
                                        </div>
                                        <div className={styles.shareOption}>
                                            <span>공동 작업자 추가</span>
                                            <svg xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#8e8e8e">
                                                <path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
