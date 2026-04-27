# 天井通知システム (Ceiling Notification System)

プロジェクターで天井に通知やTodoリストをアニメーション表示するWebアプリケーション。学部卒業研究として開発。

## 概要

作業空間の天井にプロジェクターで情報を投影し、スマートフォンや別ブラウザから通知を送信できるシステムです。緊急・重要・一般の3カテゴリーと常時表示のTodoリストに対し、それぞれ複数のアニメーションデザインを選択できます。

## デモ動画

| カテゴリ | デザイン例 |
|---------|-----------|
| 緊急 | 波紋・ストライプ・パルス・デフォルト（4種） |
| 重要 | リップル・スクエア・放射状・デフォルト（4種） |
| 一般情報 | スパイラル・ダッシュボード・テック・デフォルト（4種） |
| Todo | 衛星軌道・ユニ・ランダム・テックブルー・非表示（5種） |

> 各デザインの動作は `videos/` フォルダ内の `.mp4` ファイルで確認できます（GitHubには未収録のため、ローカル起動して確認してください）。

## スクリーンショット

<details>
<summary>システム構成図</summary>

```
[スマートフォン / ブラウザ]
        ↓ HTTP（通知コマンド送信）
[Apache Tomcat サーバー]
  ├── Java Servlets（認証・設定・コマンド管理）
  └── SQLite（ユーザー情報・設定）
        ↓ 1秒ポーリング
[display.html + p5.js]
        ↓ HDMI
[プロジェクター → 天井投影]
```

</details>

## 技術スタック

| レイヤー | 技術 |
|---------|------|
| フロントエンド | HTML / CSS / JavaScript / [p5.js](https://p5js.org/) |
| バックエンド | Java Servlets (Jakarta EE 4.0) |
| サーバー | Apache Tomcat 10.1 |
| データベース | SQLite（sqlite-jdbc） |
| アニメーション描画 | p5.js Canvas API |

## 機能

- **通知カテゴリー**: 緊急（earthquake等）/ 重要（来客・電話など）/ 一般情報（ゴミ出し・洗濯終了など）
- **Todoオーバーレイ**: 常時表示されるタスクリスト。時間経過で優先度カラーが変化
- **デザイン切り替え**: 各カテゴリーのアニメーションデザインをブラウザ上でプレビューしながら選択
- **リモートトリガー**: スマートフォンから任意の通知を手動送信
- **ユーザー認証**: SHA-256パスワードハッシュ化によるセッション管理
- **レスポンシブスケール**: 矢印キーで投影サイズをリアルタイム調整

## ファイル構成

```
ceiling-notification-system/
├── first.html              # ウェルカムページ
├── account.html            # ログイン / 新規登録
├── main_menu.html          # メインメニュー
├── display.html            # 天井投影用メイン表示画面（p5.js）
├── trigger.html            # 手動通知送信（スマートフォン用）
├── select_design.html      # 通知デザイン選択
├── select_todo_design.html # Todoデザイン選択
├── task_input.html         # 通知タスク登録
├── DisplayController.js    # 通知制御の中枢（サーバーポーリング・デザイン切替）
├── BaseDesign.js           # 全デザイン共通の親クラス（Canvas初期化・タイマー管理）
├── mapping.json            # 通知コマンド → アイコン/メッセージ対応表
├── js/
│   ├── designs/            # 17種のアニメーションデザインクラス
│   └── libs/               # p5.js ライブラリ
├── data/                   # アイコン画像・効果音
└── WEB-INF/
    ├── web.xml             # サーブレット定義
    ├── lib/                # sqlite-jdbc
    └── classes/java/       # Java サーブレットソース（11ファイル）
```

## セットアップ

### 動作環境

- Java 17+
- Apache Tomcat 10.1

### 手順

1. **Tomcatをインストール**
   [公式サイト](https://tomcat.apache.org/)からダウンロードし、ホームディレクトリに配置します。

2. **アプリを配置**
   ```bash
   cp -r ceiling-notification-system ~/apache-tomcat-10.1.x/webapps/
   ```

3. **Javaファイルをコンパイル**
   ```bash
   cd ~/apache-tomcat-10.1.x/webapps/ceiling-notification-system/WEB-INF/classes
   javac -cp .:../lib/sqlite-jdbc-3.50.3.0.jar java/*.java -d .
   ```

4. **Tomcatを起動**
   ```bash
   cd ~/apache-tomcat-10.1.x/bin
   ./startup.sh
   ```

5. **ブラウザでアクセス**

   | 画面 | URL |
   |------|-----|
   | 天井投影表示 | `http://localhost:8080/ceiling-notification-system/display.html` |
   | 設定・操作 | `http://localhost:8080/ceiling-notification-system/first.html` |

6. **デフォルトアカウントでログイン**
   - ユーザーID: `user1` / パスワード: `0000`

## アーキテクチャ詳細

### 通知フロー

```
trigger.html
  └── POST /setCommand
        └── SetCommandServlet → SQLite に pendingCommand を保存
              ↑ 1秒ポーリング
        display.html の DisplayController.js
              └── getDesignSettings でコマンドを取得
                    └── 対応する p5.js デザインクラスをインスタンス化して描画
```

### デザインクラス設計

`BaseDesign` を継承した17のデザインクラスがそれぞれ `drawContent()` をオーバーライドして独自アニメーションを実装しています。

```
BaseDesign
├── EmergencyDefaultDesign / EmergencyPulseDesign / EmergencyStripeDesign / EmergencyWaveDesign
├── ImportantDefaultDesign / ImportantRadialDesign / ImportantRippleDesign / ImportantSquareDesign
├── InfoDefaultDesign / InfoDashboardDesign / InfoSpiralDesign / InfoTechDesign
└── (Todo) HiddenTodoDesign / RamdomTodoDesign / SatelliteTodoDesign / TechBlueTodoDesign / UniTodoDesign
```

### サーブレット一覧

| サーブレット | エンドポイント | 役割 |
|------------|--------------|------|
| LoginServlet | `/login` | セッション認証 |
| RegisterServlet | `/register` | 新規ユーザー登録 |
| LogoutServlet | `/logout` | セッション破棄 |
| GetUserInfoServlet | `/getUserInfo` | ログインユーザー情報取得 |
| GetDesignSettingsServlet | `/getDesignSettings` | 設定・コマンド取得（ポーリング用） |
| SetDesignSettingsServlet | `/setDesignSettings` | デザイン設定保存 |
| SetCommandServlet | `/setCommand` | 通知コマンド送信 |
| ClearCommandServlet | `/clearCommand` | コマンドのクリア |
| GetSubscriptionsServlet | `/getSubscriptions` | 購読通知一覧取得 |
| AddSubscriptionServlet | `/addSubscription` | 通知購読追加 |
| RemoveSubscriptionServlet | `/removeSubscription` | 通知購読解除 |

## 開発背景

先行研究（高村ら・2018年）の天井通知システムをベースに、通知デザインの多様化・ユーザー管理・Webベースの操作UIを新たに実装した学部卒業研究プロジェクト。

---

© 2025 Arata Okazaki — 学部卒業研究
