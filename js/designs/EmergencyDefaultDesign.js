class EmergencyDefaultDesign extends BaseDesign {
    
    // 1. リソース読み込み (preloadに移動して管理)
    preload() {
        super.preload();

        // ★修正1: 音声読み込み管理フラグ
        this.isSoundLoaded = false;

        // ★修正2: コールバックを追加して、読み込み完了を検知する
        this.buzzerSound = loadSound('/ceiling-notification-system/data/buzzer.mp3', () => {
            console.log("Default Buzzer loaded!");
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
        this.autoHideDuration = 0; 
        this.notification = { priority: 3, icon: '🚨', title: '緊急地震速報', message: '強い揺れに備えてください' };
        this.priorityColors = { 3: [255, 0, 0], 1: [46, 204, 113] };
        this.iconSpin = 0;
        
        let color = this.priorityColors[3];
        // エフェクトクラスが定義されていれば使う
        if (this.EffectPulse) {
            this.effect = new this.EffectPulse(0, 0, color, 1.0, 30);
        } else if (typeof EffectPulse !== 'undefined') {
            this.effect = new EffectPulse(0, 0, color, 1.0, 30); 
        }

        // 初期化時に再生を試みる
        this.playBuzzer();
    }

    // 通知受信時
    onNotificationReceived() {
        this.playBuzzer();
    }

    // ★修正3: 音声再生ロジック (読み込み待ち対応)
    playBuzzer() {
        // 読み込みが終わっていない場合は「待ちフラグ」を立てて中断する
        if (!this.buzzerSound || !this.isSoundLoaded) {
            console.log("Default Buzzer not ready, waiting...");
            this.waitingToPlay = true;
            return;
        }

        // 読み込み済みなら再生
        if (getAudioContext().state === 'running') {
            this.waitingToPlay = false; // フラグ解除
            this.buzzerSound.stop();
            this.buzzerSound.setVolume(1.0);
            this.buzzerSound.play();
            // 必要であればループ
            // this.buzzerSound.loop();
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
        let wave = (sin(millis() * 0.01) + 1) / 2; 
        let redVal = lerp(0, 200, wave); 
        background(redVal, 0, 0); 

        let shakeX = random(-3, 3);
        let shakeY = random(-3, 3);
        translate(shakeX, shakeY);

        this.rotation += 0.005; 
        this.iconSpin += 0.05;
        if (this.effect) this.effect.update();

        let heartbeat = 1.0 + sin(millis() * 0.015) * 0.05;

        if (this.effect) this.effect.draw(); 
        
        let standbyColor = this.priorityColors[1];
        
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); ellipse(0, 0, 400, 400); 
        stroke(255, 255, 255, 80); strokeWeight(3); ellipse(0, 0, 350, 350); 
        fill(50, 60, 80, 30); stroke(255, 255, 255, 60); strokeWeight(2); ellipse(0, 0, 180, 180); 
        
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.rotation; 
            let dotX = cos(angle) * 175; 
            let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); noStroke(); ellipse(dotX, dotY, 6, 6); 
        } 
        
        if (this.isIconVisible) {
            let n = this.notification; 
            push();
            rotate(this.iconSpin); 
            scale(heartbeat); 

            if (this.imgEmergency) {
                imageMode(CENTER);
                image(this.imgEmergency, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); 
                textSize(80); fill(255); noStroke(); 
                text(n.icon, 0, 0); 
            }
            pop();

            let iconRadius = 270; 
            textSize(120); fill(255); noStroke(); textAlign(CENTER, CENTER); 
            let warningRotation = this.rotation * 2; 

            for (let i = 0; i < 4; i++) { 
                let angle = warningRotation + (TWO_PI / 4) * i; 
                let iconX = cos(angle) * iconRadius; let iconY = sin(angle) * iconRadius; 
                push(); translate(iconX, iconY); rotate(angle + PI / 2);
                text('⚠️', 0, 0); pop();
            }
            
            if (this.showCircleText) {
                this.drawTextInCircle(n.message, 140, this.rotation * 2, 30);
            }
        }
    }
    
    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255,255,0); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); pop(); 
        } pop(); 
    }
}

// エフェクトクラス (Pulseなどがない場合の予備)
class EffectPulse { 
    constructor(x, y, color, speed, thickness) { 
        this.x = x; this.y = y; this.color = color; 
        this.speed = speed; this.thickness = thickness; this.radius = 200; 
    } 
    update() { } 
    draw() { 
        let pulse = sin(millis() * 0.005 * this.speed) * 0.5 + 0.5; 
        let d = lerp(this.radius * 2, this.radius * 2 + 80, pulse); 
        let alpha = lerp(80, 0, pulse); 
        stroke(this.color[0], this.color[1], this.color[2], alpha); 
        strokeWeight(this.thickness); noFill(); ellipse(0, 0, d, d); 
    } 
}

// 単独起動用
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new EmergencyDefaultDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); if (app) app.playBuzzer(); }
}
