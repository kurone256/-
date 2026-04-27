// ==========================================
// ファイル名: EmergencyPulseDesign.js
// ==========================================

class EmergencyPulseDesign extends BaseDesign {
    
    // 1. リソース読み込み
    preload() {
        super.preload(); 
        
        // ★修正1: 音声読み込み管理フラグ
        this.isSoundLoaded = false;

        // ★修正2: コールバックを追加して、読み込み完了を検知する
        this.buzzerSound = loadSound('/ceiling-notification-system/data/buzzer.mp3', () => {
            console.log("Buzzer loaded!");
            this.isSoundLoaded = true;
            // もし「再生待ち」状態なら、ここで再生する
            if (this.waitingToPlay) {
                this.playBuzzer();
            }
        });

        this.imgEmergency = loadImage('/ceiling-notification-system/data/emergency.png');
        this.imgKei = loadImage('/ceiling-notification-system/data/kei.png');   
        this.imgKoku = loadImage('/ceiling-notification-system/data/koku.png'); 
    }

    // 2. 初期設定
    onSetup() {
        this.autoHideDuration = 0; 
        this.notification = { priority: 3, icon: '🚨', title: '緊急地震速報', message: '強い揺れに備えてください' };
        this.priorityColors = { 3: [255, 0, 0] };
        
        this.warningChars = [];
        this.createWarningChars(30);
        
        this.currentRotation = 0;
        this.showCircleText = true;

        // 初期化時に再生を試みる
        this.playBuzzer();
    }

    onNotificationReceived() {
        this.playBuzzer();
    }

    playBuzzer() {
        // ★修正3: 読み込みが終わっていない場合は「待ちフラグ」を立てて中断する
        if (!this.buzzerSound || !this.isSoundLoaded) {
            console.log("Buzzer not ready, waiting...");
            this.waitingToPlay = true;
            return;
        }

        // 読み込み済みなら再生
        if (getAudioContext().state === 'running') {
            this.waitingToPlay = false; // フラグ解除
            this.buzzerSound.stop();
            this.buzzerSound.setVolume(1.0);
            this.buzzerSound.play();
        }
    }

    // ★重要: 画面切り替え時に音を止める
    cleanup() {
        if (this.buzzerSound) {
            this.buzzerSound.stop();
        }
    }

    // 3. 描画ロジック
    drawContent() {
        background(0);

        push();
        resetMatrix(); 
        this.updateAndDrawWarningChars();
        pop();

        this.currentRotation += 0.02;

        let heartbeat = 1.0 + sin(millis() * 0.015) * 0.1;

        this.drawNoiseRing(this.priorityColors[3], this.currentRotation * 5); 
        
        let standbyColor = [46, 204, 113]; 
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); ellipse(0, 0, 400, 400); 
        stroke(255, 255, 255, 80); strokeWeight(3); ellipse(0, 0, 350, 350); 
        
        if (this.isIconVisible) {
            let n = this.notification;
            
            push();
            rotate(this.currentRotation); 
            scale(heartbeat); 
            
            if (this.imgEmergency) {
                image(this.imgEmergency, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); textSize(80);
                fill(255); noStroke(); 
                text(n.icon, 0, 0); 
            }
            pop();

            if (this.showCircleText) {
                this.drawTextInCircle(n.message, 140, this.currentRotation, 30);
            }
        }
    }

    // --- ヘルパーメソッド ---

    createWarningChars(count) {
        if (!this.imgKei || !this.imgKoku) return; 
        
        this.warningChars = [];
        let excludeRadius = 300; 
        let centerX = width / 2; 
        let centerY = height / 2;
        
        for (let i = 0; i < count; i++) {
            let x, y, d;
            do {
                x = random(width); 
                y = random(height);
                d = dist(x, y, centerX, centerY);
            } while (d < excludeRadius);
            
            this.warningChars.push({
                img: random() > 0.5 ? this.imgKei : this.imgKoku,
                x: x, y: y,
                vx: random(-3, 10), vy: random(-3, 10), 
                size: random(100, 250),
                angle: random(TWO_PI), 
                rotationSpeed: random(-0.02, 0.02)
            });
        }
    }

    updateAndDrawWarningChars() {
        for (let char of this.warningChars) {
            char.x += char.vx; 
            char.y += char.vy; 
            char.angle += char.rotationSpeed;
            
            let margin = char.size / 2;
            if (char.x < -margin) char.x = width + margin;
            if (char.x > width + margin) char.x = -margin;
            if (char.y < -margin) char.y = height + margin;
            if (char.y > height + margin) char.y = -margin;
            
            push(); 
            translate(char.x, char.y); 
            rotate(char.angle); 
            tint(255, 255); 
            image(char.img, 0, 0, char.size, char.size); 
            pop();
        }
    }
    
    drawNoiseRing(color, noiseTime) { 
        noFill(); 
        stroke(color[0], color[1], color[2], 150); 
        strokeWeight(6); 
        beginShape(); 
        for (let a = 0; a < TWO_PI; a += 0.1) { 
            let r = map(noise(cos(a) + 1, sin(a) + 1, noiseTime), 0, 1, 150, 250); 
            vertex(r * cos(a), r * sin(a)); 
        } 
        endShape(CLOSE); 
        
        stroke(255, 255, 255, 80); 
        strokeWeight(3); 
        beginShape(); 
        for (let a = 0; a < TWO_PI; a += 0.1) { 
            let r = map(noise(cos(a) + 10, sin(a) + 10, noiseTime), 0, 1, 140, 210); 
            vertex(r * cos(a), r * sin(a)); 
        } 
        endShape(CLOSE); 
    }

    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); 
        textAlign(CENTER, CENTER); 
        textSize(fontSize); 
        textFont('Arial'); 
        textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255, 255, 0); 
        noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); 
            let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; 
            let y = sin(angle - PI/2) * radius; 
            translate(x, y); 
            rotate(angle); 
            text(textString[i], 0, 0); 
            pop(); 
        } 
        pop(); 
    }

    windowResized() {
        super.windowResized(); 
        this.createWarningChars(30); 
    }
}

// 起動処理
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new EmergencyPulseDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); if (app) app.playBuzzer(); }
}
