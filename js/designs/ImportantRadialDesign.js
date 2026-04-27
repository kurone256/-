class ImportantRadialDesign extends BaseDesign {
    
    preload() {
        super.preload(); 
        
        // コントローラーから画像パスが渡されていたら読み込む
        if (this.customImagePath) {
            this.customImage = loadImage(this.customImagePath);
        }

        // ピアノ音の読み込み
        this.isSoundLoaded = false;
        this.sound = loadSound('/ceiling-notification-system/data/piano.mp3', () => {
            console.log("Piano loaded");
            this.isSoundLoaded = true;
            if (this.waitingToPlay) {
                this.triggerNotification();
            }
        });
        
        this.imgNote = loadImage('/ceiling-notification-system/data/note.png');
    }

    onSetup() {
        this.autoHideDuration = 0; 
        
        // メッセージの上書き防止
        if (!this.notification) {
            const paramAsset = this.getQueryParam('asset');
            const paramMsg   = this.getQueryParam('message');
            let initMessage  = '通知が届きました'; 

            if (paramMsg) {
                initMessage = paramMsg;
            } else if (paramAsset && this.messageMapping && this.messageMapping[paramAsset]) {
                initMessage = this.messageMapping[paramAsset];
            }

            this.notification = { 
                priority: 2, 
                icon: this.getQueryParam('icon') || '🔔', 
                message: initMessage 
            };
        }

        this.baseRadius = 200; 
        this.lineSpacing = 20;
        this.lineWeight = 3;
        this.lineColors = [
            color(255, 100, 100), color(255, 165, 0), color(255, 255, 100),
            color(100, 255, 100), color(100, 100, 255)
        ];
        
        this.barlineAngles = []; 
        for (let i = 0; i < 8; i++) this.barlineAngles.push(i * (TWO_PI / 8)); 

        this.noteTimings = [ 0.01, 0.4, 0.7, 0.9, 1.4 ];
        this.notes = [];
        const radiiOffsets = [ 60, 60, 60, 60, 60 ]; 
        
        let angleStep = TWO_PI / this.noteTimings.length; 
        for (let i = 0; i < this.noteTimings.length; i++) {
            let radius = this.baseRadius + radiiOffsets[i]; 
            let angle = -PI/2 + (i * angleStep); 
            this.notes.push({ x: cos(angle) * radius, y: sin(angle) * radius, angle: angle, isVisible: false });
            
            if (this.sound) {
                try {
                    this.sound.addCue(this.noteTimings[i], () => {
                        this.makeNoteVisible(i);
                    });
                } catch(e) { console.warn(e); }
            }
        }

        this.currentRotation = 0;
        this.isRotating = false;
        this.showNotification = false;
        this.notificationStartTime = -1;
        this.iconSpin = 0;

        this.dots = [];
        this.baseDotSize = 8;
        this.pulseDuration = 1000;
        
        for (let r = 30; r < this.baseRadius; r += 30) {
            let numDots = floor(TWO_PI * r / 30);
            for (let i = 0; i < numDots; i++) {
                let angle = (TWO_PI / numDots) * i; 
                this.dots.push(new Dot(r * cos(angle), r * sin(angle), r, this.baseDotSize));
            }
        }

        this.triggerNotification();
    }

    onNotificationReceived() {
        this.triggerNotification();
    }

    cleanup() {
        if (this.sound) {
            this.sound.stop();
        }
    }

    triggerNotification() {
        if (!this.sound || !this.isSoundLoaded) {
            this.waitingToPlay = true;
            return;
        }

        if (getAudioContext().state !== 'running') return;
        
        this.waitingToPlay = false;

        for (let note of this.notes) note.isVisible = false;
        this.isRotating = false; 
        this.currentRotation = 0; 
        this.showNotification = false;
        this.notificationStartTime = millis(); 
        this.iconSpin = 0;
        
        this.sound.stop();
        this.sound.play(); 
    }

    makeNoteVisible(index) {
        if (this.notes[index]) this.notes[index].isVisible = true; 
        if (index === this.noteTimings.length - 1) {
            this.isRotating = true; 
            this.showNotification = true;
        }
    }

    drawContent() {
        if (this.isRotating) {
            this.currentRotation += 0.005;
            this.iconSpin += 0.01; 
        }
        
        noStroke();
        let now = millis();

        // ★★★ 修正ポイント: 背景ドット（エフェクト）を拡大縮小の影響から除外 ★★★
        push();
        resetMatrix();
        translate(width / 2, height / 2); // 中心基準に再設定

        for (let dot of this.dots) { 
            dot.update(now, this.notificationStartTime, this.pulseDuration);
            dot.display(); 
        }
        pop();
        // ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★

        push();
        rotate(this.currentRotation);
        
        noFill(); 
        let innerRadius = this.baseRadius; 
        let outerRadius = this.baseRadius + (4 * this.lineSpacing); 
        
        strokeWeight(this.lineWeight); 
        for (let i = 0; i < 5; i++) { 
            stroke(this.lineColors[i]); 
            let r = this.baseRadius + (i * this.lineSpacing); 
            ellipse(0, 0, r * 2, r * 2); 
        }
        
        stroke(255); strokeWeight(4); 
        for (let angle of this.barlineAngles) { 
            line(cos(angle) * innerRadius, sin(angle) * innerRadius, cos(angle) * outerRadius, sin(angle) * outerRadius); 
        }
        
        if (this.imgNote) {
            for (let note of this.notes) {
                if (note.isVisible) {
                    push(); translate(note.x, note.y); rotate(note.angle + PI / 2); 
                    stroke(0); strokeWeight(3); image(this.imgNote, 0, 0, 100, 100); 
                    pop(); 
                }
            }
        }
        pop(); 

        if (this.showNotification) {
            push();
            rotate(this.iconSpin); 

            if (this.customImage) { 
                imageMode(CENTER);
                image(this.customImage, 0, 0, 250, 250); 
            } else { 
                textSize(80); fill(255); noStroke(); 
                textAlign(CENTER, CENTER);
                text(this.notification.icon, 0, 0); 
            } 
            pop();
            
            if (this.showCircleText) { 
                this.drawTextInCircle(this.notification.message, 310, this.currentRotation, 24); 
            }
        }
    }

    drawTextInCircle(textString, radius, rotation, fontSize) { 
        push(); textAlign(CENTER, CENTER); textSize(fontSize); textFont('Arial'); textStyle(BOLD); 
        let angleStep = TWO_PI / textString.length; 
        fill(255,255,0); noStroke(); 
        for (let i = 0; i < textString.length; i++) { 
            push(); let angle = rotation + angleStep * i; 
            let x = cos(angle - PI/2) * radius; let y = sin(angle - PI/2) * radius; 
            translate(x, y); rotate(angle); text(textString[i], 0, 0);
            pop(); 
        } pop(); 
    }
}

class Dot {
    constructor(x, y, distFromCenter, baseSize) { 
        this.x = x; this.y = y; this.dist = distFromCenter; 
        this.baseSize = baseSize; this.currentSize = baseSize; 
        this.bright = 50; this.staggerFactor = 8; this.delay = this.dist * this.staggerFactor; 
    }
    update(now, startTime, duration) {
        if (startTime === -1 || now < (startTime + this.delay)) {
            this.currentSize = this.baseSize * 0.5; this.bright = 50; return;
        }
        let elapsed = now - (this.delay + startTime);
        let phase = (elapsed % duration) / duration;
        let pulse = sin(phase * PI) * 15; 
        this.currentSize = this.baseSize + pulse;
        this.bright = map(pulse, 0, 15, 50, 255);
    }
    display() { fill(0, this.bright * 0.8, this.bright); ellipse(this.x, this.y, this.currentSize); }
}

// 起動処理（クラス名不一致バグも修正済み）
if (typeof DisplayController === 'undefined') {
    let app;
    window.preload = function() { app = new ImportantRadialDesign(); app.preload(); }
    window.setup = function() { app.setup(); }
    window.draw = function() { app.draw(); }
    window.windowResized = function() { app.windowResized(); }
    window.mousePressed = async function() { if (getAudioContext().state !== 'running') await getAudioContext().resume(); }
}
