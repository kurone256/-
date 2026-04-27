class InfoTechDesign extends BaseDesign {
    
    onSetup() {
        this.autoHideDuration = 0; 
        this.notification = { priority: 1, icon: '🔔', message: '' };
        this.techColor = { r: 0, g: 180, b: 255 };
        this.effect = new EffectTechRings(0, 0, this.techColor);
        this.imageRotation = 0;
        this.customImage = null;
        this.isIconVisible = false;
        this.iconShowTime = 0; // ★追加: 表示開始時間の記録用
    }

    // ★ 親クラスのメソッドをオーバーライド
    handleUpdateImage(assetPath) {
        if (!assetPath) return;
        
        // 親クラスの handleUpdateImage は呼ばず、独自に処理する
        // (これにより setTodoOpacity("0") が実行されず、ToDoが消えない)

        this.customImagePath = assetPath;
        try {
            loadImage('/ceiling-notification-system/data/' + assetPath, 
                (img) => {
                    this.customImage = img;
                    this.isIconVisible = true;
                    this.iconShowTime = millis(); // ★追加: 表示開始時間を記録
                },
                (e) => console.warn("画像読込失敗:", e)
            );
        } catch(e) {
            console.warn("Load Error:", e);
        }
    }

    drawContent() {
        this.effect.update();
        this.imageRotation += 0.01;

        this.effect.draw();

        push();
        noStroke();
        // 中心から広がる波紋
        for(let i = 0; i < 5; i++){
            fill(this.techColor.r, this.techColor.g, this.techColor.b, 20 - i * 3);
            ellipse(0, 0, 130 + i * 10, 130 + i * 10);
        }

        // ★追加: 5秒経過したらアイコンを非表示にする
        if (this.isIconVisible && millis() - this.iconShowTime > 5000) {
            this.isIconVisible = false;
        }

        if (this.isIconVisible) {
            push(); 
            rotate(this.imageRotation); 

            if (this.customImage) {
                tint(255, 230); 
                imageMode(CENTER);
                image(this.customImage, 0, 0, 200, 200); 
            } else {
                textAlign(CENTER, CENTER); 
                textFont('Arial'); 
                textSize(60); 
                fill(255); 
                noStroke(); 
                text(this.notification.icon, 0, 0);
            }
            pop(); 
        }
        pop();
    }
}

// ==========================================
// エフェクトクラス (Tech Rings)
// ==========================================
class EffectTechRings { 
    constructor(x, y, colorObj) {
        this.x = x; 
        this.y = y;
        this.c = colorObj;
        this.rot1 = 0; 
        this.rot2 = 0; 
        this.rot3 = 0;
    } 
    update() {
        this.rot1 += 0.005; 
        this.rot2 -= 0.01; 
        this.rot3 += 0.002; 
    } 
    draw() {
        push();
        translate(this.x, this.y);
        noFill();
        stroke(this.c.r, this.c.g, this.c.b);

        // 横長のリング状エフェクト
        strokeWeight(2); ellipse(0, 0, 1200, 100); 
        strokeWeight(2); ellipse(0, 0, 100, 1200); 

        // リング1
        push(); rotate(this.rot1); strokeWeight(4); 
        for(let i = 0; i < 360; i += 15) { 
            if (i % 30 === 0) arc(0, 0, 220, 220, radians(i), radians(i + 10)); 
        } 
        pop();

        // リング2
        push(); rotate(this.rot2); strokeWeight(8); strokeCap(SQUARE); 
        arc(0, 0, 300, 300, radians(0), radians(60));
        arc(0, 0, 300, 300, radians(120), radians(180));
        arc(0, 0, 300, 300, radians(240), radians(300)); 
        pop();

        // リング3 (外側の大きな円弧)
        push(); rotate(this.rot3); strokeWeight(15); strokeCap(SQUARE); 
        let segments = 40; let angleStep = 360 / segments;
        for(let i = 0; i < 360; i += angleStep) { 
            arc(0, 0, 900, 900, radians(i), radians(i + angleStep - 2)); 
        }
        strokeWeight(1); ellipse(0, 0, 930, 930); 
        pop();
        
        pop();
    } 
}
