/**
 * Core Game Logic for Jigsaw Pro
 */
class JigsawGame {
    constructor() {
        this.board = document.getElementById('puzzle-board');
        this.timerEl = document.getElementById('timer');
        this.movesEl = document.getElementById('moves');
        this.previewImg = document.getElementById('preview-img');
        this.boardSize = 600; // Default pixel size
        
        // --- Cloudflare Backend Configuration ---
        // Change this URL to your deployed Cloudflare Worker URL
        this.BACKEND_URL = ""; 
        // -----------------------------------------
        
        this.state = {
            pieces: [],
            gridSize: 3,
            currentImage: 'assets/nature.png',
            moves: 0,
            seconds: 0,
            timerInterval: null,
            isGameActive: false,
            snappedCount: 0,
            autoCompress: true
        };

        this.initEventListeners();
        this.loadLeaderboard();
        this.updateBoardResponsive();
        
        // Start with initial selection
        document.getElementById('modal-select').classList.add('active');
    }

    updateBoardResponsive() {
        const width = window.innerWidth;
        if (width < 768) {
            this.boardSize = 350;
        } else {
            this.boardSize = 600;
        }
        this.board.style.width = this.boardSize + 'px';
        this.board.style.height = this.boardSize + 'px';
    }

    initEventListeners() {
        // Theme toggle
        document.getElementById('theme-toggle').onclick = () => {
            document.body.classList.toggle('light-theme');
            document.body.classList.toggle('dark-theme');
        };

        // Modal triggers
        document.getElementById('select-image-btn').onclick = () => this.showModal('modal-select');
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.onclick = (e) => e.target.closest('.modal').classList.remove('active');
        });

        // Image Selection
        document.querySelectorAll('.image-option[data-src]').forEach(opt => {
            opt.onclick = (e) => {
                const target = e.currentTarget;
                this.state.currentImage = target.dataset.src;
                this.startNewGame();
                this.hideModal('modal-select');
            };
        });

        // Difficulty selection
        document.querySelectorAll('.diff-opt').forEach(opt => {
            opt.onclick = () => {
                document.querySelectorAll('.diff-opt').forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                this.state.gridSize = parseInt(opt.dataset.level);
            };
        });

        // File upload
        document.getElementById('image-upload').onchange = async (e) => {
            if (e.target.files && e.target.files[0]) {
                const file = e.target.files[0];
                this.state.currentImage = file;
                this.startNewGame();
                this.hideModal('modal-select');
            }
        };

        // Controls
        document.getElementById('shuffle-btn').onclick = () => this.shufflePieces();
        document.getElementById('restart-btn').onclick = () => this.startNewGame();
        document.getElementById('preview-toggle').onclick = () => {
            const overlay = document.getElementById('preview-overlay');
            overlay.classList.toggle('hidden');
            document.getElementById('preview-toggle').textContent = overlay.classList.contains('hidden') ? 'Show Preview' : 'Hide Preview';
        };

        document.getElementById('hint-btn').onclick = () => this.showHint();
        
        document.getElementById('play-again-btn').onclick = () => {
            this.hideModal('modal-win');
            this.showModal('modal-select');
        };

        document.getElementById('leaderboard-btn').onclick = () => this.showLeaderboard();
        document.getElementById('view-leaderboard-btn').onclick = () => {
            this.hideModal('modal-win');
            this.showLeaderboard();
        };

        // Leaderboard tabs
        document.querySelectorAll('.leaderboard-tabs button').forEach(btn => {
            btn.onclick = () => {
                document.querySelectorAll('.leaderboard-tabs button').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderLeaderboardList(parseInt(btn.dataset.diff));
            };
        });

        window.onresize = () => this.updateBoardResponsive();
    }

    async startNewGame() {
        try {
            this.resetStats();
            this.board.innerHTML = '<div class="loading">Loading Puzzle...</div>';
            
            const canvas = await Utils.processImage(this.state.currentImage, this.boardSize);
            this.previewImg.src = canvas.toDataURL();
            
            const piecesData = Utils.sliceImage(canvas, this.state.gridSize, this.state.gridSize);
            this.state.pieces = piecesData.map(data => this.createPieceElement(data));
            
            this.board.innerHTML = '';
            this.renderPieces();
            setTimeout(() => this.shufflePieces(), 500); // Small delay for visual effect
            this.startTimer();
            this.state.isGameActive = true;
        } catch (error) {
            console.error("Game Start Error:", error);
            this.board.innerHTML = `<div class="error-msg">Failed to load puzzle: ${error.message}</div>`;
        }
    }

    createPieceElement(data) {
        const el = document.createElement('div');
        el.className = 'puzzle-piece';
        el.style.width = data.width + 'px';
        el.style.height = data.height + 'px';
        el.style.backgroundImage = `url(${data.dataUrl})`;
        el.dataset.id = data.id;
        el.dataset.correctX = data.correctX;
        el.dataset.correctY = data.correctY;
        
        // Pointer events for drag and drop
        el.onpointerdown = (e) => this.onDragStart(e, el);
        
        return el;
    }

    renderPieces() {
        this.state.pieces.forEach(p => this.board.appendChild(p));
    }

    shufflePieces() {
        if (!this.state.pieces || this.state.pieces.length === 0) return;
        
        gameAudio.playShuffle();
        this.state.snappedCount = 0;
        this.state.pieces.forEach(p => {
            p.classList.remove('snapped');
            const randomX = Math.random() * (this.boardSize - parseInt(p.style.width));
            const randomY = Math.random() * (this.boardSize - parseInt(p.style.height));
            
            p.style.transition = 'all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            p.style.left = randomX + 'px';
            p.style.top = randomY + 'px';
            p.style.pointerEvents = 'auto';

            setTimeout(() => {
                p.style.transition = '';
            }, 500);
        });
    }

    onDragStart(e, el) {
        if (el.classList.contains('snapped')) return;
        
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        
        const startX = e.clientX;
        const startY = e.clientY;
        const initialLeft = parseFloat(el.style.left);
        const initialTop = parseFloat(el.style.top);

        el.onpointermove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;
            el.style.left = (initialLeft + dx) + 'px';
            el.style.top = (initialTop + dy) + 'px';
        };

        el.onpointerup = () => {
            el.releasePointerCapture(e.pointerId);
            el.classList.remove('dragging');
            el.onpointermove = null;
            el.onpointerup = null;
            
            this.state.moves++;
            this.movesEl.textContent = this.state.moves;
            this.checkSnap(el);
        };
    }

    checkSnap(el) {
        const currentX = parseFloat(el.style.left);
        const currentY = parseFloat(el.style.top);
        const correctX = parseFloat(el.dataset.correctX);
        const correctY = parseFloat(el.dataset.correctY);

        const distance = Math.sqrt(Math.pow(currentX - correctX, 2) + Math.pow(currentY - correctY, 2));
        
        // Snap threshold: 20px
        if (distance < 30) {
            el.style.left = correctX + 'px';
            el.style.top = correctY + 'px';
            el.classList.add('snapped');
            el.style.pointerEvents = 'none';
            gameAudio.playSnap();
            this.state.snappedCount++;
            
            if (this.state.snappedCount === this.state.pieces.length) {
                this.handleWin();
            }
        }
    }

    showHint() {
        const unsnapped = this.state.pieces.filter(p => !p.classList.contains('snapped'));
        if (unsnapped.length === 0) return;
        
        const target = unsnapped[Math.floor(Math.random() * unsnapped.length)];
        const originalLeft = target.style.left;
        const originalTop = target.style.top;
        
        target.style.transition = 'all 0.5s ease';
        target.style.left = target.dataset.correctX + 'px';
        target.style.top = target.dataset.correctY + 'px';
        target.style.boxShadow = '0 0 20px #6366f1';
        
        setTimeout(() => {
            target.style.left = originalLeft;
            target.style.top = originalTop;
            target.style.boxShadow = 'none';
            setTimeout(() => target.style.transition = '', 500);
        }, 1500);
    }

    startTimer() {
        this.stopTimer();
        this.state.seconds = 60; // Set to 1 minute
        this.timerEl.textContent = Utils.formatTime(this.state.seconds);
        this.timerEl.classList.remove('warning');
        
        this.state.timerInterval = setInterval(() => {
            this.state.seconds--;
            this.timerEl.textContent = Utils.formatTime(this.state.seconds);
            
            if (this.state.seconds <= 10) {
                this.timerEl.classList.add('warning');
            }
            
            if (this.state.seconds <= 0) {
                this.handleLoss();
            }
        }, 1000);
    }

    handleLoss() {
        this.stopTimer();
        alert("Time is up! Try again.");
        this.startNewGame();
    }

    stopTimer() {
        if (this.state.timerInterval) clearInterval(this.state.timerInterval);
    }

    resetStats() {
        this.stopTimer();
        this.state.moves = 0;
        this.state.seconds = 60;
        this.movesEl.textContent = '0';
        this.timerEl.textContent = '01:00';
        this.timerEl.classList.remove('warning');
    }

    handleWin() {
        this.stopTimer();
        gameAudio.playWin();
        document.getElementById('final-time').textContent = Utils.formatTime(this.state.seconds);
        document.getElementById('final-moves').textContent = this.state.moves;
        this.saveScore();
        this.showModal('modal-win');
    }

    async saveScore() {
        const diff = this.state.gridSize;
        const name = prompt("You solved it! Enter your name for the leaderboard:", "Anonymous") || "Anonymous";
        
        // Save to local storage (Fallback)
        const scores = JSON.parse(localStorage.getItem('jigsaw_scores') || '{}');
        if (!scores[diff]) scores[diff] = [];
        scores[diff].push({
            name,
            time: 60 - this.state.seconds, // Time taken
            moves: this.state.moves,
            date: new Date().toLocaleDateString()
        });
        scores[diff].sort((a,b) => a.time - b.time || a.moves - b.moves);
        scores[diff] = scores[diff].slice(0, 5);
        localStorage.setItem('jigsaw_scores', JSON.stringify(scores));

        // Save to Cloudflare Backend
        if (this.BACKEND_URL) {
            try {
                await fetch(`${this.BACKEND_URL}/submit-score`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        diff,
                        name,
                        time: 60 - this.state.seconds,
                        moves: this.state.moves
                    })
                });
            } catch (e) {
                console.warn("Backend submission failed. Scoring locally only.");
            }
        }
    }

    loadLeaderboard() {
        // Just ensures the entry exists in storage
        if (!localStorage.getItem('jigsaw_scores')) {
            localStorage.setItem('jigsaw_scores', JSON.stringify({}));
        }
    }

    async showLeaderboard() {
        this.showModal('modal-leaderboard');
        const activeTab = document.querySelector('.leaderboard-tabs button.active');
        await this.renderLeaderboardList(parseInt(activeTab.dataset.diff));
    }

    async renderLeaderboardList(diff) {
        let list = [];
        
        // Fetch from Cloudflare if available
        if (this.BACKEND_URL) {
            try {
                const res = await fetch(`${this.BACKEND_URL}/leaderboard?diff=${diff}`);
                list = await res.json();
            } catch (e) {
                console.warn("Backend fetch failed. Using local storage.");
            }
        }

        // Fallback to local storage if list is empty or backend failed
        if (list.length === 0) {
            const scores = JSON.parse(localStorage.getItem('jigsaw_scores') || '{}');
            list = scores[diff] || [];
        }
        
        const container = document.getElementById('leaderboard-list');
        
        if (list.length === 0) {
            container.innerHTML = '<p class="empty-msg">No records yet. Be the first!</p>';
            return;
        }

        container.innerHTML = list.map((score, i) => `
            <div class="leaderboard-item">
                <span class="rank">#${i + 1}</span>
                <span class="name">${score.name || 'Anonymous'}</span>
                <span class="time">${Utils.formatTime(score.time)}</span>
                <span class="moves">${score.moves} moves</span>
            </div>
        `).join('');
    }

    showModal(id) {
        document.getElementById(id).classList.add('active');
    }

    hideModal(id) {
        document.getElementById(id).classList.remove('active');
    }
}

// Initialize the game
window.onload = () => {
    new JigsawGame();
};
