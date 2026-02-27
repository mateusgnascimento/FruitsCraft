document.addEventListener('DOMContentLoaded', () => {
    const gameBoard = document.getElementById('game-board');
    const hud = document.getElementById('hud');
    const scoreElement = document.getElementById('score');
    const livesElement = document.getElementById('lives');
    const coinsElement = document.getElementById('coins-hud');
    const storeCoinsElement = document.getElementById('store-coins');
    const highScoreElement = document.getElementById('high-score');
    const comboContainer = document.getElementById('combo-container');
    const comboElement = document.getElementById('combo');
    const multiplierContainer = document.getElementById('multiplier-container');
    const flashOverlay = document.getElementById('flash-overlay');
    const effectsContainer = document.getElementById('effects-container');
    
    // Novo Cursor Customizado
    const customPointer = document.getElementById('custom-pointer');
    
    // Menus
    const gameOverlay = document.getElementById('game-overlay');
    const pauseMenu = document.getElementById('pause-menu');
    const storeMenu = document.getElementById('store-menu');
    
    // Botões
    const startButton = document.getElementById('start-button');
    const btnResume = document.getElementById('btn-resume');
    const btnMainMenu = document.getElementById('btn-main-menu');
    const btnOpenStorePause = document.getElementById('btn-open-store-pause');
    const btnOpenStoreMain = document.getElementById('btn-open-store-main');
    const btnCloseStore = document.getElementById('btn-close-store');
    const btnMusic = document.getElementById('btn-music');
    const sensSlider = document.getElementById('sens-slider');
    const sensValue = document.getElementById('sens-value');
    const gameMessage = document.getElementById('game-message');

    // Sons
    const audioFiles = {
        bgm: new Audio('./assets/bgm.mp3'), slice: new Audio('./assets/slice.mp3'),
        special: new Audio('./assets/special.mp3'), tnt: new Audio('./assets/tnt.mp3'),
        gameover: new Audio('./assets/gameover.mp3')
    };
    audioFiles.bgm.loop = true; audioFiles.bgm.volume = 0.4;

    function playSound(soundName) {
        if (soundName === 'bgm' && !musicEnabled) return;
        if (audioFiles[soundName]) {
            const sound = audioFiles[soundName].cloneNode(); 
            if (soundName === 'slice') sound.volume = 0.3; 
            else sound.volume = 0.8; 
            sound.play().catch(e => {});
        }
    }

    // Variáveis do Jogo
    let isPlaying = false; let isPaused = false; let musicEnabled = true;
    let mouseSensitivity = 50; 
    let score = 0; let lives = 5; let sessionCoinsGained = 0;
    
    let highScore = parseInt(localStorage.getItem('mineNinjaHighScore')) || 0;
    highScoreElement.innerText = highScore;

    // Economia e Loja
    let totalCoins = parseInt(localStorage.getItem('mineNinjaCoins')) || 0;
    coinsElement.innerText = totalCoins;
    storeCoinsElement.innerText = totalCoins;

    const storeData = {
        default: { name: "Mão Limpa", cost: 0, file: null, trailColor: "white", size: 12 },
        iron: { name: "Espada de Ferro", cost: 10, file: "iron.png", trailColor: "#cccccc", size: 16 },
        diamond: { name: "Espada de Diamante", cost: 25, file: "diamond.png", trailColor: "#00ffff", size: 16 },
        netherite: { name: "Espada de Netherite", cost: 45, file: "netherite.png", trailColor: "#4a3b52", size: 18 },
        royal: { name: "Espada Royal", cost: 70, file: "royal.png", trailColor: "#ffd700", size: 18 },
        bertha: { name: "Big Bertha", cost: 100, file: "bertha.png", trailColor: "#ff0000", size: 24 }
    };
    
    let unlockedSwords = JSON.parse(localStorage.getItem('unlockedSwords')) || ['default'];
    let equippedSword = localStorage.getItem('equippedSword') || 'default';

    let fruits = []; 
    let slicedHalves = []; 
    let particles = []; 
    
    let spawnTimer = null; let animationFrameId;
    let gameSpeedMultiplier = 0.6; let currentCombo = 0; let comboTimeout = null;

    // Efeitos
    let isSlownessActive = false; let slownessTimeout = null;
    let isSopaActive = false;     let sopaTimeout = null;
    let isChorusActive = false;   let chorusTimeout = null;
    let isGoldActive = false;     let goldTimeout = null;
    const activeEffectsUI = {};

    const normalFruits = ['apple', 'melon', 'Bread', 'potato', 'cake', 'cookie', 'Sweet_Berries', 'carrot'];
    const rareItems = ['totem', 'potion', 'tnt', 'sopa', 'chorus', 'gold'];
    const particleColors = { 'apple': '#e74c3c', 'melon': '#2ecc71', 'Bread': '#d35400', 'potato': '#f1c40f', 'cake': '#ecf0f1', 'cookie': '#8e44ad', 'Sweet_Berries': '#c0392b', 'carrot': '#e67e22', 'totem': '#f1c40f', 'potion': '#9b59b6', 'tnt': '#c0392b', 'sopa': '#d35400', 'chorus': '#9b59b6', 'gold': '#f1c40f' };

    // ==========================================
    // UI DE EFEITOS (HUD)
    // ==========================================
    function updateEffectTimer(id, name, durationSec, iconName) {
        if (activeEffectsUI[id]) {
            clearTimeout(activeEffectsUI[id].timeout);
            clearInterval(activeEffectsUI[id].interval);
            activeEffectsUI[id].element.remove();
        }

        let timeLeft = durationSec;
        const effectDiv = document.createElement('div');
        effectDiv.className = 'effect-item';
        effectDiv.innerHTML = `
            <div class="effect-icon" style="background-image: url('./assets/${iconName}.png')"></div>
            <span>${name} <span style="color:#f1c40f" id="time-${id}">${timeLeft}s</span></span>
        `;
        effectsContainer.appendChild(effectDiv);

        const interval = setInterval(() => {
            if(!isPaused) timeLeft--; 
            if (timeLeft > 0) { document.getElementById(`time-${id}`).innerText = `${timeLeft}s`; }
        }, 1000);

        const timeout = setTimeout(() => {
            clearInterval(interval);
            effectDiv.remove();
            delete activeEffectsUI[id];
        }, durationSec * 1000);

        activeEffectsUI[id] = { timeout, interval, element: effectDiv };
    }

    function clearAllEffectsHUD() {
        for (let id in activeEffectsUI) {
            clearTimeout(activeEffectsUI[id].timeout);
            clearInterval(activeEffectsUI[id].interval);
            activeEffectsUI[id].element.remove();
        }
        for (let key in activeEffectsUI) delete activeEffectsUI[key];
    }

    // ==========================================
    // LOJA, ECONOMIA E CURSOR CUSTOMIZADO
    // ==========================================
    function applySwordCursor() {
        const sw = storeData[equippedSword];
        if (sw.file && customPointer) {
            document.body.classList.add('has-custom-cursor');
            customPointer.src = `./assets/${sw.file}`;
            customPointer.classList.remove('hidden');
        } else if (customPointer) {
            document.body.classList.remove('has-custom-cursor');
            customPointer.classList.add('hidden');
        }
    }
    applySwordCursor();

    // ==========================================
    // ROTAÇÃO SUAVE E ALINHAMENTO DO CURSOR
    // ==========================================
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorAngle = 0;
    let targetCursorAngle = 0;
    let lastMouseX = mouseX;

    // Captura a posição do mouse e calcula a "força" da virada
    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        // Calcula a diferença de movimento no eixo X
        let deltaX = mouseX - lastMouseX;
        lastMouseX = mouseX;

        // Define o limite da inclinação (entre -35 e 35 graus)
        // Quanto maior o multiplicador (1.5), mais sensível é a virada
        targetCursorAngle = Math.max(-35, Math.min(35, deltaX * 1.5));
    });

    // Função que roda o tempo todo para suavizar a animação
    function animateCursor() {
        if (equippedSword !== 'default' && customPointer) {
            // Interpolação (Lerp) para a espada virar de forma bem suave
            cursorAngle += (targetCursorAngle - cursorAngle) * 0.15;
            
            // Faz a inclinação voltar a 0 (reta) lentamente quando o mouse para
            targetCursorAngle *= 0.8;

            // O -40px serve para centralizar a imagem exata da espada de 80x80 no mouse, 
            // alinhando perfeitamente com o rastro do corte!
            customPointer.style.transform = `translate(${mouseX - 40}px, ${mouseY - 40}px) rotate(${cursorAngle}deg)`;
        }
        requestAnimationFrame(animateCursor);
    }
    animateCursor(); // Inicia o motor de animação da espada

    function renderStore() {
        const container = document.getElementById('store-items-container');
        container.innerHTML = '';
        storeCoinsElement.innerText = totalCoins;

        for (let key in storeData) {
            const item = storeData[key];
            const isUnlocked = unlockedSwords.includes(key);
            const isEquipped = equippedSword === key;
            
            const card = document.createElement('div');
            card.className = `store-card ${isEquipped ? 'equipped' : ''}`;
            
            let btnHTML = '';
            if (isEquipped) btnHTML = `<button class="minecraft-btn" disabled style="font-size: 1.5rem; padding: 10px;">EQUIPADA</button>`;
            else if (isUnlocked) btnHTML = `<button class="minecraft-btn btn-equip" data-key="${key}" style="font-size: 1.5rem; padding: 10px;">EQUIPAR</button>`;
            else {
                let canAfford = totalCoins >= item.cost;
                btnHTML = `<button class="minecraft-btn btn-buy" data-key="${key}" data-cost="${item.cost}" style="font-size: 1.5rem; padding: 10px; color: ${canAfford ? '#2ecc71' : '#e74c3c'};">COMPRAR</button>`;
            }

            card.innerHTML = `
                ${item.file ? `<img src="./assets/${item.file}" class="store-img">` : `<div class="store-img" style="background:#555; border: 2px solid #000; border-radius: 50%;"></div>`}
                <h3 class="store-title">${item.name}</h3>
                <div class="store-price">${item.cost > 0 ? item.cost + ' Moedas' : 'Grátis'}</div>
                ${btnHTML}
            `;
            container.appendChild(card);
        }

        document.querySelectorAll('.btn-buy').forEach(btn => {
            btn.addEventListener('click', (e) => {
                let cost = parseInt(e.target.getAttribute('data-cost'));
                let key = e.target.getAttribute('data-key');
                if (totalCoins >= cost) {
                    totalCoins -= cost; unlockedSwords.push(key);
                    localStorage.setItem('mineNinjaCoins', totalCoins);
                    localStorage.setItem('unlockedSwords', JSON.stringify(unlockedSwords));
                    coinsElement.innerText = totalCoins; renderStore();
                } else alert("Você não tem moedas suficientes! Junte mais pontos.");
            });
        });

        document.querySelectorAll('.btn-equip').forEach(btn => {
            btn.addEventListener('click', (e) => {
                equippedSword = e.target.getAttribute('data-key');
                localStorage.setItem('equippedSword', equippedSword);
                applySwordCursor(); renderStore();
            });
        });
    }

    // ==========================================
    // CONTROLES DE MENUS
    // ==========================================
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isPlaying) togglePause(); });

    function togglePause() {
        isPaused = !isPaused;
        if (isPaused) { pauseMenu.classList.remove('hidden'); clearTimeout(spawnTimer); cancelAnimationFrame(animationFrameId); audioFiles.bgm.pause(); } 
        else { pauseMenu.classList.add('hidden'); storeMenu.classList.add('hidden'); if (musicEnabled) audioFiles.bgm.play(); gameLoop(); spawnFruit(); }
    }

    btnResume.addEventListener('click', () => { if (isPaused) togglePause(); });
    btnMainMenu.addEventListener('click', () => { isPaused = false; pauseMenu.classList.add('hidden'); endGame(true); });

    btnMusic.addEventListener('click', () => {
        musicEnabled = !musicEnabled;
        btnMusic.innerText = musicEnabled ? "MÚSICA: LIGADA" : "MÚSICA: DESLIGADA";
        if (!musicEnabled) audioFiles.bgm.pause();
    });

    sensSlider.addEventListener('input', (e) => { mouseSensitivity = parseInt(e.target.value); sensValue.innerText = mouseSensitivity; });

    function openStore() {
        gameOverlay.classList.add('hidden'); pauseMenu.classList.add('hidden');
        storeMenu.classList.remove('hidden'); renderStore();
    }
    btnOpenStoreMain.addEventListener('click', openStore);
    btnOpenStorePause.addEventListener('click', openStore);
    
    btnCloseStore.addEventListener('click', () => {
        storeMenu.classList.add('hidden');
        if (isPlaying && isPaused) pauseMenu.classList.remove('hidden');
        else if (!isPlaying) showMenu('start');
    });

    // ==========================================
    // DETECÇÃO DE CORTE E RASTRO
    // ==========================================
    gameBoard.addEventListener('pointermove', (e) => {
        if (isPaused || !isPlaying) return;

        const rect = gameBoard.getBoundingClientRect();
        const mouseX = e.clientX - rect.left; const mouseY = e.clientY - rect.top;
        
        const sw = storeData[equippedSword];
        const baseSize = sw.size + (mouseSensitivity * 0.1); 
        
        const trail = document.createElement('div');
        trail.classList.add('trail');
        trail.style.width = `${baseSize}px`; trail.style.height = `${baseSize}px`;
        trail.style.backgroundColor = sw.trailColor;
        if (sw.trailColor !== 'white') trail.style.boxShadow = `0 0 15px ${sw.trailColor}`;
        else trail.style.boxShadow = `0 0 15px rgba(255,255,255,0.8)`;
        
        trail.style.left = `${mouseX}px`; trail.style.top = `${mouseY}px`;
        gameBoard.appendChild(trail);
        
        setTimeout(() => { trail.style.opacity = '0'; trail.style.transform = `translate(-50%, -50%) scale(0.2)`; setTimeout(() => trail.remove(), 100); }, 50);

        const hitRadius = 15 + (mouseSensitivity * 0.7); 
        
        fruits.forEach(fruit => {
            if (!fruit.isSliced) {
                const fx = fruit.x + (fruit.size / 2); const fy = fruit.y + (fruit.size / 2);
                const distance = Math.hypot(mouseX - fx, mouseY - fy);
                if (distance <= (hitRadius + (fruit.size / 2) - 10)) { fruit.slice(); }
            }
        });
    });

    // ==========================================
    // LÓGICA DE JOGO E FRUTAS
    // ==========================================
    function createExplosion(x, y, type) {
        const color = particleColors[type] || '#fff';
        for (let i = 0; i < 15; i++) { 
            const particle = document.createElement('div'); particle.classList.add('particle');
            particle.style.backgroundColor = color; gameBoard.appendChild(particle);
            const vx = (Math.random() - 0.5) * 20; const vy = (Math.random() - 0.5) * 20;
            particles.push({ element: particle, x, y, vx, vy, life: 1.0 });
        }
    }

    function triggerFlash(color) { flashOverlay.className = `flash-overlay flash-${color}`; setTimeout(() => { flashOverlay.className = 'flash-overlay'; }, 400); }
    function triggerScreenShake() { document.body.classList.add('shake'); setTimeout(() => { document.body.classList.remove('shake'); }, 400); }

    function addCombo() {
        currentCombo++;
        if (currentCombo > 1) {
            comboContainer.style.display = 'block'; comboElement.innerText = currentCombo;
            comboContainer.classList.remove('pop'); void comboContainer.offsetWidth; comboContainer.classList.add('pop');
        }
        clearTimeout(comboTimeout);
        comboTimeout = setTimeout(() => { currentCombo = 0; comboContainer.style.display = 'none'; }, 1500);
    }

    class Fruit {
        constructor() {
            this.element = document.createElement('div');
            const isRare = Math.random() < 0.04; 
            this.type = isRare ? rareItems[Math.floor(Math.random() * rareItems.length)] : normalFruits[Math.floor(Math.random() * normalFruits.length)];
            this.element.classList.add('fruit', `fruit--${this.type}`);
            
            this.size = isSopaActive ? 220 : 100;
            this.element.style.width = `${this.size}px`; this.element.style.height = `${this.size}px`;

            if (isChorusActive) {
                this.x = Math.random() * (gameBoard.clientWidth - this.size); this.y = -this.size - 20;
                this.velocityX = (Math.random() - 0.5) * 4; this.velocityY = Math.random() * 2; 
            } else {
                this.x = Math.random() * (gameBoard.clientWidth - this.size); this.y = gameBoard.clientHeight + 50; 
                this.velocityX = (Math.random() - 0.5) * 6 * gameSpeedMultiplier; this.velocityY = -1 * (Math.random() * 4 + 14) * gameSpeedMultiplier; 
            }
            this.gravity = 0.25 * (gameSpeedMultiplier * gameSpeedMultiplier);
            this.isSliced = false;
            
            this.updatePosition();
            gameBoard.appendChild(this.element);
        }

        update() {
            this.velocityY += this.gravity; this.x += this.velocityX; this.y += this.velocityY;
            this.updatePosition();
            if (this.y > gameBoard.clientHeight + 100) {
                if (!this.isSliced && isPlaying && normalFruits.includes(this.type)) loseLife(1);
                this.remove(); return false; 
            }
            return true;
        }

        updatePosition() { this.element.style.transform = `translate(${this.x}px, ${this.y}px)`; }

        slice() {
            if (this.isSliced || !isPlaying || isPaused) return; 
            this.isSliced = true; 
            
            // Metades cortadas
            const halfL = document.createElement('div');
            halfL.className = `fruit-half fruit-half--left fruit--${this.type}`;
            halfL.style.width = `${this.size}px`; halfL.style.height = `${this.size}px`;
            
            const halfR = document.createElement('div');
            halfR.className = `fruit-half fruit-half--right fruit--${this.type}`;
            halfR.style.width = `${this.size}px`; halfR.style.height = `${this.size}px`;
            
            gameBoard.appendChild(halfL); gameBoard.appendChild(halfR);
            
            slicedHalves.push({ el: halfL, x: this.x, y: this.y, vx: -3 + (Math.random() * -2), vy: -2, rot: 0, rotV: -5 });
            slicedHalves.push({ el: halfR, x: this.x, y: this.y, vx: 3 + (Math.random() * 2), vy: -2, rot: 0, rotV: 5 });

            this.element.style.display = 'none';
            setTimeout(() => this.remove(), 100);

            if (this.type === 'tnt') { playSound('tnt'); triggerScreenShake(); triggerFlash('red'); loseLife(3); return; }
            
            playSound(rareItems.includes(this.type) ? 'special' : 'slice');
            createExplosion(this.x + (this.size/2), this.y + (this.size/2), this.type);

            if (this.type === 'totem') { triggerFlash('yellow'); gainLife(5); return; }
            if (this.type === 'potion') { triggerFlash('purple'); isSlownessActive=true; updateEffectTimer('potion', 'Lentidão', 6, 'potion'); setTimeout(()=>isSlownessActive=false, 6000); return; }
            if (this.type === 'sopa') { triggerFlash('orange'); isSopaActive=true; updateEffectTimer('sopa', 'Frutas Gigantes', 20, 'sopa'); setTimeout(()=>isSopaActive=false, 20000); return; }
            if (this.type === 'chorus') { triggerFlash('lilac'); isChorusActive=true; updateEffectTimer('chorus', 'Gravidade Invertida', 40, 'chorus'); setTimeout(()=>isChorusActive=false, 40000); return; }
            if (this.type === 'gold') { triggerFlash('yellow'); isGoldActive=true; multiplierContainer.style.display='block'; updateEffectTimer('gold', 'Pontos 4x', 20, 'gold'); setTimeout(()=>{isGoldActive=false; multiplierContainer.style.display='none';}, 20000); return; }

            addCombo();
            let basePoints = (this.type === 'cake' ? 5 : 1);
            let comboMultiplier = Math.max(1, currentCombo);
            if (isGoldActive) basePoints *= 4;

            score += (basePoints * comboMultiplier);
            scoreElement.innerText = score;
            gameSpeedMultiplier = Math.min(2.0, 0.6 + (score * 0.015)); 
            
            let newSessionCoins = Math.floor(score / 100);
            if (newSessionCoins > sessionCoinsGained) {
                let diff = newSessionCoins - sessionCoinsGained;
                totalCoins += diff; sessionCoinsGained = newSessionCoins; coinsElement.innerText = totalCoins;
                localStorage.setItem('mineNinjaCoins', totalCoins);
            }
        }

        remove() { if (this.element.parentNode) this.element.parentNode.removeChild(this.element); }
    }

    function updateParticles() {
        for (let i = particles.length - 1; i >= 0; i--) {
            let p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.8; p.life -= 0.02; 
            if (p.life <= 0) { if (p.element.parentNode) p.element.parentNode.removeChild(p.element); particles.splice(i, 1); } 
            else { p.element.style.transform = `translate(${p.x}px, ${p.y}px)`; p.element.style.opacity = p.life; }
        }
    }

    function updateHalves() {
        for (let i = slicedHalves.length - 1; i >= 0; i--) {
            let h = slicedHalves[i];
            h.x += h.vx; h.y += h.vy; h.vy += 0.4; h.rot += h.rotV;
            h.el.style.transform = `translate(${h.x}px, ${h.y}px) rotate(${h.rot}deg)`;
            
            if (h.y > gameBoard.clientHeight + 100) {
                if (h.el.parentNode) h.el.parentNode.removeChild(h.el);
                slicedHalves.splice(i, 1);
            }
        }
    }

    function gameLoop() {
        if (!isPlaying || isPaused) return; 
        fruits = fruits.filter(fruit => fruit.update()); 
        updateParticles(); 
        updateHalves(); 
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    function spawnFruit() {
        if (!isPlaying || isPaused) return; 
        
        fruits.push(new Fruit()); 
        
        let delay = Math.max(300, 1600 - (score * 8)); 
        if (isSlownessActive) delay *= 2;
        
        spawnTimer = setTimeout(spawnFruit, delay);
    }

    function loseLife(amount) {
        lives -= amount; livesElement.innerText = lives;
        currentCombo = 0; comboContainer.style.display = 'none';
        if (lives <= 0) endGame();
    }
    function gainLife(amount) { lives += amount; livesElement.innerText = lives; }

    function showMenu(state) {
        gameOverlay.classList.remove('hidden'); hud.classList.add('hidden');
        effectsContainer.classList.add('hidden');
        if (state === 'start') { gameMessage.innerHTML = ''; startButton.innerText = "JOGAR"; } 
        else if (state === 'gameover') { gameMessage.innerHTML = `FIM DE JOGO!<br>Pontos: <span style="color:#f1c40f">${score}</span><br>Recorde: ${highScore}`; startButton.innerText = "JOGAR NOVAMENTE"; }
    }

    function startGame() {
        score = 0; lives = 5; currentCombo = 0; gameSpeedMultiplier = 0.6; sessionCoinsGained = 0;
        isPaused = false; isSlownessActive = false; isSopaActive = false; isChorusActive = false; isGoldActive = false;
        multiplierContainer.style.display = 'none';
        
        clearAllEffectsHUD();
        
        scoreElement.innerText = score; livesElement.innerText = lives; coinsElement.innerText = totalCoins;
        
        gameOverlay.classList.add('hidden'); pauseMenu.classList.add('hidden'); storeMenu.classList.add('hidden');
        hud.classList.remove('hidden'); effectsContainer.classList.remove('hidden');
        isPlaying = true;

        audioFiles.bgm.currentTime = 0; 
        if(musicEnabled) audioFiles.bgm.play().catch(e => {});

        applySwordCursor(); 
        gameLoop(); spawnFruit();
    }

    function endGame(forceMain = false) {
        isPlaying = false; audioFiles.bgm.pause(); if(!forceMain) playSound('gameover');
        clearTimeout(spawnTimer); clearTimeout(comboTimeout); cancelAnimationFrame(animationFrameId);
        
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('mineNinjaHighScore', highScore);
            highScoreElement.innerText = highScore;
        }

        fruits.forEach(f => f.remove()); fruits = [];
        particles.forEach(p => { if (p.element.parentNode) p.element.parentNode.removeChild(p.element); }); particles = [];
        slicedHalves.forEach(h => { if (h.el.parentNode) h.el.parentNode.removeChild(h.el); }); slicedHalves = [];
        
        clearAllEffectsHUD();
        showMenu(forceMain ? 'start' : 'gameover');
    }

    startButton.addEventListener('click', startGame);
    showMenu('start');
});