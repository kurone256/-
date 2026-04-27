class InfoDefaultDesign extends BaseDesign {
    
    // --- 初期設定 ---
    onSetup() {
        // 1. 設定
        this.autoHideDuration = 5000; 
        this.PRIORITY_COLORS = { 1: [46, 204, 113] }; // 緑色

        // 2. 独自変数
        this.iconSpin = 0;
        this.notificationEffect = null;
        
        // 初期エフェクト発動
        this.triggerEffect();
    }

    // --- 通知受信時の処理 ---
    onNotificationReceived() {
        this.triggerEffect();
    }
    
    triggerEffect() {
        // クラス内定義のエフェクトを使うため this. をつける
        this.notificationEffect = new this.EffectImplode(0, 0, this.PRIORITY_COLORS[1], 120); // 速度調整(少し速く)
    }

    // --- 描画処理 ---
    drawContent() {
        // アニメーション更新
        this.iconSpin += 0.05;
        if (this.notificationEffect) {
            this.notificationEffect.update();
            if (this.notificationEffect.isDone()) this.notificationEffect = null;
        }

        // 1. エフェクト描画 (内部で resetMatrix しているので全画面に描画される)
        if (this.notificationEffect) this.notificationEffect.draw();
        
        // 2. 背景の円デザイン (ここは拡大縮小の影響を受ける)
        let standbyColor = this.PRIORITY_COLORS[1];
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); ellipse(0, 0, 400, 400); 
        
        stroke(255, 255, 255, 80); strokeWeight(3); ellipse(0, 0, 350, 350); 
        fill(50, 60, 80, 30); stroke(255, 255, 255, 60); strokeWeight(2); ellipse(0, 0, 180, 180); 
        
        // 回転するドット
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.rotation; 
            let dotX = cos(angle) * 175; 
            let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); noStroke(); 
            ellipse(dotX, dotY, 6, 6); 
        } 
        
        // 3. アイコンとテキスト (表示中のみ)
        if (this.isIconVisible) {
            let color = this.PRIORITY_COLORS[1];
            this.drawGlow(color, 300);
            
            push();
            rotate(this.iconSpin); 
            
            if (this.customImage) {
                tint(255, 255); imageMode(CENTER);
                image(this.customImage, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textSize(80); fill(255); noStroke(); 
                text(this.notification.icon, 0, 0); 
            }
            pop();
            
            // 親クラスの変数(this.showCircleText)を見て表示切替
            if (this.showCircleText) {
                this.drawTextInCircle(this.notification.message, 140, this.rotation * 2, 18);
            }
        }
    }

    // --- ヘルパー関数 ---
    drawGlow(color, size) { 
        for (let r = size; r > 0; r -= 20) { 
            fill(color[0], color[1], color[2], 255 * (1 - r / size) * 0.1); noStroke(); ellipse(0, 0, r, r); 
        } 
    }
    
    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; fill(255); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); pop(); 
        } pop(); 
    }

    // --- エフェクトクラス (内部定義) ---
    EffectImplode = class { 
        constructor(x, y, color, frames) { 
            this.x = x; this.y = y; this.color = color; this.maxFrames = frames; 
            this.currentFrame = 0; this.radius = 200; 
            
            // ★追加設定: 3重の円を作るための設定
            this.ringCount = 3;  // 円の数
            this.delay = 15;     // ずらすフレーム数
        } 
        
        update() { this.currentFrame++; } 
        
        // 全部のリングが終わるまで生存させる
        isDone() { 
            return this.currentFrame > this.maxFrames + (this.ringCount * this.delay); 
        } 
        
        draw() { 
            // 座標変換をリセットして全画面基準にする
            push();
            resetMatrix();
            translate(width / 2, height / 2); 

            // ★ 3つの円をループで描画
            for (let i = 0; i < this.ringCount; i++) {
                // 各リングの現在時間を計算（iが増えるほど開始が遅れる）
                let ringTime = this.currentFrame - (i * this.delay);

                // まだ始まっていない、または終わったリングは描画しない
                if (ringTime < 0 || ringTime > this.maxFrames) continue;

                let progress = ringTime / this.maxFrames; 
                let easeProgress = 1 - pow(1 - progress, 3); 
                
                // 画面サイズに合わせて開始サイズを決定
                let startSize = max(width, height) * 1.5;
                let d = lerp(startSize, this.radius * 2, easeProgress); 
                
                let alpha = lerp(200, 0, progress); 
                noFill(); stroke(this.color[0], this.color[1], this.color[2], alpha); 
                strokeWeight(10); ellipse(0, 0, d, d); 
            }

            pop();
        } 
    }
}
