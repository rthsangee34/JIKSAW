/**
 * Utility functions for Jigsaw Pro
 */
const Utils = {
    /**
     * Resizes and compresses an image to a maximum dimension
     * @param {string|File} source - Source image
     * @param {number} maxDim - Maximum width/height
     * @returns {Promise<HTMLCanvasElement>}
     */
    processImage: (source, maxDim = 800) => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                // Simple crop to square
                const size = Math.min(width, height);
                const xOffset = (width - size) / 2;
                const yOffset = (height - size) / 2;

                canvas.width = maxDim;
                canvas.height = maxDim;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, xOffset, yOffset, size, size, 0, 0, maxDim, maxDim);
                resolve(canvas);
            };
            img.onerror = reject;
            
            if (source instanceof File) {
                const reader = new FileReader();
                reader.onload = e => img.src = e.target.result;
                reader.readAsDataURL(source);
            } else {
                // Only use anonymous if it's a remote URL to avoid CORS issues on local files
                if (source.startsWith('http')) {
                    img.crossOrigin = "anonymous";
                }
                img.src = source;
            }
        });
    },

    /**
     * Slices a canvas into jigsaw pieces
     */
    sliceImage: (canvas, rows, cols) => {
        const pieces = [];
        const pieceWidth = canvas.width / cols;
        const pieceHeight = canvas.height / rows;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const pieceCanvas = document.createElement('canvas');
                pieceCanvas.width = pieceWidth;
                pieceCanvas.height = pieceHeight;
                const ctx = pieceCanvas.getContext('2d');
                
                ctx.drawImage(
                    canvas,
                    c * pieceWidth, r * pieceHeight, pieceWidth, pieceHeight,
                    0, 0, pieceWidth, pieceHeight
                );

                pieces.push({
                    id: `${r}-${c}`,
                    r, c,
                    correctX: c * pieceWidth,
                    correctY: r * pieceHeight,
                    dataUrl: pieceCanvas.toDataURL(),
                    width: pieceWidth,
                    height: pieceHeight
                });
            }
        }
        return pieces;
    },

    /**
     * Timer formatter
     */
    formatTime: (seconds) => {
        const remainingSecs = Math.max(0, seconds);
        const mins = Math.floor(remainingSecs / 60);
        const secs = remainingSecs % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
};
