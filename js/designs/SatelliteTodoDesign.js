// ==========================================
// ファイル名: SatelliteTodoDesign.js
// ==========================================

class SatelliteTodoDesign {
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
        translate(width / 2, height / 2);

        this.updateParticles();
        this.drawConnectionLines(); 
        this.drawSatellites();      

        pop();
    }

    // --- タスク追加 ---
    addTask(icon, message, color, timeOffset = 0) {
        let satelliteCount = this.satellites.length;
        
        // 角度
        let angle = (TWO_PI / max(8, satelliteCount + 1)) * satelliteCount + random(-0.3, 0.3);
        
        // ★修正: 楕円軌道計算 (画面サイズに合わせて半径を変える)
        let orbitX = width * 0.4;
        let orbitY = height * 0.4;
        // 最低半径の確保 (ハブ半径200 + 衛星半径100 + 余白)
        orbitX = max(orbitX, 350);
        orbitY = max(orbitY, 350);

        let targetX = cos(angle) * orbitX;
        let targetY = sin(angle) * orbitY;
        
        // ★修正: 画面端制限と中央ガード
        let margin = 100; // 画面端の余白
        let halfW = width / 2;
        let halfH = height / 2;
        
        // 1. まず画面内に収める
        targetX = constrain(targetX, -halfW + margin, halfW - margin);
        targetY = constrain(targetY, -halfH + margin, halfH - margin);

        // 2. 中央に近すぎる場合は外に押し出す (中央UI被り防止)
        let distFromCenter = dist(0, 0, targetX, targetY);
        let minSafeDist = 300; // 中央ハブ(200) + 衛星サイズ/2 + マージン
        
        if (distFromCenter < minSafeDist) {
            let pushAngle = atan2(targetY, targetX);
            targetX = cos(pushAngle) * minSafeDist;
            targetY = sin(pushAngle) * minSafeDist;
        }

        // 開始位置
        let startRadius = this.mainHub.radius + 10; 
        let startAngle = atan2(targetY, targetX);
        let startX = cos(startAngle) * startRadius; 
        let startY = sin(startAngle) * startRadius;
        
        let satellite = {
            x: startX, y: startY, targetX: targetX, targetY: targetY, 
            icon: icon, 
            taskLabel: message, 
            originalColor: color, 
            timestamp: this.getCurrentTimeString(), 
            rotation: 0,
            createdTime: millis() - timeOffset, 
            animationProgress: 0, isAnimating: true, scale: 0.3, alpha: 100,
        };
        
        this.satellites.push(satellite);
        this.createTransitionEffect(startX, startY, targetX, targetY, color);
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
    
    // リサイズ対応
    windowResized() {
        // 必要なら既存のサテライトの位置を再計算する処理をここに追加できます
    }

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
            satellite.rotation += 0.01; 

            // アニメーション
            if (satellite.isAnimating) {
                satellite.animationProgress += 0.008; 
                let easeProgress = 1 - Math.pow(1 - satellite.animationProgress, 3);
                satellite.x = lerp(satellite.x, satellite.targetX, easeProgress); 
                satellite.y = lerp(satellite.y, satellite.targetY, easeProgress);
                satellite.scale = lerp(satellite.scale, 1.0, easeProgress); 
                satellite.alpha = lerp(satellite.alpha, 255, easeProgress);
                if (satellite.animationProgress >= 1) {
                    satellite.isAnimating = false;
                    satellite.x = satellite.targetX;
                    satellite.y = satellite.targetY;
                    satellite.scale = 1.0;
                    satellite.alpha = 255;
                }
            }
            
            push();
            translate(satellite.x, satellite.y);
            scale(satellite.scale);
            
            let elapsedTime = currentTime - satellite.createdTime;
            let displayColor = this.getPriorityColor(elapsedTime); 
            let circleAlpha = satellite.alpha || 255;
            
            // 1. 大きな円
            stroke(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.6); 
            strokeWeight(3); 
            fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.1); 
            ellipse(0, 0, 200, 200); 
            
            // 2. アイコン / 画像 (回転あり)
            push();
            rotate(satellite.rotation); 
            let imgKey = this.ICON_MAPPING[satellite.icon];
            let img = this.iconImages[imgKey];
            if (img) {
                tint(255, circleAlpha);
                image(img, 0, 0, 140, 140); 
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); textSize(80); 
                fill(255, 255, 255, circleAlpha * 0.9); noStroke(); 
                text(satellite.icon, 0, 0);
            }

            // 3. 周囲のドット
            for (let j = 0; j < 6; j++) { 
                let angle = (TWO_PI / 6) * j; 
                let dotX = cos(angle) * 60; 
                let dotY = sin(angle) * 60; 
                fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.4); 
                noStroke(); ellipse(dotX, dotY, 6, 6); 
            } 
            pop(); // 回転終了

            pop(); // 衛星終了
        }
    }
    
    drawConnectionLines() {
        let currentTime = millis(); 
        let hubRadius = this.mainHub.radius; 
        for (let satellite of this.satellites) {
            let elapsedTime = currentTime - satellite.createdTime;
            let displayColor = this.getPriorityColor(elapsedTime);
            let lineAlpha = satellite.alpha || 255; 
            let angle = atan2(satellite.y, satellite.x);
            let hubConnectionX = cos(angle) * hubRadius; 
            let hubConnectionY = sin(angle) * hubRadius;
            stroke(displayColor[0], displayColor[1], displayColor[2], lineAlpha * 0.24); 
            strokeWeight(2); 
            let steps = 30; 
            for (let j = 0; j < steps; j += 2) { 
                let t1 = j / steps; let t2 = (j + 1) / steps; 
                let x1 = lerp(hubConnectionX, satellite.x, t1); 
                let y1 = lerp(hubConnectionY, satellite.y, t1); 
                let x2 = lerp(hubConnectionX, satellite.x, t2); 
                let y2 = lerp(hubConnectionY, satellite.y, t2); 
                line(x1, y1, x2, y2); 
            }
        }
    }

    getPriorityColor(elapsedTime) {
        if (elapsedTime >= this.TIME_THRESHOLD.HIGH_TO_EMERGENCY) return this.PRIORITY_COLORS.EMERGENCY;
        if (elapsedTime >= this.TIME_THRESHOLD.MEDIUM_TO_HIGH) return this.PRIORITY_COLORS.HIGH;
        if (elapsedTime >= this.TIME_THRESHOLD.LOW_TO_MEDIUM) return this.PRIORITY_COLORS.MEDIUM;
        return this.PRIORITY_COLORS.LOW;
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
