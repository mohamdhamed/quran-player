import { memo, useState, useRef, useEffect } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import PropTypes from 'prop-types';

/**
 * مكون التحكم بالصوت
 * يدعم الماوس، اللمس، والكيبورد (focus + ArrowUp/ArrowDown) وإمكانية الوصول الكاملة.
 */
function VolumeControl({
    volume,
    isMuted,
    onVolumeChange,
    onToggleMute
}) {
    const [showVolume, setShowVolume] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!showVolume) return;
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setShowVolume(false);
            }
        };
        document.addEventListener('pointerdown', handleOutside);
        return () => document.removeEventListener('pointerdown', handleOutside);
    }, [showVolume]);

    const updateVolumeFromClientY = (slider, clientY) => {
        const rect = slider.getBoundingClientRect();
        const y = rect.bottom - clientY;
        const newVolume = Math.max(0, Math.min(1, y / rect.height));
        onVolumeChange(newVolume);
    };

    const handleVolumePointerDown = (e) => {
        const slider = e.currentTarget;
        updateVolumeFromClientY(slider, e.clientY);

        const handleMove = (moveEvent) => {
            updateVolumeFromClientY(slider, moveEvent.clientY);
        };

        const handleUp = () => {
            document.removeEventListener('pointermove', handleMove);
            document.removeEventListener('pointerup', handleUp);
        };

        document.addEventListener('pointermove', handleMove);
        document.addEventListener('pointerup', handleUp);
    };

    const handleSliderKeyDown = (e) => {
        const step = 0.05;
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onVolumeChange(Math.min(1, Math.round((volume + step) * 100) / 100));
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onVolumeChange(Math.max(0, Math.round((volume - step) * 100) / 100));
        } else if (e.key === 'Home') {
            e.preventDefault();
            onVolumeChange(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            onVolumeChange(1);
        } else if (e.key === 'Escape') {
            setShowVolume(false);
        }
    };

    const handleBlur = (e) => {
        if (!containerRef.current?.contains(e.relatedTarget)) {
            setShowVolume(false);
        }
    };

    const percent = Math.round(volume * 100);

    return (
        <div
            ref={containerRef}
            className="relative group/volume"
            onMouseEnter={() => setShowVolume(true)}
            onMouseLeave={() => setShowVolume(false)}
            onFocus={() => setShowVolume(true)}
            onBlur={handleBlur}
        >
            {/* Volume Button */}
            <button
                type="button"
                onClick={onToggleMute}
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-surface-overlay rounded-xl transition-colors"
                title={isMuted ? 'إلغاء الكتم' : `الصوت: ${percent}%`}
                aria-label={isMuted ? 'إلغاء الكتم' : `مستوى الصوت ${percent} بالمئة`}
                aria-expanded={showVolume}
            >
                {isMuted || volume === 0 ? (
                    <VolumeX size={18} className="text-red-400 transition-colors" />
                ) : (
                    <Volume2 size={18} className="text-content-secondary group-hover/volume:text-accent transition-colors" />
                )}
            </button>

            {/* Volume Popup — متاح بالماوس والتركيز بالكيبورد واللمس */}
            {showVolume && (
                <div
                    className="absolute bottom-full left-1/2 -translate-x-1/2 pb-2"
                    style={{ zIndex: 100 }}
                >
                    <div className="bg-surface-raised rounded-xl p-3 shadow-2xl border border-gray-700/70">
                        <div className="flex flex-col items-center gap-2.5 w-9">
                            <div className="flex items-center justify-center w-8 h-7 bg-accent/15 rounded-lg border border-accent/30">
                                <span className="text-xs font-bold text-accent">{percent}</span>
                            </div>

                            <div
                                role="slider"
                                tabIndex={0}
                                aria-label="التحكم في مستوى الصوت"
                                aria-orientation="vertical"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={percent}
                                onKeyDown={handleSliderKeyDown}
                                onPointerDown={handleVolumePointerDown}
                                className="relative h-24 w-6 flex items-center justify-center cursor-pointer touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full"
                            >
                                <div className="relative h-full w-1.5 bg-gray-700/70 rounded-full overflow-hidden">
                                    <div
                                        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-accent to-accent-hover rounded-full pointer-events-none"
                                        style={{ height: `${percent}%` }}
                                    />
                                </div>
                                <div
                                    className="absolute left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg pointer-events-none ring-2 ring-accent/40"
                                    style={{ bottom: `calc(${percent}% - 7px)` }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

VolumeControl.propTypes = {
    volume: PropTypes.number.isRequired,
    isMuted: PropTypes.bool.isRequired,
    onVolumeChange: PropTypes.func.isRequired,
    onToggleMute: PropTypes.func.isRequired
};

export default memo(VolumeControl);
