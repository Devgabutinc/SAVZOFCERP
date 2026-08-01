import React, { useState, useEffect } from 'react';
import { 
  X, 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  RotateCcw, 
  Download, 
  ChevronLeft, 
  ChevronRight,
  Maximize2
} from 'lucide-react';

export interface ImageZoomItem {
  url: string;
  title?: string;
}

interface ImageZoomModalProps {
  images: (ImageZoomItem | string)[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const ImageZoomModal: React.FC<ImageZoomModalProps> = ({
  images,
  initialIndex = 0,
  isOpen,
  onClose
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    setCurrentIndex(initialIndex);
    setZoomLevel(1);
    setRotation(0);
  }, [initialIndex, isOpen]);

  // Handle keyboard shortcuts (Esc, Arrow keys)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'ArrowLeft') handlePrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentIndex, images.length]);

  if (!isOpen || !images || images.length === 0) return null;

  const normalizedImages: ImageZoomItem[] = images.map(img => 
    typeof img === 'string' ? { url: img, title: 'Lampiran Gambar / Artwork' } : img
  );

  const currentImg = normalizedImages[currentIndex] || normalizedImages[0];

  const handleNext = () => {
    if (currentIndex < normalizedImages.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setZoomLevel(1);
      setRotation(0);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setZoomLevel(1);
      setRotation(0);
    }
  };

  const handleZoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3.5));
  const handleZoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => {
    setZoomLevel(1);
    setRotation(0);
  };

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = currentImg.url;
    a.download = currentImg.title ? `${currentImg.title.replace(/\s+/g, '_')}.png` : 'gambar_spk.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex flex-col justify-between p-2 sm:p-6 select-none animate-fadeIn">
      
      {/* Floating Guaranteed Mobile Close Button (Always visible at top right) */}
      <button
        onClick={onClose}
        className="fixed top-3 right-3 z-[110] p-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-full shadow-2xl border border-rose-400/80 active:scale-95 transition-transform flex items-center justify-center shrink-0"
        title="Tutup Modal (Esc)"
        aria-label="Tutup Preview Gambar"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-900/90 border border-slate-800 p-2.5 sm:p-3 rounded-2xl shadow-xl z-10 gap-2 pr-12 sm:pr-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-xl shrink-0">
            <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              {currentImg.title || 'Detail Gambar'}
            </h3>
            <p className="text-[10px] sm:text-[11px] text-slate-400 font-mono">
              {currentIndex + 1}/{normalizedImages.length} • Zoom: {Math.round(zoomLevel * 100)}%
            </p>
          </div>
        </div>

        {/* Toolbar Action Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={handleZoomIn}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors shrink-0"
            title="Perbesar (Zoom In)"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors shrink-0"
            title="Perkecil (Zoom Out)"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleRotate}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors shrink-0"
            title="Putar 90 Derajat"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleReset}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors shrink-0"
            title="Reset Zoom & Rotasi"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleDownload}
            className="p-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition-colors shrink-0"
            title="Download Gambar"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="hidden sm:flex p-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition-colors shrink-0 ml-1"
            title="Tutup (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Image View Canvas */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden my-4">
        
        {/* Navigation Previous Button */}
        {normalizedImages.length > 1 && currentIndex > 0 && (
          <button
            onClick={handlePrev}
            className="absolute left-2 sm:left-4 z-20 p-3 rounded-full bg-slate-900/80 border border-slate-700 text-slate-200 hover:bg-amber-500 hover:text-slate-950 hover:border-amber-400 transition-all shadow-xl"
            title="Gambar Sebelumnya"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Center Scalable & Rotatable Image */}
        <div className="w-full h-full flex items-center justify-center p-2 cursor-grab active:cursor-grabbing">
          <img
            src={currentImg.url}
            alt={currentImg.title || 'Zoom view'}
            style={{
              transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
              transition: 'transform 0.2s cubic-bezier(0.1, 0.7, 0.1, 1)'
            }}
            className="max-h-[80vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
          />
        </div>

        {/* Navigation Next Button */}
        {normalizedImages.length > 1 && currentIndex < normalizedImages.length - 1 && (
          <button
            onClick={handleNext}
            className="absolute right-2 sm:right-4 z-20 p-3 rounded-full bg-slate-900/80 border border-slate-700 text-slate-200 hover:bg-amber-500 hover:text-slate-950 hover:border-amber-400 transition-all shadow-xl"
            title="Gambar Selanjutnya"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Footer Instructions */}
      <div className="bg-slate-900/80 border border-slate-800 p-2.5 rounded-2xl text-center text-xs text-slate-400 flex items-center justify-between px-4">
        <span>Gunakan tombol zoom (+) (-) atau keyboard pan/panahkan untuk meninjau rincian artwork & spesifikasi.</span>
        <span className="font-mono text-amber-400 font-bold hidden sm:inline">SAVZ.OFC Image Inspection</span>
      </div>

    </div>
  );
};
