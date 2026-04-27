class ImportantRippleDesign extends BaseDesign {
    
    // 画像読み込み処理
    preload() {
        super.preload();
        if (this.customImagePath) {
            this.customImage = loadImage(this.customImagePath);
        }
    }

    // 1. 初期設定
    onSetup() {
        // メッセージの上書き防止
        if (!this.notification) {
            this.notification = { priority: 2, icon: '🔔', message: '通知' };
        }

        // 基本設定
        this.autoHideDuration = 0; 
        this.priorityColors = { 2: [255, 165, 0] };
        this.iconSpin = 0;
        
        // エフェクト初期化
        let color = this.priorityColors[2];
        this.effect = new EffectRipple(0, 0, color);
    }

    // 画像更新時のフック
    onNotificationReceived() {
        let color = this.priorityColors[2];
        this.effect = new EffectRipple(0, 0, color);
    }

    // 2. 描画ロジック
    drawContent() {
        this.iconSpin += 0.05;
        if (this.effect) this.effect.update();

        // --- 描画 ---

        // 1. ベースUI (拡大縮小の影響を受ける)
        let standbyColor = this.priorityColors[2]; 
        
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); 
        ellipse(0, 0, 400, 400); 
        
        stroke(255, 255, 255, 80); 
        strokeWeight(3); 
        ellipse(0, 0, 350, 350); 
        
        fill(50, 60, 80, 30); 
        stroke(255, 255, 255, 60); 
        strokeWeight(2); 
        ellipse(0, 0, 180, 180); 

        // 回転するドット
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.rotation; 
            let dotX = cos(angle) * 175; 
            let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); 
            noStroke(); 
            ellipse(dotX, dotY, 6, 6); 
        } 
        
        // 2. エフェクトとアイコン
        if (this.isIconVisible) {
            // 波紋エフェクト (内部で拡大縮小を無効化して描画)
            if (this.effect) this.effect.draw();
            
            // アイコン描画
            push();
            rotate(this.iconSpin);
            
            if (this.customImage) {
                tint(255, 255); 
                imageMode(CENTER);
                image(this.customImage, 0, 0, 150, 150);
            } else {
                textAlign(CENTER, CENTER); textFont('Arial');
                textSize(80); fill(255); noStroke();
                text(this.notification.icon, 0, 0); 
            }
            pop();

            if (this.showCircleText) {
                this.drawTextInCircle(this.notification.message, 140, this.rotation, 18);
            }
        }
    }

    // ヘルパー関数
    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0); 
            pop(); 
        } pop(); 
    }
}

// ==========================================
// 波紋エフェクトクラス (ヘルパークラス)
// ==========================================
class EffectRipple { 
    constructor(x, y, color) {
        this.x = x; this.y = y; this.color = color; 
        this.rings = []; 
        this.spawnRate = 90; 
    } 
    
    update() {
        if (frameCount % this.spawnRate === 0) {
            this.rings.push({
                radius: 0,
                alpha: 200,
                thickness: 30 
            });
        }
        
        let maxDist = max(width, height) / 2;

        for (let i = this.rings.length - 1; i >= 0; i--) {
            let r = this.rings[i];
            r.radius += 1.5; 
            r.thickness = max(2, r.thickness * 0.99); 
            r.alpha = map(r.radius, 0, maxDist, 200, 0);
            
            if (r.radius > maxDist) {
                this.rings.splice(i, 1);
            }
        }
    } 
    
    draw() {
        // ★★★ 修正ポイント: 座標変換をリセットして全画面基準にする ★★★
        push();
        resetMatrix();
        translate(width / 2, height / 2); // 中心を再設定

        for (let r of this.rings) {
            noFill();
            stroke(255, 165, 0, r.alpha); 
            strokeWeight(r.thickness); 
            ellipse(0, 0, r.radius * 2, r.radius * 2);
        }
        pop();
        // ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★
    } 
}

// ==========================================
// 起動処理 (単独実行用)
// ==========================================
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new ImportantRippleDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); }
}
