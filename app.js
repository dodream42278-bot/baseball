// === Game State ===
let digitCount = 3;
let maxAttempts = 9;
let answer = [];
let currentAttempt = 0;
let isGameOver = false;
let isSoundEnabled = localStorage.getItem('baseball_sound_enabled') !== 'false';
let currentGuess = [];

// === Statistics state ===
let stats = {
    gamesPlayed: 0,
    gamesWon: 0,
    bestScore3: null,
    bestScore4: null
};

// === DOM Elements Caching ===
const elements = {
    startScreen: document.getElementById('startScreen'),
    playScreen: document.getElementById('playScreen'),
    gameOverOverlay: document.getElementById('gameOverOverlay'),
    rulesModal: document.getElementById('rulesModal'),
    
    mode3Btn: document.getElementById('mode3Btn'),
    mode4Btn: document.getElementById('mode4Btn'),
    startGameBtn: document.getElementById('startGameBtn'),
    howToPlayBtn: document.getElementById('howToPlayBtn'),
    homeBtn: document.getElementById('homeBtn'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    
    statsGames: document.getElementById('statsGames'),
    statsWinRate: document.getElementById('statsWinRate'),
    statsBest3: document.getElementById('statsBest3'),
    statsBest4: document.getElementById('statsBest4'),
    
    gameTitle: document.getElementById('gameTitle'),
    activeModeBadge: document.getElementById('activeModeBadge'),
    attemptsBadge: document.getElementById('attemptsBadge'),
    attemptsLeft: document.getElementById('attemptsLeft'),
    historyArea: document.getElementById('historyArea'),
    inputSlots: document.getElementById('inputSlots'),
    
    resultIcon: document.getElementById('resultIcon'),
    resultTitle: document.getElementById('resultTitle'),
    resultDesc: document.getElementById('resultDesc'),
    answerReveal: document.getElementById('answerReveal'),
    restartBtn: document.getElementById('restartBtn'),
    overlayHomeBtn: document.getElementById('overlayHomeBtn'),
    
    closeRulesBtn: document.getElementById('closeRulesBtn'),
    rulesConfirmBtn: document.getElementById('rulesConfirmBtn'),
    toast: document.getElementById('toast'),
    
    canvas: document.getElementById('confettiCanvas'),
    keySubmit: document.getElementById('keySubmit'),
    keypadKeys: document.querySelectorAll('.key-btn[data-key]')
};

// === Audio System (Web Audio API Synthesizer) ===
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Button Click feedback sound
function playClickSound() {
    if (!isSoundEnabled) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, audioCtx.currentTime);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.06);
}

// Strike (High, crisp ping)
function playStrikeSound(strikeCount) {
    if (!isSoundEnabled) return;
    initAudio();
    for (let i = 0; i < strikeCount; i++) {
        setTimeout(() => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(750 + (i * 250), audioCtx.currentTime); 
            
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.03); 
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25); 
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.25);
        }, i * 140);
    }
}

// Ball (Dull knock/thup)
function playBallSound(ballCount, delayStart = 0) {
    if (!isSoundEnabled) return;
    initAudio();
    for (let i = 0; i < ballCount; i++) {
        setTimeout(() => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(140, audioCtx.currentTime); 
            
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.35, audioCtx.currentTime + 0.01); 
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08); 
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        }, delayStart + (i * 140));
    }
}

// Out (Buzzer/Slide down)
function playOutSound() {
    if (!isSoundEnabled) return;
    initAudio();
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(90, audioCtx.currentTime + 0.45);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.18, audioCtx.currentTime + 0.04);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
}

// Victory Arpeggio (Home Run!)
function playWinSound() {
    if (!isSoundEnabled) return;
    initAudio();
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51]; 
    notes.forEach((freq, i) => {
        setTimeout(() => {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + 0.05);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start();
            osc.stop(audioCtx.currentTime + 0.55);
        }, i * 90);
    });
}

// Defeat sound
function playLoseSound() {
    if (!isSoundEnabled) return;
    initAudio();
    const duration = 0.7;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + duration);
    
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// === Confetti Particle Engine ===
const ctx = elements.canvas.getContext('2d');
let particles = [];
let confettiAnimationId;
let isConfettiActive = false;
let confettiTimer;

function resizeCanvas() {
    elements.canvas.width = window.innerWidth;
    elements.canvas.height = window.innerHeight;
}

class ConfettiParticle {
    constructor(fromTop = false) {
        this.x = Math.random() * elements.canvas.width;
        this.y = fromTop ? -10 : Math.random() * elements.canvas.height - elements.canvas.height;
        this.size = Math.random() * 8 + 4;
        this.speedX = Math.random() * 3 - 1.5;
        this.speedY = Math.random() * 4 + 2;
        this.color = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#22d3ee', '#ec4899'][Math.floor(Math.random() * 6)];
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 6 - 3;
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * Math.PI / 180);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.rotation += this.rotationSpeed;
        return this.y < elements.canvas.height + 10;
    }
}

function startConfetti() {
    resizeCanvas();
    isConfettiActive = true;
    particles = [];
    
    // Spawn initial bunch
    for(let i = 0; i < 60; i++) {
        particles.push(new ConfettiParticle(false));
    }
    
    clearTimeout(confettiTimer);
    confettiTimer = setTimeout(() => {
        isConfettiActive = false;
    }, 4500); // Stop spawning after 4.5s
    
    cancelAnimationFrame(confettiAnimationId);
    animateConfettiLoop();
}

function animateConfettiLoop() {
    ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    
    if (isConfettiActive && particles.length < 150) {
        particles.push(new ConfettiParticle(true));
    }
    
    particles = particles.filter(p => {
        p.draw();
        return p.update();
    });
    
    if (particles.length > 0) {
        confettiAnimationId = requestAnimationFrame(animateConfettiLoop);
    } else {
        ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
    }
}

function stopConfetti() {
    isConfettiActive = false;
    clearTimeout(confettiTimer);
    cancelAnimationFrame(confettiAnimationId);
    ctx.clearRect(0, 0, elements.canvas.width, elements.canvas.height);
}

// === Toast Notification ===
let toastTimeout;
function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 2500);
}

// === Screen Navigation ===
function showScreen(screen) {
    elements.startScreen.classList.remove('active');
    elements.playScreen.classList.remove('active');
    
    if (screen === 'start') {
        elements.startScreen.classList.add('active');
        stopConfetti();
        loadStats();
    } else if (screen === 'play') {
        elements.playScreen.classList.add('active');
    }
}

// === Stats Database (Local Storage) ===
function loadStats() {
    const saved = localStorage.getItem('baseball_game_stats');
    if (saved) {
        try {
            stats = { ...stats, ...JSON.parse(saved) };
        } catch (e) {
            console.error('Stats load failure, using defaults', e);
        }
    }
    updateStatsDashboard();
}

function saveStats() {
    localStorage.setItem('baseball_game_stats', JSON.stringify(stats));
    updateStatsDashboard();
}

function updateStatsDashboard() {
    elements.statsGames.textContent = stats.gamesPlayed;
    const rate = stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
    elements.statsWinRate.textContent = rate + '%';
    elements.statsBest3.textContent = stats.bestScore3 ? stats.bestScore3 + '회' : '--';
    elements.statsBest4.textContent = stats.bestScore4 ? stats.bestScore4 + '회' : '--';
}

// === Sound Toggle Helper ===
function updateSoundBtnUI() {
    elements.soundToggleBtn.textContent = isSoundEnabled ? '🔊' : '🔇';
    elements.soundToggleBtn.setAttribute('title', isSoundEnabled ? '소리 끄기' : '소리 켜기');
    elements.soundToggleBtn.setAttribute('aria-label', isSoundEnabled ? '소리 끄기' : '소리 켜기');
}

// === Game Core Logic ===
function generateAnswer() {
    answer = [];
    while (answer.length < digitCount) {
        const digit = Math.floor(Math.random() * 10).toString();
        if (!answer.includes(digit)) {
            answer.push(digit);
        }
    }
    // console.log("Cheat Sheet Answer:", answer.join('')); // For developer testing
}

function initGame() {
    generateAnswer();
    currentAttempt = 0;
    isGameOver = false;
    currentGuess = [];
    
    // UI resets
    elements.historyArea.innerHTML = `
        <div class="history-empty">
            <p>숫자를 조합하여 확인을 누르세요.</p>
            <p class="hint-text">스트라이크(S)와 볼(B) 판정 힌트가 주어집니다.</p>
        </div>
    `;
    elements.gameOverOverlay.classList.remove('active');
    
    // Set labels based on difficulty
    elements.gameTitle.textContent = `숫자야구 (${digitCount}자리)`;
    elements.activeModeBadge.textContent = `${digitCount}자리 모드`;
    
    updateAttemptsUI();
    renderSlots();
    updateSubmitBtnState();
}

function updateAttemptsUI() {
    const left = Math.max(0, maxAttempts - currentAttempt);
    elements.attemptsLeft.textContent = left;
    
    // Danger flashing when only 2 opportunities remain
    if (left <= 2) {
        elements.attemptsBadge.classList.add('danger');
    } else {
        elements.attemptsBadge.classList.remove('danger');
    }
}

function renderSlots() {
    elements.inputSlots.innerHTML = '';
    for (let i = 0; i < digitCount; i++) {
        const slot = document.createElement('div');
        slot.className = 'input-slot';
        
        // Show digit or active placeholder cursor
        if (i < currentGuess.length) {
            slot.textContent = currentGuess[i];
            slot.classList.add('filled');
        } else if (i === currentGuess.length && !isGameOver) {
            slot.classList.add('active');
        }
        elements.inputSlots.appendChild(slot);
    }
}

function updateSubmitBtnState() {
    if (currentGuess.length === digitCount) {
        elements.keySubmit.classList.add('ready');
    } else {
        elements.keySubmit.classList.remove('ready');
    }
}

// Keypad Actions
function handleDigitInput(digit) {
    if (isGameOver) return;
    
    if (currentGuess.length >= digitCount) {
        showToast(`최대 ${digitCount}자리만 입력 가능합니다.`);
        return;
    }
    
    if (currentGuess.includes(digit)) {
        showToast('중복되지 않는 숫자를 선택하세요.');
        triggerSlotsShake();
        return;
    }
    
    playClickSound();
    currentGuess.push(digit);
    renderSlots();
    updateSubmitBtnState();
}

function handleDeleteInput() {
    if (isGameOver) return;
    if (currentGuess.length === 0) return;
    
    playClickSound();
    currentGuess.pop();
    renderSlots();
    updateSubmitBtnState();
}

function triggerSlotsShake() {
    elements.inputSlots.classList.remove('shake');
    void elements.inputSlots.offsetWidth; // Reflow reset animation
    elements.inputSlots.classList.add('shake');
}

function handleSubmitInput() {
    if (isGameOver) return;
    
    if (currentGuess.length !== digitCount) {
        showToast(`숫자 ${digitCount}자리를 완성해 주세요.`);
        triggerSlotsShake();
        return;
    }
    
    // Remove empty log hint if it's the first attempt
    const emptyLog = elements.historyArea.querySelector('.history-empty');
    if (emptyLog) {
        emptyLog.remove();
    }
    
    // Game Logic evaluation
    let strikes = 0;
    let balls = 0;
    
    for (let i = 0; i < digitCount; i++) {
        if (currentGuess[i] === answer[i]) {
            strikes++;
        } else if (answer.includes(currentGuess[i])) {
            balls++;
        }
    }
    
    currentAttempt++;
    
    // Add result to history log
    appendHistoryItem(currentGuess.join(''), strikes, balls);
    
    // Clear current guess buffer
    currentGuess = [];
    renderSlots();
    updateAttemptsUI();
    updateSubmitBtnState();
    
    // Evaluate game outcome
    if (strikes === digitCount) {
        playWinSound();
        startConfetti();
        endGame(true);
    } else {
        if (strikes === 0 && balls === 0) {
            playOutSound();
        } else {
            let delay = 0;
            if (strikes > 0) {
                playStrikeSound(strikes);
                delay = strikes * 140;
            }
            if (balls > 0) {
                playBallSound(balls, delay);
            }
        }
        
        if (currentAttempt >= maxAttempts) {
            playLoseSound();
            endGame(false);
        }
    }
}

function appendHistoryItem(guess, strikes, balls) {
    const card = document.createElement('div');
    card.className = 'history-item';
    
    let resultHTML = '';
    if (strikes === 0 && balls === 0) {
        resultHTML = `<span class="badge badge-o">OUT</span>`;
    } else {
        if (strikes > 0) resultHTML += `<span class="badge badge-s">${strikes}S</span>`;
        if (balls > 0) resultHTML += `<span class="badge badge-b">${balls}B</span>`;
    }
    
    card.innerHTML = `
        <div class="history-left">
            <span class="try-count">#${currentAttempt}</span>
            <span class="guess-number">${guess}</span>
        </div>
        <div class="result-badges">
            ${resultHTML}
        </div>
    `;
    
    elements.historyArea.appendChild(card);
    elements.historyArea.scrollTop = elements.historyArea.scrollHeight;
}

function endGame(isWin) {
    isGameOver = true;
    renderSlots(); // Render showing all slots locked
    
    // Update Stats Database
    stats.gamesPlayed++;
    if (isWin) {
        stats.gamesWon++;
        if (digitCount === 3) {
            if (stats.bestScore3 === null || currentAttempt < stats.bestScore3) {
                stats.bestScore3 = currentAttempt;
            }
        } else {
            if (stats.bestScore4 === null || currentAttempt < stats.bestScore4) {
                stats.bestScore4 = currentAttempt;
            }
        }
    }
    saveStats();
    
    // Configure overlay card
    elements.answerReveal.textContent = answer.join('');
    
    if (isWin) {
        elements.resultIcon.textContent = '🏆';
        elements.resultTitle.textContent = '홈런! ⚾';
        elements.resultTitle.style.color = 'var(--strike-color)';
        elements.resultDesc.innerHTML = `대단합니다! <br>정답을 <b>${currentAttempt}번</b>만에 찾아내어 홈런을 쳤습니다.`;
    } else {
        elements.resultIcon.textContent = '😢';
        elements.resultTitle.textContent = '아웃! 💔';
        elements.resultTitle.style.color = 'var(--out-color)';
        elements.resultDesc.innerHTML = `아쉽게도 기회를 모두 소진했습니다.<br>비밀의 숫자는 <strong>${answer.join('')}</strong>이었습니다.`;
    }
    
    // Display Modal with animation delay
    setTimeout(() => {
        elements.gameOverOverlay.classList.add('active');
    }, 800);
}

// === Keypad highlighting binding ===
function highlightKey(key) {
    let btn;
    if (key === 'delete') {
        btn = document.getElementById('keyDelete');
    } else if (key === 'submit') {
        btn = document.getElementById('keySubmit');
    } else {
        btn = document.querySelector(`.key-btn[data-key="${key}"]`);
    }
    
    if (btn) {
        btn.classList.add('pressed');
        setTimeout(() => btn.classList.remove('pressed'), 120);
    }
}

// === Attach Event Listeners ===
function setupEventListeners() {
    // Mode selectors
    elements.mode3Btn.addEventListener('click', () => {
        playClickSound();
        digitCount = 3;
        maxAttempts = 9;
        elements.mode3Btn.classList.add('active');
        elements.mode4Btn.classList.remove('active');
    });
    
    elements.mode4Btn.addEventListener('click', () => {
        playClickSound();
        digitCount = 4;
        maxAttempts = 12;
        elements.mode4Btn.classList.add('active');
        elements.mode3Btn.classList.remove('active');
    });
    
    // Screen triggers
    elements.startGameBtn.addEventListener('click', () => {
        playClickSound();
        initGame();
        showScreen('play');
    });
    
    elements.homeBtn.addEventListener('click', () => {
        playClickSound();
        showScreen('start');
    });
    
    elements.restartBtn.addEventListener('click', () => {
        playClickSound();
        initGame();
        elements.gameOverOverlay.classList.remove('active');
    });
    
    elements.overlayHomeBtn.addEventListener('click', () => {
        playClickSound();
        showScreen('start');
    });
    
    // Sound switch click
    elements.soundToggleBtn.addEventListener('click', () => {
        isSoundEnabled = !isSoundEnabled;
        localStorage.setItem('baseball_sound_enabled', isSoundEnabled);
        updateSoundBtnUI();
        if (isSoundEnabled) {
            initAudio();
            playClickSound();
        }
    });
    
    // Rule Modal popups
    elements.howToPlayBtn.addEventListener('click', () => {
        playClickSound();
        elements.rulesModal.classList.add('active');
    });
    
    elements.closeRulesBtn.addEventListener('click', () => {
        playClickSound();
        elements.rulesModal.classList.remove('active');
    });
    
    elements.rulesConfirmBtn.addEventListener('click', () => {
        playClickSound();
        elements.rulesModal.classList.remove('active');
    });
    
    elements.rulesModal.addEventListener('click', (e) => {
        if (e.target === elements.rulesModal) {
            elements.rulesModal.classList.remove('active');
        }
    });
    
    // Virtual Keypad Button click binds
    elements.keypadKeys.forEach(btn => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-key');
            if (key === 'delete') {
                handleDeleteInput();
            } else if (key === 'submit') {
                handleSubmitInput();
            } else {
                handleDigitInput(key);
            }
        });
    });
    
    // Keyboard events binding
    window.addEventListener('keydown', (e) => {
        // Ignore if focus is in text areas or overlay screens are off-play
        if (elements.rulesModal.classList.contains('active') || 
            elements.startScreen.classList.contains('active')) {
            return;
        }
        
        // Disable keyboard events when overlays are active
        if (elements.gameOverOverlay.classList.contains('active')) {
            if (e.key === 'Enter') {
                e.preventDefault();
                elements.restartBtn.click();
            }
            return;
        }
        
        if (e.key >= '0' && e.key <= '9') {
            e.preventDefault();
            handleDigitInput(e.key);
            highlightKey(e.key);
        } else if (e.key === 'Backspace') {
            e.preventDefault();
            handleDeleteInput();
            highlightKey('delete');
        } else if (e.key === 'Enter') {
            e.preventDefault();
            handleSubmitInput();
            highlightKey('submit');
        }
    });
    
    // Window Resize logic
    window.addEventListener('resize', resizeCanvas);
}

// === Initial Load ===
window.onload = () => {
    loadStats();
    updateSoundBtnUI();
    setupEventListeners();
    resizeCanvas();
};
