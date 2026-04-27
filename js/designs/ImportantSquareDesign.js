class ImportantSquareDesign extends BaseDesign {
    
    // 画像読み込み処理
    preload() {
        super.preload();
        if (this.customImagePath) {
            this.customImage = loadImage(this.customImagePath);
        }
    }

    onSetup() {
        // メッセージの上書き防止
        if (!this.notification) {
            this.notification = { priority: 2, icon: '🔔', message: '通知' };
        }

        // 基本設定
        this.autoHideDuration = 0; 
        this.priorityColor = [255, 165, 0];
        
        this.squareLayers = [];
        this.spawnTimer = 0;
        this.iconSpin = 0;
        
        // ★修正: 収束エフェクトの時間 (3秒)
        this.effectDuration = 3000; 

        this.resetAnimation();
    }

    // 画像更新時のフック
    onNotificationReceived() {
        this.resetAnimation();
    }

    resetAnimation() {
        this.startTime = millis();
        this.squareLayers = [];
        // 最初の一発目を生成
        this.squareLayers.push(new RecursiveSquaresLayer(this.priorityColor));
        this.spawnTimer = 0;
        this.rotation = 0;
    }

    // 描画ロジック
    drawContent() {
        this.iconSpin += 0.005;
        let elapsed = millis() - this.startTime;

        // -------------------------------------------
        // 1. エフェクト制御 (最初の3秒間だけ生成)
        // -------------------------------------------
        if (elapsed < this.effectDuration) {
            this.spawnTimer++;
            // 生成頻度調整 (少し早めに次々出す)
            if (this.spawnTimer >= 25) {
                this.squareLayers.push(new RecursiveSquaresLayer(this.priorityColor));
                this.spawnTimer = 0;
            }
        }

        // エフェクト更新・描画
        for (let i = this.squareLayers.length - 1; i >= 0; i--) {
            this.squareLayers[i].update();
            this.squareLayers[i].draw(); 
            if (this.squareLayers[i].isDone) this.squareLayers.splice(i, 1);
        }

        // -------------------------------------------
        // 2. メインUI表示 (3秒経過後に表示)
        // -------------------------------------------
        if (elapsed >= this.effectDuration) {
            
            // フェードイン (3.0秒〜3.3秒ですばやく表示)
            let uiAlpha = map(elapsed, this.effectDuration, this.effectDuration + 300, 0, 1);
            uiAlpha = constrain(uiAlpha, 0, 1);

            let c = this.priorityColor;
            
            // UI描画
            noFill();
            stroke(c[0], c[1], c[2], 100 * uiAlpha); strokeWeight(2); ellipse(0, 0, 550, 550);
            stroke(c[0], c[1], c[2], 60 * uiAlpha); strokeWeight(6); ellipse(0, 0, 580, 580);

            for (let i = 0; i < 16; i++) { 
                let angle = (TWO_PI / 16) * i + this.rotation * 0.5; 
                let x = cos(angle) * 290; let y = sin(angle) * 290; 
                fill(c[0], c[1], c[2], 150 * uiAlpha); noStroke(); ellipse(x, y, 6, 6); 
            } 

            if (this.isIconVisible) {
                push();
                rotate(this.iconSpin);
                
                if (this.customImage) {
                    tint(255, 255 * uiAlpha); 
                    imageMode(CENTER); 
                    image(this.customImage, 0, 0, 180, 180);
                } else {
                    textAlign(CENTER, CENTER); textFont('Arial');
                    textSize(80); fill(255, 255 * uiAlpha); noStroke();
                    text(this.notification.icon, 0, 0); 
                }
                pop();

                if (this.showCircleText) {
                    this.drawTextInCircle(this.notification.message, 220, this.rotation, 18, 255 * uiAlpha);
                }
            }
        }
    }

    drawTextInCircle(textString, radius, rotation, fontSize, alphaVal) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255, alphaVal); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); pop(); 
        } pop(); 
    }
}

// ==========================================
// ヘルパークラス: RecursiveSquaresLayer
// ==========================================
class RecursiveSquaresLayer {
    constructor(color) {
        this.color = color; 
        this.progress = 0; 
        this.duration = 150; // 少し速くして3秒内に収まりやすく調整
        this.baseSize = 50; 
        this.numSquares = 8; 
        this.angleStep = 0.15;  
        this.globalRotation = random(TWO_PI); 
        this.isDone = false;
    }
    
    update() {
        this.progress += 1 / this.duration;
        this.globalRotation -= 0.025; 
        if (this.progress >= 1.0) this.isDone = true;
    }
    
    draw() {
        push();
        resetMatrix();
        translate(width / 2, height / 2); 

        // 収束アニメーション (1.0 -> 0.0)
        let inverseProgress = 1.0 - this.progress;
        let currentScale = pow(inverseProgress + 0.01, 3) * 8.0; 
        
        let alpha = 255;
        if (this.progress < 0.2) alpha = map(this.progress, 0, 0.2, 0, 255); 
        else if (this.progress > 0.8) alpha = map(this.progress, 0.8, 1.0, 255, 0); 
        
        let c = this.color;
        noFill(); stroke(c[0], c[1], c[2], alpha); strokeWeight(3 / currentScale); 
        
        push(); 
        rotate(this.globalRotation); scale(currentScale);
        let size = this.baseSize;
        for (let i = 0; i < this.numSquares; i++) {
            rotate(this.angleStep); rect(0, 0, size, size); size *= 1.15; 
            stroke(c[0], c[1], c[2], alpha * map(i, 0, this.numSquares, 1, 0.3));
        }
        pop();

        pop();
    }
}

if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new ImportantSquareDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); }
}
