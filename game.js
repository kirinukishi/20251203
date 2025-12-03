const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('finalScore');
const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const winScreen = document.getElementById('winScreen');

// Game State
let gameRunning = false;
let score = 0;
let animationId;

// Assets
const paddleImg = new Image();
paddleImg.src = 'images/speaker.png';

// Game Objects
const ball = {
    x: canvas.width / 2,
    y: canvas.height - 30,
    dx: 4,
    dy: -4,
    radius: 8,
    speed: 6,
    color: '#d4af37'
};

const paddle = {
    width: 120,
    height: 20, // 画像のアスペクト比に合わせて調整
    x: (canvas.width - 120) / 2,
    y: canvas.height - 40,
    speed: 8,
    dx: 0
};

const brickInfo = {
    w: 70,
    h: 20,
    padding: 10,
    offsetX: 35,
    offsetY: 60,
    visible: true
};

const bricks = [];
const rows = 5;
const cols = 9;

// Particles
let particles = [];

// Initialize Bricks
function initBricks() {
    bricks.length = 0;
    for (let c = 0; c < cols; c++) {
        bricks[c] = [];
        for (let r = 0; r < rows; r++) {
            bricks[c][r] = { x: 0, y: 0, status: 1 };
        }
    }
}

// Event Listeners
document.addEventListener('keydown', keyDownHandler);
document.addEventListener('keyup', keyUpHandler);
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);
document.getElementById('playAgainBtn').addEventListener('click', startGame);

// Touch & Mouse Control
canvas.addEventListener('touchmove', touchHandler, { passive: false });
canvas.addEventListener('touchstart', touchHandler, { passive: false });
canvas.addEventListener('mousemove', mouseHandler);

function touchHandler(e) {
    if (!gameRunning) return;
    e.preventDefault(); // スクロール防止
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const touchX = (e.touches[0].clientX - rect.left) * scaleX;

    paddle.x = touchX - paddle.width / 2;
    clampPaddle();
}

function mouseHandler(e) {
    if (!gameRunning) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;

    paddle.x = mouseX - paddle.width / 2;
    clampPaddle();
}

function clampPaddle() {
    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.width > canvas.width) {
        paddle.x = canvas.width - paddle.width;
    }
}

function keyDownHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        paddle.dx = paddle.speed;
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        paddle.dx = -paddle.speed;
    }
}

function keyUpHandler(e) {
    if (e.key === 'Right' || e.key === 'ArrowRight' || e.key === 'Left' || e.key === 'ArrowLeft') {
        paddle.dx = 0;
    }
}

// Draw Functions
function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = ball.color;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.closePath();
}

function drawPaddle() {
    // 画像をクリッピングしてパドルとして描画
    // 画像の中央部分を横長に切り抜いて使用するイメージ
    if (paddleImg.complete) {
        ctx.save();
        // 角丸にする
        ctx.beginPath();
        ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 10);
        ctx.clip();

        // 画像を描画（アスペクト比を維持しつつ、パドルの中心に顔が来るように調整）
        // 画像が正方形に近いと仮定
        const imgY = paddleImg.height * 0.2; // 少し上の方（顔）を中心に
        const imgH = paddleImg.height * 0.4; // 顔周辺を切り抜く

        ctx.drawImage(
            paddleImg,
            0, imgY, paddleImg.width, imgH, // Source
            paddle.x, paddle.y, paddle.width, paddle.height // Destination
        );

        // ゴールドの枠線
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2;
        ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);

        ctx.restore();
    } else {
        // 画像読み込み前は矩形
        ctx.beginPath();
        ctx.rect(paddle.x, paddle.y, paddle.width, paddle.height);
        ctx.fillStyle = '#d4af37';
        ctx.fill();
        ctx.closePath();
    }
}

function drawBricks() {
    for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
            if (bricks[c][r].status === 1) {
                const brickX = c * (brickInfo.w + brickInfo.padding) + brickInfo.offsetX;
                const brickY = r * (brickInfo.h + brickInfo.padding) + brickInfo.offsetY;
                bricks[c][r].x = brickX;
                bricks[c][r].y = brickY;

                ctx.beginPath();
                ctx.rect(brickX, brickY, brickInfo.w, brickInfo.h);

                // グラデーションで高級感を
                const gradient = ctx.createLinearGradient(brickX, brickY, brickX, brickY + brickInfo.h);
                gradient.addColorStop(0, '#fcf6ba');
                gradient.addColorStop(0.5, '#d4af37');
                gradient.addColorStop(1, '#aa771c');

                ctx.fillStyle = gradient;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

function createParticles(x, y) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x,
            y: y,
            dx: (Math.random() - 0.5) * 4,
            dy: (Math.random() - 0.5) * 4,
            alpha: 1,
            color: `hsl(${40 + Math.random() * 20}, 80%, 60%)`
        });
    }
}

function drawParticles() {
    particles.forEach((p, index) => {
        if (p.alpha <= 0) {
            particles.splice(index, 1);
        } else {
            p.x += p.dx;
            p.y += p.dy;
            p.alpha -= 0.02;

            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            ctx.restore();
        }
    });
}

// Game Logic
function movePaddle() {
    paddle.x += paddle.dx;
    clampPaddle();
}

function collisionDetection() {
    for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
            const b = bricks[c][r];
            if (b.status === 1) {
                if (
                    ball.x > b.x &&
                    ball.x < b.x + brickInfo.w &&
                    ball.y > b.y &&
                    ball.y < b.y + brickInfo.h
                ) {
                    ball.dy = -ball.dy;
                    b.status = 0;
                    score += 10;
                    scoreEl.innerText = score;
                    createParticles(b.x + brickInfo.w / 2, b.y + brickInfo.h / 2);

                    if (score === rows * cols * 10) {
                        gameWin();
                    }
                }
            }
        }
    }
}

function update() {
    if (!gameRunning) return;

    movePaddle();

    // Ball movement
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Wall collision
    if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
        ball.dx = -ball.dx;
    }
    if (ball.y - ball.radius < 0) {
        ball.dy = -ball.dy;
    }

    // Paddle collision
    if (
        ball.y + ball.radius > paddle.y &&
        ball.y - ball.radius < paddle.y + paddle.height &&
        ball.x > paddle.x &&
        ball.x < paddle.x + paddle.width
    ) {
        // パドルのどこに当たったかで反射角を変える
        let collidePoint = ball.x - (paddle.x + paddle.width / 2);
        collidePoint = collidePoint / (paddle.width / 2);

        let angle = collidePoint * (Math.PI / 3); // Max 60 degrees

        let speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        ball.dx = speed * Math.sin(angle);
        ball.dy = -speed * Math.cos(angle);

        // 少しスピードアップ
        if (speed < 12) {
            ball.dx *= 1.05;
            ball.dy *= 1.05;
        }
    }

    // Game Over
    if (ball.y + ball.radius > canvas.height) {
        gameOver();
    }

    collisionDetection();

    // Draw
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBricks();
    drawBall();
    drawPaddle();
    drawParticles();

    animationId = requestAnimationFrame(update);
}

function startGame() {
    gameRunning = true;
    score = 0;
    scoreEl.innerText = score;

    // Reset Ball
    ball.x = canvas.width / 2;
    ball.y = canvas.height - 30;
    ball.dx = 4 * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -4;

    // Reset Paddle
    paddle.x = (canvas.width - paddle.width) / 2;

    initBricks();

    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    winScreen.classList.add('hidden');

    update();
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    finalScoreEl.innerText = score;
    gameOverScreen.classList.remove('hidden');
}

function gameWin() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    winScreen.classList.remove('hidden');
}

// Initial Draw
initBricks();
paddleImg.onload = () => {
    drawPaddle();
};
drawBricks();
drawBall();
