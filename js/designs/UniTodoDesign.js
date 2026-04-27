class UniTodoDesign {
    constructor() {
        this.satellites = [];
        this.particles = [];
        this.iconImages = {};
        
        // --- 設定値 ---
        this.PRIORITY_COLORS = { LOW: [46, 204, 113], MEDIUM: [255, 255, 0], HIGH: [255, 165, 0], EMERGENCY: [255, 0, 0] };
        this.TIME_THRESHOLD = { LOW_TO_MEDIUM: 5 * 1000, MEDIUM_TO_HIGH: 10 * 1000, HIGH_TO_EMERGENCY: 15 * 1000 };
        this.SPIKE_TIME_THRESHOLDS_MS = [0, this.TIME_THRESHOLD.LOW_TO_MEDIUM, this.TIME_THRESHOLD.MEDIUM_TO_HIGH, this.TIME_THRESHOLD.HIGH_TO_EMERGENCY];
        
        // ウニパラメータ
        this.MAX_SPIKE_COUNT_INCREMENT = 4; 
        this.MAX_SPIKE_LENGTH_INCREMENT = 10; 
        this.SATELLITE_CORE_RADIUS = 120;

        // 中央のハブ
        this.mainHub = { x: 0, y: 0, radius: 200 }; 
        this.hubRotation = 0; // UIパーツの回転用

        // ★★★ 追加: 軌道の回転用変数 ★★★
        this.orbitRotationImp = 0;  // 重要（時計回り）
        this.orbitRotationInfo = 0; // 情報（反時計回り）

        this.ICON_MAPPING = {
            '✏️': 'study', 
            '💼': 'meeting', 
            '🧘': 'stretch', 
            '🧺': 'washer', 
            '✉️': 'message',
            '🗑️': 'gomi', 
            '🔔': 'intercom',
            '⏱️': 'microwave',
            '🧊': 'refrigerator'
        };

        this.loadImages();
        imageMode(CENTER);
    }

    loadImages() {
        try {
            const path = '/ceiling-notification-system/data/';
            this.iconImages['study']   = loadImage(path + 'study.png');
            this.iconImages['meeting'] = loadImage(path + 'meeting.png');
            this.iconImages['stretch'] = loadImage(path + 'stretch.png');
            this.iconImages['washer']  = loadImage(path + 'washer.png');
            this.iconImages['message'] = loadImage(path + 'email.png');
            this.iconImages['gomi'] = loadImage(path + 'gomi.png'); 
            this.iconImages['intercom'] = loadImage(path + 'bell.png');
            this.iconImages['microwave'] = loadImage(path + 'microwave.png');
            this.iconImages['refrigerator'] = loadImage(path + 'refrigerator.png');
        } catch (e) { console.warn("画像の読み込みに失敗:", e); }
    }

    // --- 描画メソッド ---
    draw() {
        // 回転角度の更新（ここで速度調整可能）
        this.orbitRotationImp  += 0.0015; // 時計回り (プラス)
        this.orbitRotationInfo -= 0.0015; // 反時計回り (マイナス)

        // 1. 背景エフェクト
        push();
        resetMatrix(); 
        this.updateAndDrawParticles(); 
        pop();

        // 2. メインUIとウニ
        push();
        translate(width / 2, height / 2);

        this.drawMainHubUI();       
        this.drawConnectionLines(); 
        this.drawSatellites();      

        pop();
    }

    // --- タスク追加（前回と同じ） ---
    addTask(icon, message, color, timeOffset = 0, category = 'general') {
        let isImportant = category.includes('important');
        let targetOrbitRadius = isImportant ? 500 : 1000;
        const SLOT_COUNT = isImportant ? 4 : 8; // 重要4、情報8
        const START_ANGLE = -HALF_PI; 
        
        let finalTargetX = 0, finalTargetY = 0, foundPosition = false;

        const findSlot = () => {
            for (let i = 0; i < SLOT_COUNT; i++) {
                let angle = START_ANGLE + (TWO_PI / SLOT_COUNT) * i;
                let tx = cos(angle) * targetOrbitRadius;
                let ty = sin(angle) * targetOrbitRadius;
                
                let occupied = false;
                for (let s of this.satellites) {
                    if (dist(tx, ty, s.targetX, s.targetY) < 100) {
                        occupied = true; break;
                    }
                }
                if (!occupied) return { x: tx, y: ty, found: true };
            }
            return { found: false };
        };

        let result = findSlot();
        if (!result.found && this.satellites.length > 0) {
            this.satellites.shift();
            result = findSlot();
        }

        if (result.found) {
            finalTargetX = result.x; finalTargetY = result.y;
        } else {
            finalTargetX = cos(START_ANGLE) * targetOrbitRadius;
            finalTargetY = sin(START_ANGLE) * targetOrbitRadius;
        }

        let startRadius = this.mainHub.radius + 10; 
        let startAngle = atan2(finalTargetY, finalTargetX);
        let startX = cos(startAngle) * startRadius; 
        let startY = sin(startAngle) * startRadius;
        
        let satellite = {
            x: startX, y: startY, 
            targetX: finalTargetX, targetY: finalTargetY, 
            icon: icon, 
            taskLabel: message, 
            originalColor: color, 
            timestamp: this.getCurrentTimeString(), 
            rotation: 0,
            createdTime: millis() - timeOffset, 
            animationProgress: 0, isAnimating: true, scale: 0.3, alpha: 100,
            category: category
        };
        
        this.satellites.push(satellite);
        this.createTransitionEffect(startX, startY, finalTargetX, finalTargetY, color);
    }
    
    // --- 接続線描画（回転対応） ---
    drawConnectionLines() {
        let currentTime = millis(); 
        for (let satellite of this.satellites) {
            let isImportant = (satellite.category && satellite.category.includes('important'));
            let rotationAngle = isImportant ? this.orbitRotationImp : this.orbitRotationInfo;

            push();
            rotate(rotationAngle); // ★ここで回転

            let elapsedTime = currentTime - satellite.createdTime;
            let displayColor = this.getGradationColor(elapsedTime);
            let lineAlpha = satellite.alpha || 255; 
            
            // 座標計算（回転済みの座標系に対して描画）
            let angle = atan2(satellite.y, satellite.x);
            let hubRadius = this.mainHub.radius;
            let satelliteRadius = this.SATELLITE_CORE_RADIUS;
            
            let hubConnectionX = cos(angle) * hubRadius; 
            let hubConnectionY = sin(angle) * hubRadius;
            let satelliteConnectionX = satellite.x - cos(angle) * satelliteRadius; 
            let satelliteConnectionY = satellite.y - sin(angle) * satelliteRadius;
            
            stroke(displayColor[0], displayColor[1], displayColor[2], lineAlpha * 0.24); 
            strokeWeight(2); 
            line(hubConnectionX, hubConnectionY, satelliteConnectionX, satelliteConnectionY);

            pop();
        }
    }

    // --- ウニ描画（回転対応） ---
    drawSatellites() {
        let currentTime = millis();
        
        for (let satellite of this.satellites) {
            // アニメーション更新
            if (satellite.isAnimating) {
                satellite.animationProgress += 0.02; 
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

            // --- 形状計算 ---
            let isImportant = (satellite.category && satellite.category.includes('important'));
            let elapsedTime = currentTime - satellite.createdTime;
            let currentSpikeCount = 0; 
            let currentSpikeLength = 0;
            let currentSpikeThickness = 0;
            let currentScale = satellite.scale;

            if (isImportant) {
                let spikeIncrement = 0;
                for(let i = 0; i < this.SPIKE_TIME_THRESHOLDS_MS.length; i++) {
                    if (elapsedTime >= this.SPIKE_TIME_THRESHOLDS_MS[i]) spikeIncrement = i; 
                }
                currentSpikeCount = 12 + (spikeIncrement * this.MAX_SPIKE_COUNT_INCREMENT);
                currentSpikeLength = 40 + (spikeIncrement * this.MAX_SPIKE_LENGTH_INCREMENT);
                currentSpikeThickness = 4 + (spikeIncrement * 2);

                if (!satellite.isAnimating) {
                    let pulseAmount = 0.1; 
                    let pulseSpeed = 0.008; 
                    currentScale = 1.0 + sin(currentTime * pulseSpeed) * pulseAmount;
                }
            }

            // --- 描画適用 ---
            push();
            
            // ★★★ ここで軌道の回転を適用 ★★★
            let orbitRotation = isImportant ? this.orbitRotationImp : this.orbitRotationInfo;
            rotate(orbitRotation); 
            
            // 衛星の位置へ移動（回転した座標系の中での移動）
            translate(satellite.x, satellite.y);
            
            // 衛星自体の回転（自転）＋拡大縮小
            scale(currentScale);
            satellite.rotation += 0.01; // 自転
            rotate(satellite.rotation); 
            
            let circleAlpha = satellite.alpha || 255;
            let displayColor = this.getGradationColor(elapsedTime);

            // 本体
            stroke(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.8); 
            strokeWeight(3); 
            fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha * 0.2); 
            ellipse(0, 0, this.SATELLITE_CORE_RADIUS * 2, this.SATELLITE_CORE_RADIUS * 2); 
            
            noStroke(); 
            fill(displayColor[0], displayColor[1], displayColor[2], circleAlpha); 
            
            // トゲ描画
            for (let j = 0; j < currentSpikeCount; j++) {
                let angle = (TWO_PI / currentSpikeCount) * j;
                let rootAngleOffset = radians(currentSpikeThickness / (this.SATELLITE_CORE_RADIUS * 2 * PI) * 360 / 2); 
                let rootX1 = cos(angle - rootAngleOffset) * this.SATELLITE_CORE_RADIUS;
                let rootY1 = sin(angle - rootAngleOffset) * this.SATELLITE_CORE_RADIUS;
                let rootX2 = cos(angle + rootAngleOffset) * this.SATELLITE_CORE_RADIUS;
                let rootY2 = sin(angle + rootAngleOffset) * this.SATELLITE_CORE_RADIUS;
                let tipX = cos(angle) * (this.SATELLITE_CORE_RADIUS + currentSpikeLength);   
                let tipY = sin(angle) * (this.SATELLITE_CORE_RADIUS + currentSpikeLength);
                triangle(rootX1, rootY1, rootX2, rootY2, tipX, tipY);
            }

            // アイコン
            let imgKey = this.ICON_MAPPING[satellite.icon];
            let img = this.iconImages[imgKey];
            if (img) {
                tint(255, circleAlpha);
                image(img, 0, 0, 200, 200); 
            } else {
                textAlign(CENTER, CENTER); textFont('Arial'); textSize(40); 
                fill(255, 255, 255, circleAlpha * 0.8); noStroke(); 
                text(satellite.icon, 0, 0);
            }
            pop(); 
        }
    }

    // --- メインUI ---
    drawMainHubUI() {
        this.hubRotation += 0.005;
        let standbyColor = [46, 204, 113]; 
        stroke(standbyColor[0], standbyColor[1], standbyColor[2], 150); 
        strokeWeight(6); noFill(); ellipse(0, 0, 400, 400); 
        stroke(255, 255, 255, 80); strokeWeight(3); ellipse(0, 0, 350, 350); 
        fill(50, 60, 80, 30); stroke(255, 255, 255, 60); strokeWeight(2); ellipse(0, 0, 180, 180); 
        for (let i = 0; i < 12; i++) { 
            let angle = (TWO_PI / 12) * i + this.hubRotation; 
            let dotX = cos(angle) * 175; let dotY = sin(angle) * 175; 
            fill(standbyColor[0], standbyColor[1], standbyColor[2], 100); noStroke(); ellipse(dotX, dotY, 6, 6); 
        } 
    }
    
    // --- ユーティリティ ---
    getGradationColor(elapsedTime) {
        const t = this.TIME_THRESHOLD;
        let c1, c2, amount;
        if (elapsedTime < t.LOW_TO_MEDIUM) { c1 = this.PRIORITY_COLORS.LOW; c2 = this.PRIORITY_COLORS.MEDIUM; amount = map(elapsedTime, 0, t.LOW_TO_MEDIUM, 0, 1); } 
        else if (elapsedTime < t.MEDIUM_TO_HIGH) { c1 = this.PRIORITY_COLORS.MEDIUM; c2 = this.PRIORITY_COLORS.HIGH; amount = map(elapsedTime, t.LOW_TO_MEDIUM, t.MEDIUM_TO_HIGH, 0, 1); } 
        else if (elapsedTime < t.HIGH_TO_EMERGENCY) { c1 = this.PRIORITY_COLORS.HIGH; c2 = this.PRIORITY_COLORS.EMERGENCY; amount = map(elapsedTime, t.MEDIUM_TO_HIGH, t.HIGH_TO_EMERGENCY, 0, 1); } 
        else { return this.PRIORITY_COLORS.EMERGENCY; }
        let ic = lerpColor(color(c1[0], c1[1], c1[2]), color(c2[0], c2[1], c2[2]), amount);
        return [red(ic), green(ic), blue(ic)];
    }

    updateAndDrawParticles() {
        push(); translate(width/2, height/2);
        for (let i = this.particles.length - 1; i >= 0; i--) { 
            let p = this.particles[i]; 
            p.x += p.vx; p.y += p.vy; p.life -= 2; p.size *= 0.98; 
            fill(p.color[0], p.color[1], p.color[2], p.life); noStroke(); 
            ellipse(p.x, p.y, p.size, p.size); 
            if (p.life <= 0) this.particles.splice(i, 1); 
        } 
        pop();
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
    
    getCurrentTimeString() { let now = new Date(); return now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0'); }
    removeOldestTask() { if (this.satellites.length > 0) this.satellites.shift(); }
    cleanup() { this.satellites = []; this.particles = []; }
}
