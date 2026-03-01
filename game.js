// ===== GAME STATE VARIABLES =====
const startButton = document.getElementById("startButton");
const startScreen = document.getElementById("startScreen");
const surfaceScreen = document.getElementById("surfaceScreen");
const undergroundScreen = document.getElementById("undergroundScreen");
const player = document.getElementById("player");
const playerUnderground = document.getElementById("playerUnderground");
const returnToSurfaceButton = document.getElementById("returnToSurface");
const inventoryDisplay = document.getElementById("inventory");
const timerDisplay = document.getElementById("timer");
const dome = document.getElementById("dome");
const well = document.getElementById("well");

let playerX = 100;
let playerY = 300;
let speed = 5;

let dayTime = true;
let timer;
let timeLeft = 120; // 2 min day
let zombieSpawnInterval;
let waveNumber = 1;

let buildMode = false;
let currentBuildMaterial = "stone";  // default

let domeHealth = 100;

const inventory = {
    apples: 0,
    stone: 0,
    wood: 0
};

const zombies = [];
const collectibles = [];
const protections = [];


// ===== START SCREEN FUNCTIONS =====
function initializeStartScreen() {
    startButton.addEventListener("click", function () {
        startScreen.style.display = "none";
        surfaceScreen.style.display = "block";
        playDayMusic();
        startDayNightCycle();
    });
}


// ===== SURFACE FUNCTIONS =====
function handlePlayerMovement() {
    document.addEventListener("keydown", function (event) {

        if (buildMode && event.key.includes("Arrow")) return;

        if (surfaceScreen.style.display === "block") {

            if (event.key === "ArrowRight") playerX += speed;
            if (event.key === "ArrowLeft") playerX -= speed;
            if (event.key === "ArrowUp") playerY -= speed;
            if (event.key === "ArrowDown") playerY += speed;

            playerX = Math.max(0, Math.min(playerX, window.innerWidth - player.offsetWidth));
            playerY = Math.max(0, Math.min(playerY, window.innerHeight - player.offsetHeight));

            player.style.left = playerX + "px";
            player.style.top = playerY + "px";
        }

        if (undergroundScreen.style.display === "block") {

            if (event.key === "ArrowRight") playerX += speed;
            if (event.key === "ArrowLeft") playerX -= speed;
            if (event.key === "ArrowUp") playerY -= speed;
            if (event.key === "ArrowDown") playerY += speed;

            playerX = Math.max(0, Math.min(playerX, window.innerWidth - playerUnderground.offsetWidth));
            playerY = Math.max(0, Math.min(playerY, window.innerHeight - playerUnderground.offsetHeight));

            playerUnderground.style.left = playerX + "px";
            playerUnderground.style.top = playerY + "px";
        }

        if (event.key === "b" && dayTime) {
            buildMode = !buildMode;
        }

        if (event.key === "w") {
            currentBuildMaterial = currentBuildMaterial === "stone" ? "wood" : "stone";
        }

        if (event.key === " " && undergroundScreen.style.display === "block") {
            collectNearbyItem();
        }
    });
}


// ===== LAYER SWITCH =====
well.addEventListener("click", function () {

    playerUnderground.style.left = playerX + "px";
    playerUnderground.style.top = playerY + "px";

    surfaceScreen.style.display = "none";
    undergroundScreen.style.display = "block";

    spawnCollectibles();
});

returnToSurfaceButton.addEventListener("click", function () {
    undergroundScreen.style.display = "none";
    surfaceScreen.style.display = "block";
});


// ===== UNDERGROUND FUNCTIONS =====
function spawnCollectibles() {

    const undergroundArea = document.getElementById("undergroundArea");

    collectibles.forEach(item => item.remove());
    collectibles.length = 0;

    function createCollectible(type, imageName) {

        const item = document.createElement("img");
        item.src = "assets/" + imageName;
        item.dataset.type = type;

        item.style.position = "absolute";
        item.style.width = "80px";
        item.style.left = Math.random() * (window.innerWidth - 100) + "px";
        item.style.top = Math.random() * (window.innerHeight - 100) + "px";

        undergroundArea.appendChild(item);
        collectibles.push(item);
    }

    for (let i = 0; i < 3; i++)
        createCollectible("apples", "apple-removebg-preview.png");

    for (let i = 0; i < Math.floor(Math.random() * 6) + 5; i++)
        createCollectible("stone", "stone-removebg-preview.png");

    for (let i = 0; i < Math.floor(Math.random() * 6) + 5; i++)
        createCollectible("wood", "wood-removebg-preview.png");
}

function collectNearbyItem() {

    collectibles.forEach(item => {

        const px = playerUnderground.offsetLeft + playerUnderground.offsetWidth / 2;
        const py = playerUnderground.offsetTop + playerUnderground.offsetHeight / 2;

        const ix = item.offsetLeft + item.offsetWidth / 2;
        const iy = item.offsetTop + item.offsetHeight / 2;

        const distance = Math.sqrt((px - ix) ** 2 + (py - iy) ** 2);

        if (distance < 80) {
            inventory[item.dataset.type]++;
            updateInventoryDisplay();
            item.remove();
        }
    });
}


// ===== TIMER SYSTEM =====
function startDayNightCycle() {

    timer = setInterval(() => {

        timeLeft--;
        updateTimerDisplay();

        if (timeLeft <= 0) {

            if (dayTime) {
                dayTime = false;
                timeLeft = 60;
                startNight();
            } else {

                if (inventory.apples < 3) {
                    gameOver("Not enough apples collected!");
                }

                dayTime = true;
                timeLeft = 120;
                waveNumber++;
                startDay();
            }
        }

    }, 1000);
}

function updateTimerDisplay() {
    timerDisplay.textContent =
        (dayTime ? "Day" : "Night") +
        " | Time: " + timeLeft +
        " | Wave: " + waveNumber +
        " | Dome HP: " + domeHealth;
}

function startDay() {
    playDayMusic();
    clearInterval(zombieSpawnInterval);

    zombies.forEach(z => z.element.remove());
    zombies.length = 0;

    // Increase wave ONLY once
    waveNumber++;

    if (waveNumber > 5) {
        clearInterval(timer);
        clearInterval(zombieSpawnInterval);
        showFinalScreen(true, "You survived 5 waves!");
    }
}

function startNight() {

    playNightMusic();

    zombieSpawnInterval = setInterval(() => {
        spawnZombieWave();
    }, 7000);   // much calmer
}


// ===== ZOMBIE SYSTEM =====
function spawnZombieWave() {

    const zombieEl = document.createElement("img");
    zombieEl.src = "assets/zombie thingy.gif";
    zombieEl.style.position = "absolute";
    zombieEl.style.width = "80px";

    const side = Math.floor(Math.random() * 4);

    if (side === 0) {
        zombieEl.style.left = Math.random() * window.innerWidth + "px";
        zombieEl.style.top = "0px";
    }
    if (side === 1) {
        zombieEl.style.left = Math.random() * window.innerWidth + "px";
        zombieEl.style.top = window.innerHeight + "px";
    }
    if (side === 2) {
        zombieEl.style.left = "0px";
        zombieEl.style.top = Math.random() * window.innerHeight + "px";
    }
    if (side === 3) {
        zombieEl.style.left = window.innerWidth + "px";
        zombieEl.style.top = Math.random() * window.innerHeight + "px";
    }

    surfaceScreen.appendChild(zombieEl);

    zombies.push({
        element: zombieEl,
        health: 3 + waveNumber
    });
}

function moveZombies() {

    zombies.forEach(zombie => {

        const el = zombie.element;

        const zx = el.offsetLeft;
        const zy = el.offsetTop;

        const dx = dome.offsetLeft - zx;
        const dy = dome.offsetTop - zy;

        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 1) {
            el.style.left = zx + (dx / distance) * 1.5 + "px";
            el.style.top = zy + (dy / distance) * 1.5 + "px";
        }

        protections.forEach(block => {
            if (checkCollision(el, block.element)) {
                block.health -= 0.02;
                if (block.health <= 0) {
                    block.element.remove();
                }
            }
        });

        if (checkCollision(el, dome)) {
            domeHealth -= 0.05;
            if (domeHealth <= 0) {
                gameOver("Dome destroyed!");
            }
        }
    });
}

function checkCollision(obj1, obj2) {

    const r1 = obj1.getBoundingClientRect();
    const r2 = obj2.getBoundingClientRect();

    return !(
        r1.top > r2.bottom ||
        r1.bottom < r2.top ||
        r1.right < r2.left ||
        r1.left > r2.right
    );
}

setInterval(moveZombies, 50);


// ===== BUILD SYSTEM =====
surfaceScreen.addEventListener("click", function (e) {

    if (!buildMode || !dayTime) return;
    if (inventory[currentBuildMaterial] <= 0) return;

    const block = document.createElement("img");
    block.src = currentBuildMaterial === "stone"
        ? "assets/stone-removebg-preview.png"
        : "assets/wood-removebg-preview.png";

    block.style.position = "absolute";
    block.style.width = "60px";
    block.style.left = (e.clientX - 30) + "px";
    block.style.top = (e.clientY - 30) + "px";

    surfaceScreen.appendChild(block);

    protections.push({
        element: block,
        health: 5
    });

    inventory[currentBuildMaterial]--;
    updateInventoryDisplay();
});


// ===== INVENTORY SYSTEM =====
function updateInventoryDisplay() {
    inventoryDisplay.textContent =
        "Apples: " + inventory.apples +
        " | Stone: " + inventory.stone +
        " | Wood: " + inventory.wood;
}


// ===== GAME OVER SYSTEM =====
function gameOver(message) {
    clearInterval(timer);
    clearInterval(zombieSpawnInterval);

    showFinalScreen(false, message);
}

// ===== WIN SCREEN SYSTEM =====
function startDay() {
    playDayMusic();
    clearInterval(zombieSpawnInterval);

    zombies.forEach(z => z.element.remove());
    zombies.length = 0;

    // Increase wave ONLY once
    waveNumber++;

    if (waveNumber > 5) {
        clearInterval(timer);
        clearInterval(zombieSpawnInterval);
        showFinalScreen(true, "You survived 5 waves!");
    }
}

// ===== MUSIC SYSTEM =====
let dayMusic = new Audio("assets/day_music.mp3");
let nightMusic = new Audio("assets/night_music.mp3");

dayMusic.loop = true;
nightMusic.loop = true;

function playDayMusic() {
    nightMusic.pause();
    dayMusic.play();
}

function playNightMusic() {
    dayMusic.pause();
    nightMusic.play();
}


// ===== INITIALIZATION =====
function initializeGame() {
    initializeStartScreen();
    handlePlayerMovement();
}

initializeGame();

function showFinalScreen(isWin, message) {
    // Hide game screens
    surfaceScreen.style.display = "none";
    undergroundScreen.style.display = "none";

    // Create final screen
    const finalScreen = document.createElement("div");

    finalScreen.style.position = "fixed";
    finalScreen.style.top = "0";
    finalScreen.style.left = "0";
    finalScreen.style.width = "100vw";
    finalScreen.style.height = "100vh";
    finalScreen.style.display = "flex";
    finalScreen.style.flexDirection = "column";
    finalScreen.style.justifyContent = "center";
    finalScreen.style.alignItems = "center";
    finalScreen.style.color = "white";
    finalScreen.style.fontSize = "40px";
    finalScreen.style.backgroundImage = getComputedStyle(startScreen).backgroundImage;
    finalScreen.style.backgroundSize = "cover";
    finalScreen.style.backgroundPosition = "center";

    finalScreen.innerHTML = `
        <div>${isWin ? "YOU WON!" : "YOU LOST!"}</div>
        <div style="margin-top:10px;font-size:20px;">${message}</div>
        <button id="restartBtn"
            style="margin-top:30px;padding:15px 30px;font-size:20px;cursor:pointer;">
            Tap Here To Play Again
        </button>
    `;

    document.body.appendChild(finalScreen);

    document.getElementById("restartBtn").onclick = function () {
        location.reload();
    };
}