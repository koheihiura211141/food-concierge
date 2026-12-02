# 食材コンシェルジュ

食材選びを、もっと賢く。予算や栄養目標から食材を提案し、参考価格と自分の購入価格で栄養コスパを比較できる卒業制作のフロントエンドです。

## 起動

ビルドも依存ライブラリのインストールも不要です。HTMLを直接ダブルクリックするのではなく、HTTPサーバーで開いてください。JSONをfetchし、ES Modulesを読み込みます。file:///で直接開いた場合は、起動方法の案内を表示します。

### VS Codeを使う場合

1. このフォルダをVS Codeで開きます。
2. Live Server拡張機能を利用できる環境なら、index.htmlを右クリックして「Open with Live Server」を選びます。
3. 表示されたローカルURLで操作します。

### Node.jsを使う場合

Node.jsをインストール済みの環境で、プロジェクトのルートから実行します。

```powershell
npm start
```

http://127.0.0.1:4173/ を開きます。終了はサーバーのターミナルでCtrl+Cです。npm installは不要です。Node.jsがPATHにない場合はVS Code等の静的HTTPサーバーを使用してください。本作業環境ではNode REPL経由で配信を検証しました。

## 操作の流れ

- トップの目的カードから、条件を引き継いでおすすめ食材を検索できます。
- ランキングは7指標を切り替えられます。公開画面は常に参考価格を使います。
- 「ログイン」で固定デモアカウントを利用できます。実在のメール・パスワードは不要です。
- 購入登録で食材・税込価格・可食部の内容量・日付を保存します。店舗・メモは任意です。
- 個人ランキングでは購入日が最新の有効価格を優先し、同日なら更新日時で決定します。
- 設定の目的・除外食材は個人向け提案に反映します。1日栄養目標は記録用であり、食材100gの条件には置き換えません。
- 在庫は残量・期限を登録でき、献立候補で不足量を確認できます。消費後の残量は手動で更新します。
- 設定の「すべてのデモデータを削除」で、専用キーだけを初期化できます。

## 実装済み画面（23画面）

|区分|ファイル|
|---|---|
|一般公開・必須6画面|index.html、about.html、recommend.html、ranking.html、foods.html、food-detail.html|
|デモアプリ・必須9画面|app/login.html、app/register.html、app/dashboard.html、app/recommend.html、app/ranking.html、app/purchases.html、app/purchase-new.html、app/purchase-edit.html、app/settings.html|
|推奨6画面|app/inventory.html、app/inventory-new.html、app/inventory-edit.html、app/recipes.html、app/recipe-detail.html、app/expenses.html|
|追加2画面|app/shopping.html、app/waste.html|

## 技術・構成

HTML5 / CSS3 / Vanilla JavaScript（ES Modules）。React等のフレームワーク、有料API、外部ライブラリ、外部フォント取得は使っていません。Noto Sans JPが端末にあれば使用し、日本語システムフォントにフォールバックします。

```text
├── *.html               公開6画面
├── app/                 デモ会員向け17画面
├── assets/
│   ├── css/             base・layout・components
│   ├── js/
│   │   ├── common.js    ナビ、共通UI、削除確認
│   │   ├── food-service.js 取得、検索、提案、価格換算
│   │   ├── storage.js   ブラウザ保存、破損・保存不可への対応
│   │   ├── validation.js 日付・購入入力検証
│   │   └── pages/       main、public、account、extras
│   ├── data/foods.json  30食材のサンプル
│   └── images/          自作SVG2点
├── docs/                元の設計資料6点（維持）
├── tools/               任意のローカルサーバー、テスト、資料のハッシュ
├── .nojekyll
├── IMPLEMENTATION_LOG.md
└── TEST_RESULTS.md
```

## 計算とデータ

- 栄養コスパ＝可食部100gの栄養量 ÷ 同重量の価格 × 100。
- タンパク質10gの必要金額＝100gの価格 ÷ 100gのタンパク質量 × 10。
- 購入単価＝購入金額 ÷ 可食部重量g × 100。
- 0・負数・欠損・非有限の価格は順位から除外。栄養欠損は0に置換しません。順位は丸め前の値で計算します。
- 30食材の価格は制作者設定の架空価格、栄養は未検証の動作確認用サンプルです。公的データを取得・転載したものではありません。作成日2026-12-01、取得日・食品番号は未登録です。
- すべて可食部100g相当で比較します。販売重量と可食部重量を自動補正する機能はありません。殻・皮などを除いた重量を入力してください。
- ヒーローとロゴは自作SVGです。食材カードは絵文字等の代替表示で、外部画像を直接参照しません。写真素材は未導入です。
- 3件の献立は制作者のサンプル手順。費用・栄養は食材値と重量から概算し、調味料・調理損失を含みません。

## 保存・デモ認証の制限

localStorageのfood-concierge:v1:キー配下に購入・在庫・設定等を保存します。保存データのJSONと構造を検証し、破損時は初期値と案内を表示します。保存できない場合は失敗を通知し、同一画面の一時値を保持します。再読み込み・画面移動後の永続保存は保証しません。

デモログインは画面遷移確認用です。本物の認証・認可、利用者ごとの隔離、端末間同期はありません。メールアドレスとパスワードは保存しません。表示名・メモにも実在の個人情報を入力しないでください。

## 検証

Node.jsのある環境では次を実行できます。VMモジュールを使うため、Node.jsが実験機能の警告を表示する場合があります。

```powershell
npm test
```

計算・境界値・設定の保存障害・資料の維持・HTML/JSの構文と参照ファイルを検証します。HTTP配信の確認は開発時に追加実施しました。実施結果と未検証項目はTEST_RESULTS.mdに記録しています。

## GitHub Pagesへ公開する場合

1. docs内に個人情報・公開許可のない内容がないことを確認してください。現在の資料は作者名が未入力で、ペルソナは架空設定です。外部サイトへの参照リンクがあります。
2. このフォルダをGitHubリポジトリのルートとしてpushします。.qaとnode_modulesは対象外です。
3. リポジトリのSettings → Pagesから、ブランチによる公開を選び、対象ブランチと「/(root)」を指定します。
4. 公開完了後のURLで、トップ、app配下のログイン、食材詳細のJSON取得、日本語資料リンクを確認してください。

.nojekyllを配置済み。HTML/CSS/JS/JSON/画像は相対パスとimport.meta.urlを使用しており、リポジトリ名に依存する絶対パスはありません。今回はGitHubへのpush・公開は行っていません。一般公開するとdocs内の資料も公開対象になります。

## Spring Bootへの移行

|静的画面|移行先の画面URL案|
|---|---|
|index.html|/|
|about.html|/about|
|recommend.html|/recommendations|
|ranking.html|/rankings|
|foods.html|/foods|
|food-detail.html?id=001|/foods/001|
|app/login.html、app/register.html|/app/login、/app/register|
|app/dashboard.html|/app|
|app/recommend.html、app/ranking.html|/app/recommendations、/app/rankings|
|app/purchases.html、app/purchase-new.html|/app/purchases、/app/purchases/new|
|app/purchase-edit.html?id=ID|/app/purchases/{id}/edit|
|app/settings.html|/app/settings|
|app/inventory.html、app/inventory-new.html、app/inventory-edit.html|/app/inventory、/app/inventory/new、/app/inventory/{id}/edit|
|app/recipes.html、app/recipe-detail.html|/app/recipes、/app/recipes/{id}|
|app/expenses.html、app/shopping.html、app/waste.html|/app/expenses、/app/shopping-list、/app/waste|

Thymeleafでヘッダー・フッター・ナビ・各画面をテンプレート化し、JSONは食品番号・状態・可食部を照合してMySQLへ移します。food-service.jsの検索・計算はJavaサービスへ、storage.jsの保存はMyBatis経由のDBアクセスへ移行します。IDは現行のfoodIdと履歴idの対応を維持してください。

Spring Securityで認証・所有者確認・CSRF対策を実装し、登録POST、更新PUT、削除DELETEをサーバー側で検証します。基本はサーバー描画とし、必要な部分だけfetchを使います。公的栄養・価格データの正式導入、版・地域・取得日の管理、価格更新バッチも後半工程です。

## 未実装・未検証

本物の認証、DB、外部価格API、公的データ照合、自動可食部補正、通知、自動在庫消費は未実装です。ブラウザ操作基盤が接続できず、実画面・レスポンシブ表示・キーボード・スクリーンリーダー・実ブラウザの保存と画面遷移は未検証です。WCAG 2.2 AAへの適合を保証するものではありません。
