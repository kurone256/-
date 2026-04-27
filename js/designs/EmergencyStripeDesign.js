class EmergencyStripeDesign extends BaseDesign {
    
    // 1. リソース読み込み
    preload() {
        super.preload(); 
        
        // ★修正1: 音声読み込み管理フラグ
        this.isSoundLoaded = false;

        // ★修正2: コールバックを追加して、読み込み完了を検知する
        this.buzzerSound = loadSound('/ceiling-notification-system/data/buzzer.mp3', () => {
            console.log("Stripe Buzzer loaded!");
            this.isSoundLoaded = true;
            // もし「再生待ち」状態なら、ここで再生する
            if (this.waitingToPlay) {
                this.playBuzzer();
            }
        }, (err) => {
            console.error("ブザー音読み込み失敗:", err);
        });

        this.imgEmergency = loadImage('/ceiling-notification-system/data/emergency.png');
    }

    // 2. 初期設定
    onSetup() {
        this.autoHideDuration = 0; // 緊急なので消さない
        this.notification = { priority: 3, icon: '🚨', title: '緊急地震速報', message: '強い揺れに備えてください' };
        this.priorityColors = { 3: [255, 0, 0] };
        
        this.particles = [];
        this.iconSpin = 0;
        
        // エフェクト初期化
        let color = this.priorityColors[3];
        this.effect = new StripePulse(0, 0, color, 1.0, 30);
        this.createParticles(0, 0, color, 30);

        // ブザー再生 (読み込み待ち対応済み)
        this.playBuzzer();
    }

    onNotificationReceived() {
        this.playBuzzer();
        // パーティクル再生成
        let color = this.priorityColors[3];
        this.createParticles(0, 0, color, 30);
    }

    // ★修正3: 音声再生ロジック (読み込み待ち対応)
    playBuzzer() {
        // 読み込みが終わっていない場合は「待ちフラグ」を立てて中断する
        if (!this.buzzerSound || !this.isSoundLoaded) {
            console.log("Stripe Buzzer not ready, waiting...");
            this.waitingToPlay = true;
            return;
        }

        if (getAudioContext().state === 'running') {
            this.waitingToPlay = false; // フラグ解除
            this.buzzerSound.stop();
            this.buzzerSound.setVolume(1.0);
            this.buzzerSound.play();
        }
    }

    // ★修正4: 画面切り替え時のお片付け
    cleanup() {
        if (this.buzzerSound) {
            this.buzzerSound.stop();
        }
    }

    // 3. 描画ロジック
    drawContent() {
        // --- 背景の明滅 ---
        let wave = (sin(millis() * 0.01) + 1) / 2; 
        let redVal = lerp(0, 200, wave); 
        background(redVal, 0, 0); 

        // --- 振動エフェクト ---
        let shakeX = random(-3, 3);
        let shakeY = random(-3, 3);
        translate(shakeX, shakeY);

        // --- 更新処理 ---
        this.updateParticles();
        this.rotation += 0.005; // BaseDesignと合わせて少し速くなる
        this.iconSpin += 0.05;
        if (this.effect) this.effect.update();

        let heartbeat = 1.0 + sin(millis() * 0.015) * 0.1;

        // --- 描画 ---
        if (this.effect) this.effect.draw();

        let standbyColor = this.priorityColors[3]; 
        
        // ストライプ・リング描画 (ヘルパー関数使用)
        this.drawStripedRing(200, 12, standbyColor, 20, 2, 45);
        this.drawStripedRing(175, 6, [255, 255, 255, 80], 10, -2, 45);
        
        // 内側の装飾
        fill(50, 60, 80, 30); stroke(255, 255, 255, 60); strokeWeight(2); ellipse(0, 0, 180, 180); 
        
        // 回転ドット
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.rotation; 
            let dotX = cos(angle) * 175; 
            let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); 
            noStroke(); ellipse(dotX, dotY, 6, 6); 
        } 

        // アイコンとテキスト
        if (this.isIconVisible) {
            let n = this.notification; 
            
            // 中央アイコン (脈動)
            push(); 
            rotate(this.iconSpin); 
            scale(heartbeat); 

            if (this.imgEmergency) {
                image(this.imgEmergency, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); textSize(80); 
                fill(255); noStroke();
                text(n.icon, 0, 0); 
            }
            pop();

            // 外側の警告アイコン '⚠️'
            let iconRadius = 270; 
            // 元コードに合わせて rotation を使用
            let warningRotation = this.rotation * 2; 

            for (let i = 0; i < 4; i++) { 
                let angle = warningRotation + (TWO_PI / 4) * i; 
                let iconX = cos(angle) * iconRadius; 
                let iconY = sin(angle) * iconRadius; 
                push(); 
                translate(iconX, iconY); 
                rotate(angle + PI / 2); 
                textAlign(CENTER, CENTER); textSize(120); fill(255); noStroke(); 
                text('⚠️', 0, 0); 
                pop(); 
            } 
            
            // テキスト (親クラスのフラグ showCircleText を使用)
            if (this.showCircleText) {
                this.drawTextInCircle(n.message, 140, this.rotation * 2, 30); 
            }
        }
    }

    // --- ヘルパーメソッド ---

    createParticles(x, y, color, count) { 
        for (let i = 0; i < count; i++) { 
            this.particles.push({ 
                x: x, y: y, 
                vx: random(-6, 6), vy: random(-6, 6), 
                color: color, life: 255, size: random(4, 12) 
            }); 
        } 
    }

    updateParticles() { 
        for (let i = this.particles.length - 1; i >= 0; i--) { 
            let p = this.particles[i]; 
            p.x += p.vx; 
            p.y += p.vy; 
            p.life -= 2; 
            p.size *= 0.98; 
            
            push(); 
            translate(p.x, p.y); 
            fill(p.color[0], p.color[1], p.color[2], p.life); 
            noStroke(); 
            ellipse(0, 0, p.size, p.size); 
            pop(); 
            
            if (p.life <= 0) this.particles.splice(i, 1); 
        } 
    }

    drawStripedRing(radius, thickness, color, stripeHeight, scrollSpeed, angle) {
        push(); 
        // drawingContext を使ったクリッピング描画
        let ctx = drawingContext;
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, TWO_PI, false);
        ctx.arc(0, 0, radius - thickness, 0, TWO_PI, true);
        ctx.clip();
        
        fill(color[0], color[1], color[2], color[3] || 255); 
        noStroke();
        
        let spacing = stripeHeight * 2;
        let offset = (frameCount * scrollSpeed) % spacing;
        
        push(); 
        rotate(radians(angle));
        let diagonalLength = radius + 50; 
        for (let y = -diagonalLength - offset; y < diagonalLength; y += spacing) {
            rect(0, y, diagonalLength * 2, stripeHeight); 
        }
        pop(); 
        
        ctx.restore();
        pop(); 
    }

    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255, 255, 0); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); pop(); 
        } pop(); 
    }
}

// ==========================================
// エフェクトクラス (Pulse) - ヘルパークラス
// ==========================================
class StripePulse { 
    constructor(x, y, color, speed, thickness) { 
        this.color = color; this.speed = speed; this.thickness = thickness; this.radius = 200;
    } 
    update() { } 
    isDone() { return false; } 
    draw() { 
        let pulse = sin(millis() * 0.005 * this.speed) * 0.5 + 0.5; 
        let d = lerp(this.radius * 2, this.radius * 2 + 80, pulse); 
        let alpha = lerp(80, 0, pulse); 
        stroke(this.color[0], this.color[1], this.color[2], alpha); 
        strokeWeight(this.thickness); noFill(); ellipse(0, 0, d, d); 
    } 
}

// ==========================================
// 起動処理 (p5.js グローバル関数)
// ==========================================
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { 
        app = new EmergencyStripeDesign(); 
        app.preload(); 
    }
    window.setup = function() { 
        app.setup(); 
    }
    window.draw = function() {
        app.draw(); 
    }
    window.windowResized = function() { 
        app.windowResized(); 
    }
    window.mousePressed = async function() {
        if (getAudioContext().state !== 'running') {
            await getAudioContext().resume();
        }
        if (app) app.playBuzzer();
    }
}
