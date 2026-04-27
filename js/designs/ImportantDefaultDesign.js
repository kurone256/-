class ImportantDefaultDesign extends BaseDesign {
    
    // ★追加: 画像読み込み処理
    preload() {
        super.preload();
        // コントローラーから画像パスが渡されていたら読み込む
        if (this.customImagePath) {
            this.customImage = loadImage(this.customImagePath);
        }
    }

    // --- 初期設定 ---
    onSetup() {
        // 設定
        this.autoHideDuration = 0; // 重要なため自動削除なし
        this.priorityColors = { 2: [255, 165, 0], 1: [46, 204, 113] };
        this.iconSpin = 0;
        
        // メッセージの上書き防止 (コントローラーから渡された値を優先)
        if (!this.notification) {
            this.notification = { priority: 2, icon: '🔔', message: '通知' };
        }

        this.showCircleText = true;
        
        this.introEffect = null;
        this.notificationEffect = null;
        
        this.triggerIntro();
    }

    // --- 通知受信時 ---
    onNotificationReceived() {
        let color = this.priorityColors[2];
        this.notificationEffect = new this.EffectRadialBurst(0, 0, color, 12, 150);
    }

    triggerIntro() {
        let color = this.priorityColors[2];
        this.introEffect = new this.EffectTargetFocus(0, 0, color, 90, () => {
            this.introEffect = null; 
        });
    }

    // --- 描画処理 ---
    drawContent() {
        this.iconSpin += 0.05;
        
        // エフェクト更新
        if (this.introEffect) this.introEffect.update();
        if (this.notificationEffect) {
            this.notificationEffect.update();
            if (this.notificationEffect.isDone()) this.notificationEffect = null;
        }

        // 通知エフェクト描画 (バースト)
        if (this.notificationEffect) this.notificationEffect.draw(); 

        // 背景リング
        let standbyColor = this.priorityColors[1];
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); ellipse(0, 0, 400, 400); 
        stroke(255, 255, 255, 80); strokeWeight(3); ellipse(0, 0, 350, 350); 
        fill(50, 60, 80, 30); stroke(255, 255, 255, 60); strokeWeight(2); ellipse(0, 0, 180, 180); 

        // 周囲のドット
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.rotation; 
            let dotX = cos(angle) * 175; 
            let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); 
            noStroke(); ellipse(dotX, dotY, 6, 6); 
        } 

        // アイコン＆テキスト表示
        if (this.isIconVisible) {
            let color = this.priorityColors[2];
            this.drawGlow(color, 300);
            
            push(); 
            rotate(this.iconSpin); 
            
            if (this.customImage) {
                tint(255, 255); imageMode(CENTER);
                image(this.customImage, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); textSize(80); fill(255); noStroke(); 
                text(this.notification.icon, 0, 0); 
            }
            pop();
            
            if (this.showCircleText) {
                this.drawTextInCircle(this.notification.message, 140, this.rotation * 2, 18);
            }
        }
        
        // イントロエフェクト描画 (ターゲットサークル)
        if (this.introEffect) this.introEffect.draw();
    }

    // --- ヘルパーメソッド ---

    drawGlow(color, size) { 
        for (let r = size; r > 0; r -= 20) { 
            fill(color[0], color[1], color[2], 255 * (1 - r / size) * 0.1); 
            noStroke(); ellipse(0, 0, r, r); 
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

    // --- 内部エフェクトクラス定義 ---
    
    // ★修正ポイント: 拡大縮小の影響を受けないターゲットエフェクト
    EffectTargetFocus = class { 
        constructor(x, y, color, frames, cb) { 
            this.x = x; this.y = y; this.color = color; this.maxFrames = frames; 
            this.currentFrame = 0; this.onComplete = cb; this.radius = 200; 
        } 
        update() { 
            this.currentFrame++; 
            if (this.currentFrame > this.maxFrames && this.onComplete) { 
                this.onComplete(); this.onComplete = null; 
            } 
        } 
        draw() { 
            let p = this.currentFrame / this.maxFrames; 
            let ep = p < 0.5 ? 4*p*p*p : 1-pow(-2*p+2, 3)/2; 
            
            // 画面の対角線サイズ等を基準に、確実に画面外から来るサイズを計算
            let startSize = Math.max(width, height) * 1.5;
            let d = lerp(startSize, this.radius*2, ep); 
            
            let a = lerp(200, 255, p); 
            let lw = lerp(10, 2, ep); 
            
            push(); 
            
            // ★★★ ここが重要: 座標変換をリセットして全画面基準にする ★★★
            resetMatrix(); 
            translate(width / 2, height / 2); // 中心を(0,0)に再設定
            // ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★

            noFill(); stroke(this.color[0], this.color[1], this.color[2], a); strokeWeight(lw); 
            ellipse(0,0,d,d); 
            
            let l = d/2+50; let g = d/2*0.1; 
            line(0,-l,0,-g); line(0,l,0,g); line(-l,0,-g,0); line(l,0,g,0); 
            
            strokeWeight(lw*0.5); ellipse(0,0,d*0.7,d*0.7); 
            
            pop(); 
        } 
    }

    EffectRadialBurst = class { 
        constructor(x, y, color, count, len) { 
            this.x = x; this.y = y; this.color = color; this.count = count; 
            this.maxLength = len; this.ap = 0; this.radius = 200; 
        } 
        update() { this.ap += 0.05; } 
        isDone() { return this.ap > 1; } 
        draw() { 
            let ep = 1 - pow(1 - this.ap, 3); 
            let len = lerp(0, this.maxLength, ep); 
            let a = lerp(255, 0, ep); 
            push(); stroke(this.color[0], this.color[1], this.color[2], a); strokeWeight(4); 
            for(let i=0; i<this.count; i++){ 
                let ang = (TWO_PI/this.count)*i; 
                let x1 = cos(ang)*(this.radius*0.8); let y1 = sin(ang)*(this.radius*0.8); 
                let x2 = cos(ang)*(this.radius+len); let y2 = sin(ang)*(this.radius+len); 
                line(x1,y1,x2,y2); 
            } pop(); 
        } 
    }
}

if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new ImportantDefaultDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
}
