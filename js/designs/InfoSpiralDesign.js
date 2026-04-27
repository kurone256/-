// ==========================================
// ファイル名: InfoSpiralDesign.js
// ==========================================

class InfoSpiralDesign extends BaseDesign {
    
    // --- 初期設定 ---
    onSetup() {
        // 1. 設定
        this.autoHideDuration = 5000; 
        //this.notification = { priority: 1, icon: '🏋️', message: '情報' };
        this.PRIORITY_COLORS = { 1: [46, 204, 113] }; 

        // 2. 独自変数
        this.iconSpin = 0;
        this.iconAlpha = 0;
        this.introEffect = null;
        this.isVisible = false; // エフェクト中はメインを表示しない
        
        // 初回起動時のエフェクト発動
        this.triggerIntro();
    }

    // --- 通知更新時 ---
    onNotificationReceived() {
        this.triggerIntro();
    }

    triggerIntro() {
        // 親クラスのメソッドがあれば呼ぶ
        if (this.setTodoOpacity) this.setTodoOpacity("0"); 
        
        this.isVisible = false; 
        
        // スパイラルエフェクト開始
        let color = this.PRIORITY_COLORS[1];
        
        this.introEffect = new EffectSpiralIntro(color, () => {
            // 完了時のコールバック
            this.isVisible = true; 
            if (this.setTodoOpacity) this.setTodoOpacity("1"); 
            this.introEffect = null; 
            this.iconAlpha = 0;
        });
    }

    // --- 描画ループ ---
    drawContent() {
        // --- 更新処理 ---
        if (this.introEffect) this.introEffect.update();
        
        if (this.isVisible) {
            this.iconSpin += 0.05;
            if (this.iconAlpha < 255) this.iconAlpha += 3;
        }
        
        // --- 描画処理 ---

        // 1. イントロエフェクト (内部で resetMatrix しているので全画面表示)
        if (this.introEffect) this.introEffect.draw();
        
        // 2. メインUI (エフェクト終了後に表示・ここは拡大縮小の影響を受ける)
        if (this.isVisible) {
            let standbyColor = this.PRIORITY_COLORS[1];
            
            // 背景の円装飾
            stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); strokeWeight(6); noFill(); 
            ellipse(0, 0, 400, 400); 
            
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

            // アイコンとテキスト (表示中のみ)
            if (this.isIconVisible) {
                push();
                rotate(this.iconSpin); 
                
                // コントローラーから画像が渡されている場合 (this.customImage)
                if (this.customImage) {
                    tint(255, this.iconAlpha); imageMode(CENTER);
                    image(this.customImage, 0, 0, 150, 150);
                } else {
                    textAlign(CENTER, CENTER); textFont('Arial'); textSize(80); fill(255, this.iconAlpha); noStroke();
                    text(this.notification.icon, 0, 0); 
                }
                pop();
                
                if (this.showCircleText) {
                    // 親クラスから受け取ったメッセージを表示
                    this.drawTextInCircle(this.notification.message, 140, this.rotation * 2, 18);
                }
            }
        }
    }

    // --- ヘルパー関数 ---
    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; fill(255); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); pop(); 
        } pop(); 
    }
}

// ==========================================
// エフェクトクラス
// ==========================================
class EffectSpiralIntro { 
    constructor(color, onCompleteCallback) {
        this.color = color; 
        this.onComplete = onCompleteCallback;
        this.progress = 0;
        this.duration = 100; 
        this.trail = []; 
        this.isDone = false;
    } 
    
    update() {
        if (this.isDone) return;
        this.progress++;
        let t = this.progress / this.duration;
        let easedT = 1 - pow(1 - t, 3); 
        
        // ★修正: 画面サイズを取得して、確実に画面外からスパイラルさせる
        // (resetMatrixするので、width/height は実際の画面ピクセル数になります)
        let startRadius = Math.max(width, height) * 0.8; 
        let currentRadius = lerp(startRadius, 0, easedT); 
        
        let currentAngle = t * 12 * TWO_PI; 
        let x = cos(currentAngle) * currentRadius;
        let y = sin(currentAngle) * currentRadius;
        
        this.trail.push({ x: x, y: y, life: 100 });
        
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].life -= 1.5;
            if (this.trail[i].life <= 0) { 
                this.trail.splice(i, 1); 
            }
        }
        
        if (this.progress >= this.duration) {
            this.isDone = true;
            if (this.onComplete) { this.onComplete(); }
        }
    } 
    
    draw() {
        // ★★★ 修正: 座標変換をリセットして全画面基準にする ★★★
        push();
        resetMatrix();
        translate(width / 2, height / 2); // 中心を再設定

        noStroke();
        for (let p of this.trail) {
            let size = map(p.life, 0, 100, 2, 25);
            fill(this.color[0], this.color[1], this.color[2], p.life * 2); 
            ellipse(p.x, p.y, size, size);
        }
        if (!this.isDone && this.trail.length > 0) {
            let head = this.trail[this.trail.length - 1];
            noFill(); stroke(255, 150); strokeWeight(3); ellipse(head.x, head.y, 40, 40);
            noStroke(); fill(255); ellipse(head.x, head.y, 15, 15);
        }

        pop();
        // ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★
    } 
}

// 起動処理（単独実行用・念のため追加）
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new InfoSpiralDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
}
