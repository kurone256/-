// ==========================================
// ファイル名: TechBlueTodoDesign.js
// ==========================================

class TechBlueTodoDesign {
    constructor() {
        this.satellites = [];
        this.particles = [];
        this.iconImages = {};
        
        // 設定値
        this.TECH_BLUE = [0, 180, 255];
        this.mainHub = { x: 0, y: 0 }; 

        this.ICON_MAPPING = {
            '✏️': 'study',
            '💼': 'meeting',
            '🧘': 'stretch',
            '🧺': 'washer'
        };

        this.loadImages();
        imageMode(CENTER);
        
        this.mainHub.x = width / 2;
        this.mainHub.y = height / 2;
    }

    loadImages() {
        try {
            this.iconImages['meeting'] = loadImage('/ceiling-notification-system/data/meeting.png');
            this.iconImages['stretch'] = loadImage('/ceiling-notification-system/data/stretch.png');
            this.iconImages['study']   = loadImage('/ceiling-notification-system/data/study.png');
            this.iconImages['washer'] = loadImage('/ceiling-notification-system/data/washer.png');
        } catch (e) {
            console.warn("画像の読み込みに失敗:", e);
        }
    }

    // --- 描画メソッド ---
    draw() {
        push();
        this.updateParticles();
        this.drawSatellites();      
        pop();
    }

    // --- タスク追加 ---
    addTask(icon, message, color, timeOffset = 0) {
        let startX = this.mainHub.x;
        let startY = this.mainHub.y;
        
        let satellite = {
            x: startX, y: startY, 
            targetX: startX, targetY: startY, 
            icon: icon, 
            title: message, 
            rotation: 0,
            createdTime: millis() - timeOffset, 
            alpha: 0,
            animProgress: 0,
            radius: 130 
        };
        this.satellites.push(satellite);
        
        this.rearrangeSatellites();

        let newSat = this.satellites[this.satellites.length - 1];
        this.createTransitionEffect(newSat.targetX, newSat.targetY);
    }
    
    // ★修正: 再配置ロジック (楕円・中央ガード)
    rearrangeSatellites() {
        let count = this.satellites.length;
        if (count === 0) return;

        let centerX = width / 2;
        let centerY = height / 2;

        // 楕円軌道の半径設定
        let orbitX = width * 0.42;
        let orbitY = height * 0.42;
        orbitX = max(orbitX, 350);
        orbitY = max(orbitY, 350);
        
        for (let i = 0; i < count; i++) {
            let angle = (TWO_PI / count) * i - PI / 2;
            
            let tx = centerX + cos(angle) * orbitX;
            let ty = centerY + sin(angle) * orbitY;
            
            // 画面端制限
            let margin = 100;
            tx = constrain(tx, margin, width - margin); 
            ty = constrain(ty, margin, height - margin);

            // 中央ガード（UI被り防止）
            let distFromCenter = dist(centerX, centerY, tx, ty);
            let minSafeDist = 280; // ハブ半径 + テックデザインサイズ考慮
            
            if (distFromCenter < minSafeDist) {
                let pushAngle = atan2(ty - centerY, tx - centerX);
                tx = centerX + cos(pushAngle) * minSafeDist;
                ty = centerY + sin(pushAngle) * minSafeDist;
            }

            this.satellites[i].targetX = tx;
            this.satellites[i].targetY = ty;
        }
    }
    
    removeOldestTask() {
        if (this.satellites.length > 0) {
            this.satellites.shift(); 
            this.rearrangeSatellites();
        }
    }
    
    cleanup() {
        this.satellites = [];
        this.particles = [];
    }
    
    windowResized() {
        this.mainHub.x = width / 2;
        this.mainHub.y = height / 2;
        this.rearrangeSatellites();
    }

    // --- 内部ロジック ---

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) { 
            let p = this.particles[i]; 
            p.x += p.vx; 
            p.y += p.vy; 
            p.life -= 5; 
            noStroke(); 
            fill(this.TECH_BLUE[0], this.TECH_BLUE[1], this.TECH_BLUE[2], p.life); 
            ellipse(p.x, p.y, p.size); 
            if (p.life <= 0) this.particles.splice(i, 1); 
        } 
    }

    drawSatellites() {
        for (let s of this.satellites) {
            if (s.animProgress < 1) {
                s.animProgress += 0.02;
                s.alpha = lerp(0, 255, s.animProgress);
            }

            s.x = lerp(s.x, s.targetX, 0.1);
            s.y = lerp(s.y, s.targetY, 0.1);

            push();
            translate(s.x, s.y);
            
            let outerSize = 220; 
            let innerSize = 160; 
            let ringSize  = 180;

            noFill();
            strokeWeight(4); 
            stroke(this.TECH_BLUE[0], this.TECH_BLUE[1], this.TECH_BLUE[2], s.alpha * 0.5);
            ellipse(0, 0, outerSize, outerSize);

            fill(this.TECH_BLUE[0], this.TECH_BLUE[1], this.TECH_BLUE[2], s.alpha * 0.2);
            noStroke();
            ellipse(0, 0, innerSize, innerSize);
            
            s.rotation += 0.01;
            stroke(this.TECH_BLUE[0], this.TECH_BLUE[1], this.TECH_BLUE[2], s.alpha);
            strokeWeight(5); 
            noFill();
            arc(0, 0, ringSize, ringSize, s.rotation, s.rotation + PI/2);
            arc(0, 0, ringSize, ringSize, s.rotation + PI, s.rotation + PI*1.5);

            push(); 
            rotate(s.rotation); 

            let imgKey = this.ICON_MAPPING[s.icon] || s.icon;
            let img = this.iconImages[imgKey];

            if (img) {
                tint(255, s.alpha); 
                image(img, 0, 0, 180, 180);
            } else {
                fill(255, 255, 255, s.alpha); 
                noStroke(); 
                textAlign(CENTER, CENTER); 
                textSize(70); 
                text(s.icon, 0, 0);
            }
            pop(); 

            pop();
        }
    }

    createTransitionEffect(x, y) { 
        for (let i = 0; i < 30; i++) { 
            this.particles.push({ 
                x: x, y: y, 
                vx: random(-4, 4), vy: random(-4, 4), 
                life: 255, size: random(4, 10) 
            }); 
        } 
    }
}
