> 最新価格状況（2026-12-02）：全150食材に参考価格を反映（公的統計由来73件＋追加77件）。統計換算55件・推定95件、未取得0件。メーカー希望11件・標準公表18件・店舗販売45件・重量仮定3件を追加し、出典・換算仮定・税区分不明などの注意を表示します。詳細は[価格反映報告](PRICE_IMPORT_REPORT.md)の「全150食材への価格反映完了」を参照。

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
│   ├── data/foods.json  150食材の公式成分データ
│   └── images/          自作SVG2点
├── docs/                元の設計資料6点（維持）
├── tools/               任意のローカルサーバー、テスト、資料のハッシュ
├── .nojekyll
├── IMPLEMENTATION_LOG.md
└── TEST_RESULTS.md
```

## 計算とデータ

- 掲載食品は指定の150種類・11カテゴリ。既存の001〜030は対応する食材で維持しています。
- 栄養は文部科学省「日本食品標準成分表（八訂）増補2023年」本表・脂肪酸成分表、2026年3月27日更新ファイルから引用。2026年12月2日取得。正誤表との照合済みです。
- 可食部100g当たりの食品番号・正式名称・状態・廃棄率・21栄養項目を保持します。白米は炊飯前、スパゲッティは乾、うどんはゆでなど状態を区別します。
- 括弧値は公式推計として保持。Trは微量、-や空欄は未収載で、数値を推測せずnullとして計算から除外します。公式の明示的0は保持します。
- 価格はassets/data/prices.jsonに分離。全150件に参考価格を反映しました。公的統計由来73件に、メーカー希望小売価格11件・標準公表価格18件・店舗販売価格45件・重量仮定による換算3件を追加しています。統計換算55件・推定95件、未取得0件です。個別商品の価格と全国平均、実測と仮定による換算を区別し、税区分不明の真カレイはその旨を明示します。[価格反映報告](PRICE_IMPORT_REPORT.md)も参照してください。
- 栄養コスパ＝可食部100gの栄養量 ÷ 同重量の価格 × 100。タンパク質10gの必要金額＝100gの価格 ÷ タンパク質量 × 10。
- 購入単価＝購入金額 ÷ 可食部重量g × 100。参考価格は金額 ÷（販売重量 × 可食部率）×100で換算できます。
- 調査済み価格・推定参考価格・自分の購入価格を区別し、未取得価格は0円にしません。出典・日付・正の金額・重量・可食部率を検証して反映します。
- ホームの提供画像・キャラクターは維持。150食材の写真は未登録で共通の自作プレースホルダーを表示します。imagePathへローカル画像を追加するとカード・詳細に反映されます。
- 保存方法、保存期間、冷凍可否、調理法は未調査のため空欄です。期限を推測しません。数値タグの基準はDATA_EXPANSION_REPORT.mdに記載しています。
- レシピ3件はオリジナルのサンプル。費用未取得を0円とせず、調味料と調理損失を含まない概算として表示します。

詳細なカテゴリ別件数、150食品の照合表、取得状況、変更ファイルは[データ拡充報告](DATA_EXPANSION_REPORT.md)を参照してください。

## 食材・価格の更新

1. tools/food-selection.jsonで表示名・公式食品番号・正式名・状態・別名を管理します。既存IDを変更・再利用しないでください。
2. 公式Excelを再取得・抽出する場合は、PowerShellでtools/update-food-data.ps1を実行します。PowerShell/.NETとNode.jsを使用し、外部ライブラリは不要です。実行ポリシーがファイル実行を許可しない場合は、ポリシーを変更せず、スクリプトの内容を確認してPowerShellへ貼り付けて実行できます。
3. 保存済みの抽出JSONから再生成するだけなら npm run data:build を実行します。元Excel・抽出JSON・取得日・SHA-256を記録しています。
4. 150件の検証条件を将来変更する場合は、tools/import-foods.mjsとtools/test-food-data.mjsの件数・カテゴリ条件も更新します。日常の編集は選定ファイルに集約します。栄養値を直接手修正しないでください。
5. 参考価格はprices.jsonのentriesへ foodId、amount（税込円。税区分未確認の場合は taxIncluded:null と注記）、weight（販売g）、edibleRate（0より大きく1以下）、type（verified/estimated）、source、date（YYYY-MM-DD）、regionを追加します。verifiedは調査済み、estimatedは推定値です。
6. 食材写真はassets/images内に置き、選定ファイルへimagePathを追加して再生成します。ファイル名は半角英小文字・数字・ハイフン。画像の権利確認も行ってください。
7. npm testで公式照合と既存機能を確認します。新しい版を使うときはダウンロードURL・列構成・正誤表・食品状態を改めて確認してください。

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

Spring Securityで認証・所有者確認・CSRF対策を実装し、登録POST、更新PUT、削除DELETEをサーバー側で検証します。基本はサーバー描画とし、必要な部分だけfetchを使います。公的栄養データは今回導入済みです。今後はDBへの移管、価格データの調査・版・地域・取得日の管理、価格更新バッチが必要です。

## 未実装・未検証

本物の認証、DB、外部価格API、参考価格の定期自動更新、保存情報の調査、通知、自動在庫消費は未実装です。ブラウザ操作基盤が接続できず、実画面・レスポンシブ表示・キーボード・スクリーンリーダー・実ブラウザの保存と画面遷移は未検証です。WCAG 2.2 AAへの適合を保証するものではありません。

取得済み価格の再生成は npm run prices:build。次の調査月へ更新する場合は、元資料・銘柄・調査対象期間・取得日も更新し、npm testを実行してください。

## 提供レシピパック

食材詳細の「この食材で作れるレシピ」から公開レシピ詳細へ遷移できます。`recipe_pack/recipes.json` と `recipe_pack/images/` を使用します。`recipe.html?id=recipe-001` で直接アクセスできます。レシピは実調理未検証、画像は簡略イラスト、栄養価は未算出です。

GitHub Pagesはビルド不要です。既存のHTMLとassetsに加え、recipe.html・recipe_packフォルダ・.nojekyllを公開元ルートへ含めてください。ローカルは `npm start` で開きます。

`npm test` は既存機能とレシピデータを検証します。`npm run test:recipes:browser` はChromeでPC/SPの遷移、画像、既存検索・ランキング・目的別提案、エラー表示を検証します。Chromeが標準配置以外の場合はCHROME_PATHを指定してください。今回の検証範囲・照合結果・変更ファイルは [RECIPE_IMPLEMENTATION_REPORT.md](RECIPE_IMPLEMENTATION_REPORT.md) を参照してください。上記の過去の未検証記述に対し、今回この範囲の実ブラウザ検証を実施済みです。
