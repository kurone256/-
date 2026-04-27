// ==========================================
// ファイル名: HiddenTodoDesign.js
// ==========================================

class HiddenTodoDesign {
    constructor() {
        // 初期化処理なし
    }

    // --- 描画メソッド ---
    draw() {
        // 何もしない（透明なまま）
    }

    // --- タスク追加 ---
    addTask(icon, message, color, timeOffset = 0) {
        // 画面には出さないが、動作確認用にログだけ残す
        console.log(`[HiddenTodo] Task added (hidden): ${message}`);
    }
    
    removeOldestTask() {
        // 何もしない
    }
    
    cleanup() {
        // 何もしない
    }
}
