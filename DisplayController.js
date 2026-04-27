const SETTINGS = {
    urls: { get: '/ceiling-notification-system/getDesignSettings', clear: '/ceiling-notification-system/clearCommand' }
};

class DisplayController {
    constructor() {
        this.currentDesign = null; 
        this.todoOverlay = null; 

        this.userDesign = { 
            emergency: 'default', 
            important: 'default', 
            info: 'default', 
            todo: 'default'
        };
        
        this.allowedNotifications = []; 
        this.mappings = { important: {}, info: {} };
        this.todoTimer = null;
        
        this.lastRandomKey = null;

        // ★ 追加: 画面の拡大率（初期値 1.0 = 100%）
        this.globalScale = 1.0;
    }

    init() {
        this.loadMappings();
        this.loadSettings();
        setInterval(() => this.loadSettings(), 1000);

        window.addEventListener('click', () => {
            if (getAudioContext().state !== 'running') getAudioContext().resume();
        });

        console.log("DisplayController: SPAモード (Overlay対応)");
    }

    draw() {
        // ★ 変更: 画面中央を基準に全体を拡大縮小する
        push(); // 現在の描画設定を保存
        
        translate(width / 2, height / 2); // 原点を画面中央に移動
        scale(this.globalScale);          // 拡大縮小を適用
        translate(-width / 2, -height / 2); // 原点を左上に戻す

        if (this.currentDesign) {
            this.currentDesign.draw(); 
        }
        if (this.todoOverlay) {
            this.todoOverlay.draw();
        }

        pop(); // 描画設定を元に戻す
    }

    windowResized() {
        if (this.currentDesign) this.currentDesign.windowResized();
        if (this.todoOverlay && this.todoOverlay.windowResized) this.todoOverlay.windowResized();
    }
    
    handleP5KeyPress(k) {
        // ★ 追加: 矢印キーで拡大縮小 (p5.jsの keyCode グローバル変数を使用)
        if (keyCode === UP_ARROW) {
            this.globalScale += 0.05; // 5%ずつ拡大
            console.log(`Scale: ${this.globalScale.toFixed(2)}`);
            return;
        }
        if (keyCode === DOWN_ARROW) {
            this.globalScale = Math.max(0.1, this.globalScale - 0.05); // 5%ずつ縮小（下限0.1）
            console.log(`Scale: ${this.globalScale.toFixed(2)}`);
            return;
        }

        if (this.currentDesign && this.currentDesign.handleKeyPress) {
            this.currentDesign.handleKeyPress();
        }

        if (this.todoOverlay) {
            if (k === 'd' || k === 'D') this.todoOverlay.removeOldestTask();
            if (k === 'c' || k === 'C') this.todoOverlay.cleanup();
        }
        
        if (k === 't' || k === 'T') { 
            this.playSound(); 
            this.runRandomTodo(); 
        }

        if (this.mappings.important && this.mappings.important[k]) {
            this.triggerSpecific(k);
            return;
        }

        if (k === '1') this.triggerNotification('earthquake'); 
        if (k === '3') { this.playSound(); this.triggerNotification('study'); }
        if (k === 'q' || k === 'Q') this.clearAll();
    }

    switchDesign(newDesignInstance) {
        if (this.currentDesign && this.currentDesign.cleanup) this.currentDesign.cleanup();
        this.currentDesign = null;
        this.currentDesign = newDesignInstance;

        if (this.currentDesign.onSetup) {
            if (this.currentDesign.preload) this.currentDesign.preload();
            this.currentDesign.setup(); 
            this.currentDesign.onSetup();
        }
        console.log("Switched Main Design to:", newDesignInstance.constructor.name);
    }

    triggerNotification(type) {
        let newDesign = null;
        let infoData = null;

        if (type === 'earthquake') {
            if (this.todoTimer) clearTimeout(this.todoTimer);
            newDesign = this.getDesignClass(this.userDesign.emergency, 'emergency');
            this.todoOverlay = null; 
        } else {
            // 情報カテゴリの場合
            infoData = this.mappings.info[type] || this.mappings.info['default'];
            newDesign = this.getDesignClass(this.userDesign.info, 'info');
            
            if (infoData && newDesign.handleUpdateImage) {
                newDesign.handleUpdateImage(infoData.file, infoData.message);
            }

            // ▼▼▼ 追加修正：Todoを一時的に隠す（バックアップ） ▼▼▼
            if (this.todoTimer) clearTimeout(this.todoTimer);

            if (this.todoOverlay) {
                this.cachedTodoOverlay = this.todoOverlay; // バックアップ
            }
            this.todoOverlay = null; // 画面から消す
            // ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲
        }

        if (newDesign) {
            this.switchDesign(newDesign);
            if (type !== 'earthquake') {
               this.setupTodoLink(type, infoData);
            }
        }
    }

triggerSpecific(key) {
        const n = this.mappings.important[key];
        if (!n) return;

        // フィルター処理
        const allowedList = this.allowedNotifications || [];
        const isAllowed = allowedList.some(id => {
            const lowerId = String(id).toLowerCase();
            if (n.type && String(n.type).toLowerCase() === lowerId) return true;
            if (n.file && n.file.toLowerCase().includes(lowerId)) return true;
            return false;
        });

        if (!isAllowed) {
            console.log(`Filter: Skipped ${key}`);
            return; 
        }

        if (this.todoTimer) clearTimeout(this.todoTimer);

        // ▼▼▼ ここが修正ポイント（バックアップ処理） ▼▼▼
        // 現在Todoが表示されていれば、それを cachedTodoOverlay に退避させる
        if (this.todoOverlay) {
            this.cachedTodoOverlay = this.todoOverlay;
        }
        // ※ もし連続で通知が来て todoOverlay が既に null の場合は、
        //    前回の cachedTodoOverlay が残っているので、それをそのまま大事に持っておく
        
        this.todoOverlay = null; // 画面からは消す（でもデータは cachedTodoOverlay にある！）
        // ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲

        // 通知画面のセットアップ
        let newDesign = this.getDesignClass(this.userDesign.important, 'important');
        newDesign.notification = { priority: 2, icon: n.icon, message: n.message };
        newDesign.customImagePath = '/ceiling-notification-system/data/' + n.file; 
        if(newDesign.loadImageStr) newDesign.loadImageStr(newDesign.customImagePath);

        this.switchDesign(newDesign);

        // 5秒後の復帰処理
        this.todoTimer = setTimeout(() => {
            console.log("Important notification finished.");
            this.currentDesign = null; 

            // ▼▼▼ ここが修正ポイント（復元処理） ▼▼▼
            if (this.cachedTodoOverlay) {
                // バックアップがあれば、それを戻す（過去のタスクが復活！）
                this.todoOverlay = this.cachedTodoOverlay;
                this.cachedTodoOverlay = null; // 戻したらキャッシュは空にする
            } else {
                // 初回などでバックアップがない場合だけ、新規作成
                let targetTodoClass = this.getDesignClass(this.userDesign.todo, 'todo');
                if (targetTodoClass) this.todoOverlay = targetTodoClass;
            }
            // ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲

            // 新しいタスクを追加
            if (this.todoOverlay && this.todoOverlay.addTask) {
                this.todoOverlay.addTask(
                    n.icon || '❗', 
                    n.message || '重要通知', 
                    [255, 165, 0], 
                    0, 
                    'important' 
                );
            }
        }, 5000); 
    }

    setupTodoLink(type, infoData) {
        if (this.todoTimer) clearTimeout(this.todoTimer);

        this.todoTimer = setTimeout(() => {
            
            // ▼▼▼ 追加修正：バックアップからの復元 ▼▼▼
            if (this.cachedTodoOverlay) {
                this.todoOverlay = this.cachedTodoOverlay; // 復元
                this.cachedTodoOverlay = null;             // キャッシュクリア
            } else {
                // バックアップがない場合は新規作成（以前の処理）
                let targetTodoClass = null;
                if (this.currentDesign && this.currentDesign.constructor.name === 'InfoTechDesign') {
                    targetTodoClass = new TechBlueTodoDesign();
                } else {
                    targetTodoClass = this.getDesignClass(this.userDesign.todo, 'todo');
                }
                if (targetTodoClass) {
                    if (!this.todoOverlay) this.todoOverlay = targetTodoClass;
                }
            }
            // ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲
            
            setTimeout(() => {
                if (this.todoOverlay) {
                    let displayMessage = "受信中...";
                    if (infoData && infoData.message) {
                        let cleanMsg = infoData.message.replace(/　/g, ' ').trim();
                        let parts = cleanMsg.split(/\s+/);
                        displayMessage = (parts.length > 0 && parts[0] !== "") ? parts[0] : cleanMsg;
                    }
                    
                    // 情報カテゴリとしてタスク追加（遠くの軌道へ）
                    // 第5引数に 'info' を指定
                    if (this.todoOverlay.addTask) {
                        this.todoOverlay.addTask(
                            infoData ? infoData.icon : '🔔', 
                            displayMessage, 
                            [46, 204, 113], 
                            0, 
                            'info' // ★カテゴリ指定
                        );
                    }
                }
            }, 100); 
        }, 5000); 
    }

    runRandomTodo() {     
        let keys = Object.keys(this.mappings.info).filter(k => k !== 'default');    
        if (keys.length === 0) { 
            console.warn("Info mapping not found."); 
            return; 
        }
        if (this.lastRandomKey && keys.length > 1) {
            keys = keys.filter(k => k !== this.lastRandomKey);
        }
        const randomKey = keys[Math.floor(Math.random() * keys.length)];      
        this.lastRandomKey = randomKey;
        console.log(`Random Todo triggered: ${randomKey}`);
        this.triggerNotification(randomKey);
    }

    clearAll() {
        if (this.currentDesign && this.currentDesign.cleanup) this.currentDesign.cleanup();
        this.currentDesign = null;
        if (this.todoOverlay && this.todoOverlay.cleanup) this.todoOverlay.cleanup();
        this.todoOverlay = null;
        this.cachedTodoOverlay = null; // ★この1行を追加！（隠れているバックアップも消去）
        if (this.todoTimer) clearTimeout(this.todoTimer);
        background(0); 
    }

    async loadSettings() {
        try {
            const res = await fetch(SETTINGS.urls.get + '?t=' + Date.now(), { credentials: 'include' });
            if (!res.ok) return;
            const data = await res.json();
            
            if (data) {
                this.userDesign.emergency = data.emergencyDesignId || data.emergency_design || 'default';
                this.userDesign.important = data.importantDesignId || data.important_design || 'default';
                this.userDesign.info      = data.infoDesignId      || data.info_design      || 'default';
                this.userDesign.todo      = data.todoDesignId      || data.todo_design      || 'default';

                let subsData = data.subscriptions || data.active_notifications;
                if (!subsData) {
                    this.allowedNotifications = [];
                } else if (typeof subsData === 'string') {
                    this.allowedNotifications = subsData.replace(/\|/g, '').split(',').map(s => s.trim()).filter(s => s.length > 0);
                } else if (Array.isArray(subsData)) {
                    this.allowedNotifications = subsData;
                }

                if (data.pendingCommand && data.pendingCommand !== "none") {
                    console.log(`CMD: ${data.pendingCommand}`);
                    const cmd = data.pendingCommand;

                    if (cmd === "stop") {
                        this.clearAll();
                    } 
                    else if (cmd === "todo_random") { 
                        this.playSound(); 
                        this.runRandomTodo(); 
                    }
                    else if (this.mappings.important && this.mappings.important[cmd]) {
                        this.triggerSpecific(cmd);
                    }
                    else {
                        this.triggerNotification(cmd);
                    }
                    
                    await fetch(SETTINGS.urls.clear, { credentials: 'include' });
                }
            }
        } catch (e) { console.error('Sync Error:', e); }
    }

    async loadMappings() {
        try {
            const res = await fetch('mapping.json?t=' + Date.now());
            if (res.ok) this.mappings = await res.json();
        } catch (e) { console.error("Map Load Error", e); }
    }

    getDesignClass(designId, category) {
        if (category === 'emergency') {
            if (designId === 'pulse')  return new EmergencyPulseDesign();
            if (designId === 'stripe') return new EmergencyStripeDesign();
            if (designId === 'wave')   return new EmergencyWaveDesign();
            return new EmergencyDefaultDesign();
        }
        if (category === 'important') {
            if (designId === 'radial') return new ImportantRadialDesign(); 
            if (designId === 'ripple') return new ImportantRippleDesign();
            if (designId === 'square') return new ImportantSquareDesign();
            return new ImportantDefaultDesign();
        }
        if (category === 'info') {
            if (designId === 'spiral')    return new InfoSpiralDesign();
            if (designId === 'dashboard') return new InfoDashboardDesign();
            if (designId === 'tech')      return new InfoTechDesign();
            return new InfoDefaultDesign();
        }
        if (category === 'todo') {
            if (designId && designId.includes('uni'))       return new UniTodoDesign();
            if (designId && designId.includes('satellite')) return new SatelliteTodoDesign();
            if (designId && designId.includes('random'))    return new RamdomTodoDesign();
            if (designId && designId.includes('tech'))      return new TechBlueTodoDesign();
            if (designId && designId.includes('hidden'))    return new HiddenTodoDesign();
            if (designId === 'default')                     return new HiddenTodoDesign();
            
            return new SatelliteTodoDesign();
        }
        return null;
    }

    playSound() {
        const audio = document.getElementById('infoSound');
        if (audio) { audio.currentTime = 0; audio.play().catch(e => {}); }
    }
}
