class RandomTodoDesign {
    constructor() {
        this.satellites = [];
        this.particles = [];
        this.iconImages = {};
        
        // --- 設定値 ---
        this.PRIORITY_COLORS = { LOW: [46, 204, 113], MEDIUM: [255, 255, 0], HIGH: [255, 165, 0], EMERGENCY: [255, 0, 0] };
        this.TIME_THRESHOLD = { LOW_TO_MEDIUM: 5 * 1000, MEDIUM_TO_HIGH: 10 * 1000, HIGH_TO_EMERGENCY: 15 * 1000 };
        
        // 中央のハブ
        this.mainHub = { x: 0, y: 0, radius: 200 }; 

        this.ICON_MAPPING = {
            '✏️': 'study',
            '💼': 'meeting',
            '🧘': 'stretch',
            '🧺': 'washer'
        };

        this.loadImages();
        imageMode(CENTER);
    }

    loadImages() {
        try {
            this.iconImages['study']   = loadImage('/ceiling-notification-system/data/study.png');
            this.iconImages['meeting'] = loadImage('/ceiling-notification-system/data/meeting.png');
            this.iconImages['stretch'] = loadImage('/ceiling-notification-system/data/stretch.png');
            this.iconImages['washer'] = loadImage('/ceiling-notification-system/data/washer.png');
        } catch (e) {
            console.warn("画像の読み込みに失敗:", e);
        }
    }

    // --- 描画メソッド ---
    draw() {
        push();
        translate(width / 2, height / 2); // 画面中央を原点に

        this.updateParticles();
        // Techデザインには接続線(drawConnectionLines)がないため呼び出さない
        this.drawSatellites();      

        pop();
    }

    // --- タスク追加 ---
    addTask(icon, message, color, timeOffset = 0) {
        let satelliteCount = this.satellites.length;
        
        // ターゲット距離
        let targetRadius = 400 + satelliteCount * 80; 
        
        // 角度計算
        let angle = (TWO_PI / max(8, satelliteCount + 1)) * satelliteCount + random(-0.3, 0.3);
        
        // ターゲット座標 (中心基準)
        let targetX = cos(angle) * targetRadius; 
        let targetY = sin(angle) * targetRadius; 
        
        // 画面端の制限 (中心基準)
        let margin = 80;
        let halfW = width / 2;
        let halfH = height / 2;
        targetX = constrain(targetX, -halfW + margin, halfW - margin);
        targetY = constrain(targetY, -halfH + margin, halfH - margin);
        
        let satellite = {
            x: targetX, y: targetY, // 移動アニメーションがないので現在地＝目標地
            targetX: targetX, targetY: targetY, 
            icon: icon, 
            taskLabel: message, 
            originalColor: color, 
            timestamp: this.getCurrentTimeString(), 
            rotation: 0,
            createdTime: millis() - timeOffset, 
            animationProgress: 0, 
            isAnimating: true, 
            scale: 1.0, 
            alpha: 0, // 透明から開始
        };
        
        this.satellites.push(satellite);
        this.createTransitionEffect(targetX, targetY, targetX, targetY, color); 
    }
    
    removeOldestTask() {
        if (this.satellites.length > 0) { 
            this.satellites.shift(); 
        } 
    }
    
    cleanup() {
        this.satellites = [];
        this.particles = [];
    }

    // --- 内部ロジック ---

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) { 
            let p = this.particles[i]; 
            p.x += p.vx; p.y += p.vy; p.life -= 2; p.size *= 0.98; 
            fill(p.color[0], p.color[1], p.color[2], p.life); noStroke(); 
            ellipse(p.x, p.y, p.size, p.size); 
            if (p.life <= 0) this.particles.splice(i, 1); 
        } 
    }
    
    drawSatellites() {
        let currentTime = millis();
        
        for (let satellite of this.satellites) {
            satellite.rotation += 0.01; // 常時回転
            
            // フェードインアニメーション
            if (satellite.isAnimating) {
                satellite.animationProgress += 0.0015; 
                let easeProgress = 1 - Math.pow(1 - satellite.animationProgress, 3);
                
                satellite.alpha = lerp(0, 255, easeProgress);

                if (satellite.animationProgress >= 1) { 
                    satellite.isAnimating = false; 
                    satellite.alpha = 255; 
                }
            }
            
            push();
            translate(satellite.x, satellite.y);
            
            let elapsedTime = currentTime - satellite.createdTime;
            let displayColor = this.getPriorityColor(elapsedTime); 
            let circleAlpha = satellite.alpha || 255;
            
            // 外側の大きな円
            stroke(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.6); 
            strokeWeight(3); 
            fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.1); 
            ellipse(0, 0, 250, 250); 

            push();
            // ★ 画像・テキストを自転させる
            rotate(satellite.rotation); 
            
            let imgKey = this.ICON_MAPPING[satellite.icon];
            let img = this.iconImages[imgKey];

            if (img) {
                tint(255, circleAlpha); 
                image(img, 0, 0, 180, 180);
            } else {
                textAlign(CENTER, CENTER); 
                textFont('Arial'); 
                textSize(50); 
                fill(255, 255, 255, circleAlpha * 0.9); 
                noStroke(); 
                text(satellite.icon, 0, 0);
            }
            pop();

            // 周囲のドット
            for (let j = 0; j < 6; j++) { 
                let angle = (TWO_PI / 6) * j + satellite.rotation; 
                let dotX = cos(angle) * 30; 
                let dotY = sin(angle) * 30; 
                fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.4); 
                noStroke(); 
                ellipse(dotX, dotY, 3, 3); 
            } 
            pop();
        }
    }

    getPriorityColor(elapsedTime) {
        if (elapsedTime >= this.TIME_THRESHOLD.HIGH_TO_EMERGENCY) { return this.PRIORITY_COLORS.EMERGENCY; } 
        else if (elapsedTime >= this.TIME_THRESHOLD.MEDIUM_TO_HIGH) { return this.PRIORITY_COLORS.HIGH; } 
        else if (elapsedTime >= this.TIME_THRESHOLD.LOW_TO_MEDIUM) { return this.PRIORITY_COLORS.MEDIUM; } 
        else { return this.PRIORITY_COLORS.LOW; }
    }

    createTransitionEffect(fromX, fromY, toX, toY, color) { 
        for (let i = 0; i < 15; i++) { 
            let t = i / 15; 
            this.particles.push({ 
                x: lerp(fromX, toX, t), y: lerp(fromY, toY, t), 
                vx: random(-1, 1), vy: random(-1, 1), 
                color: color, life: 255, size: random(3, 8) 
            }); 
        } 
    }

    getCurrentTimeString() { 
        let now = new Date(); 
        return now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0'); 
    }
}
