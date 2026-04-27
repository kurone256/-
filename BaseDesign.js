class BaseDesign {
    constructor() {
        // --- 設定 ---
        this.baseDesignSize = 600;
        this.autoHideDuration = 5000;

        // --- 状態変数 ---
        this.isIconVisible = true;
        this.showCircleText = true; 
        this.hideTimer = null;
        this.customImage = null;
        
        this.rotation = 0;
        this.scaleFactor = 1.0;

        // --- データ保持 ---
        this.messageMapping = {};
        this.notification = { priority: 1, icon: '🔔', message: 'お待ちください' };
    }

    preload() {
        const assetPath = this.getQueryParam('asset');
        const paramIcon = this.getQueryParam('icon');
        const paramMsg = this.getQueryParam('message');

        if (assetPath) {
            this.customImage = loadImage('/ceiling-notification-system/data/' + assetPath, 
                () => console.log("BaseDesign: 初期画像を読み込みました"),
                () => { this.customImage = null; }
            );
        }
        
        if (paramIcon) this.notification.icon = paramIcon;
        if (paramMsg) this.notification.message = paramMsg;
    }

// BaseDesign.js

setup() {
        createCanvas(windowWidth, windowHeight);
        imageMode(CENTER);
        rectMode(CENTER);
        colorMode(RGB, 255);
        
        this.onSetup(); 
        
        // ★★★ 修正箇所 1: URLからメッセージを読み込む優先順位 ★★★
        const assetPath = this.getQueryParam('asset');
        const paramMsg = this.getQueryParam('message');

        // マッピングがあれば使う、なければURLのメッセージを使う
        if (assetPath && this.messageMapping && this.messageMapping[assetPath]) {
            this.notification.message = this.messageMapping[assetPath];
        } else if (paramMsg) {
            this.notification.message = paramMsg;
        }

        if (this.autoHideDuration > 0) {
            this.startHideTimer();
        }
    }

    draw() {
        clear();
        this.scaleFactor = min(width, height) / this.baseDesignSize * 0.9;

        push();
        translate(width / 2, height / 2);
        scale(this.scaleFactor);

        this.rotation += 0.005;

        this.drawContent(); // 子クラスの描画実行

        pop();
    }

    windowResized() {
        resizeCanvas(windowWidth, windowHeight);
    }

    onSetup() {}
    drawContent() { noFill(); stroke(255); circle(0, 0, 200); }
    onNotificationReceived() {}
    onKeyPress() {} 

    handleKeyPress() {
        // 1. タイマーリセット (t, 3キー)
        if (key === 't' || key === 'T' || key === '3') {
            if (this.autoHideDuration > 0) {
                console.log("BaseDesign: タイマーリセット");
                this.startHideTimer();
            }
        }

        //テキスト表示切替 
        if (key === 'g' || key === 'G') {
            this.showCircleText = !this.showCircleText;
            console.log("BaseDesign: テキスト表示 -> " + this.showCircleText);
        }
        this.onKeyPress();
    }

    handleUpdateImage(assetPath, newMessage = null) {
        if (!assetPath) return;
        if (this.messageMapping && this.messageMapping[assetPath]) {
            this.notification.message = this.messageMapping[assetPath];
        } 
        else if (newMessage) {
            this.notification.message = newMessage;
        }

        this.setTodoOpacity("0");

        loadImage('/ceiling-notification-system/data/' + assetPath, 
            (img) => {
                this.customImage = img;
                this.isIconVisible = true;
                this.onNotificationReceived();
                if (this.autoHideDuration > 0) {
                    this.startHideTimer();
                }
            },
            (e) => console.warn("画像読込失敗:", e)
        );
    }

    startHideTimer() {
        if (this.hideTimer) clearTimeout(this.hideTimer);
        this.isIconVisible = true;
        this.hideTimer = setTimeout(() => {
            this.isIconVisible = false;
            this.setTodoOpacity("1"); 
        }, this.autoHideDuration);
    }

    setTodoOpacity(opacity) {
        try {
            if (window.parent && window.parent.document) {
                const todoFrame = window.parent.document.getElementById('todo-frame');
                if (todoFrame) {
                    todoFrame.style.transition = "opacity 0.5s";
                    todoFrame.style.opacity = opacity;
                }
            }
        } catch (e) {}
    }

    getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        const value = urlParams.get(param);
        return value ? decodeURIComponent(value) : null;
    }

    cleanup() {}
}
