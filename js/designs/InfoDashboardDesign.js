// ==========================================
// ファイル名: InfoDashboardDesign.js
// 依存ファイル: p5.js, p5.sound.js, BaseDesign.js
// ==========================================

// 子クラス: ダッシュボードデザイン
class InfoDashboardDesign extends BaseDesign {
    
    onSetup() {
        // 1. 設定
        this.autoHideDuration = 5000; 
        //this.notification = { priority: 1, icon: '🏋️', message: '筋トレの時間です' };

        // 2. 色定義
        this.mainColor = color(255, 165, 0);     
        this.midColor  = color(230, 126, 34, 200);  
        this.darkColor = color(45, 30, 20, 200);  
        this.grey      = color(150);
        this.white     = color(255);

        // 3. 独自変数
        this.rotateCW = 0;  // 時計回り用
        this.rotateCCW = 0; // 反時計回り用
        this.startTime = millis();
    }

    // 画像が更新された時のリセット処理
    onNotificationReceived() {
        this.startTime = millis();
        // 必要であれば回転もリセット
        // this.rotateCW = 0; 
        // this.rotateCCW = 0;
    }

    // キー入力時の処理 (親クラスのメソッドを拡張)
    // テスト用に 't' キーなどでゲージをリセットしたい場合に使用
    onKeyPress() {
        super.onKeyPress(); // 親クラスの処理（通知表示など）も維持
        if (key === 't' || key === 'T' || key === '3') {
            this.startTime = millis();
        }
    }

    drawContent() {
        // --- 更新処理 ---
        this.rotateCW += 0.01;   
        this.rotateCCW -= 0.015; 

        // --- 描画 ---
        
        // 1. 外側の点線リング (時計回り)
        this.drawDottedArc(250, 10, this.midColor, 40, 0.5, this.rotateCW);
        
        // 2. 内側の実線リング (反時計回り)
        push();
        rotate(this.rotateCCW); 
        noFill(); stroke(this.white); strokeWeight(8);
        arc(0, 0, 400, 400, -PI * 0.7, PI * 0.7); 
        stroke(this.mainColor); strokeWeight(8);
        arc(0, 0, 400, 400, PI * 0.7, PI * 0.7 + radians(70)); 
        pop();
        
        // 3. アイコンとテキスト (表示中のみ)
        // 親クラスのフラグ isIconVisible をチェック
        if (this.isIconVisible) {
            
            // 軌道上を回るアイコン位置計算
            let orbitRadius = 200;
            let orbitX = cos(this.rotateCW) * orbitRadius;
            let orbitY = sin(this.rotateCW) * orbitRadius;

            // アイコン描画
            if (this.customImage) {
                imageMode(CENTER); tint(255, 255);
                image(this.customImage, orbitX, orbitY, 90, 90);
            } else {
                textSize(70); fill(255); noStroke(); textAlign(CENTER, CENTER);
                text(this.notification.icon, orbitX, orbitY); 
            }

            // 中央のゲージ描画
            let duration = this.autoHideDuration; 
            
            let elapsed = millis() - this.startTime;
            // 非表示中はゲージを満タンに戻しておく（または0にする）
            if (!this.isIconVisible) elapsed = duration; 

            let progress = constrain(elapsed / duration, 0, 1); 
            
            let gaugeRadius = 100; 
            let gaugeWeight = 10;
            let startAngle = -PI / 2; 
            let endAngle = map(progress, 0, 1, startAngle, startAngle + TWO_PI);

            noFill(); stroke(this.grey, 50); strokeWeight(gaugeWeight);
            ellipse(0, 0, gaugeRadius * 2, gaugeRadius * 2);

            stroke(this.mainColor); strokeWeight(gaugeWeight);
            arc(0, 0, gaugeRadius * 2, gaugeRadius * 2, startAngle, endAngle);
            
            // テキスト描画 (親クラスのフラグ showCircleText をチェック)
            if (this.showCircleText) {
                // BaseDesignが受信したメッセージ (this.notification.message) を表示
                this.drawTextInCircle(this.notification.message, 140, this.rotateCCW * 0.3, 18);
            }
        }
    }

    // --- ヘルパー関数 ---
    drawDottedArc(radius, thickness, clr, numDots, arcLengthRatio, rotationOffset) {
        noFill(); stroke(clr); strokeWeight(thickness);
        let totalAngle = TWO_PI;
        let dotAngle = totalAngle / numDots;
        let arcAngle = dotAngle * arcLengthRatio;
        
        for (let i = 0; i < numDots; i++) {
            let start = dotAngle * i + rotationOffset; 
            arc(0, 0, radius * 2, radius * 2, start, start + arcAngle);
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
}

// ==========================================
// 起動処理 (単独実行用)
// ==========================================
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new InfoDashboardDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.keyPressed = function() { app.keyPressed(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); }
}
