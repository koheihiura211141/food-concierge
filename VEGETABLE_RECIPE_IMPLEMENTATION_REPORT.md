# 野菜類レシピ60品の実装報告

2026年12月3日。提供された `vegetable_recipes_all60.zip` の `CODEX_PROMPT.md` に従い、統合版60品を既存プロジェクトに実装した。

- 削除：60件（`recipe-133`〜`recipe-192`）。既存データの `primaryFoodId` が `food-067`〜`food-096` のものだけを対象とした。
- 追加：60件（`veg-a1`〜`veg-ad2`）。更新：初回0件。最終総数：301件。
- 保持：既存241件。肉類34品、鶏むね肉、豆腐、および野菜を副材料に使用する既存レシピを、レシピオブジェクトのSHA256比較で保持確認した。
- 判断が曖昧なため保持した削除候補：0件。
- 食材マスター：150件を維持。`assets/data/foods.json` はバイト単位で変更なし。
- 削除前バックアップ：`.qa/before-vegetable-recipes-20261203.zip`。旧レシピ一式・画像・食材マスター・既存計算関連コードを保存した。

食材との紐づけは実マスターの名称と画像IDで照合した。鶏卵、いりごま・すりごま、しょうゆ、みそ、加熱済みコーン等の表記差は確認した対応表で正規化した。わかめは水戻し後のマスターに対応する。ZIPの `main_image_ids` は画像関連食材も含んでいるため、先頭の対象野菜を主材料とし、ヨーグルト・卵・豆腐等の追加食材は既存規則で関連レシピとして紐づけた。これらを主材料切替の選択肢にして材料を置き換えることはしない。

栄養価・食費は既存の「可食部100g当たり成分値・既存参考価格×可食重量÷人数」の計算方法を使用する。未登録の調味料等だけを明示的な概算値で補う。炊飯後のご飯には生米の成分値を使用せず、炊飯後の概算成分値と、生米相当重量（炊飯後重量÷2.2）の既存参考価格を使う。炊飯前の白米は生米マスターを使用する。成分未収載は合計への未反映を画面で明示する。レシピ詳細表示時にも現在の食材価格で再計算する。

添付WebP60枚をそのまま使用し、各画像のSHA256を検証した。旧画像60枚は他のレシピで共有していないことを確認して削除した。レシピ詳細にAI生成の完成イメージ、栄養価・食費が目安である旨、クリック可能な参考元リンクとURL本文を表示する。既存デザイン・検索・レスポンシブ構成を利用し、作業進捗や再開ボタンは追加していない。

変更ファイル：

- `recipe_pack/recipes.json`：60品の置換、旧ID参照除去、新規の主材料・関連食材リンク。
- `recipe_pack/images/veg-*.webp`：提供画像60枚追加。
- `recipe_pack/images/recipe-133.svg`〜`recipe-192.svg`：旧画像60枚削除。
- `assets/js/vegetable-recipe-calculation.js`：野菜レシピの計算と未登録食材の概算根拠。
- `assets/js/recipe-service.js`：野菜画像パスの許可。
- `assets/js/pages/recipes.js`：野菜レシピの再計算、参考元URL本文の表示。
- `tools/import-vegetable-recipes.mjs`：バックアップ存在確認、照合、限定削除、IDによる更新、画像取り込み。再実行時の重複登録を防止する。
- `tools/vegetable-migration-fixture.json`：初回の削除一覧、保持データ・マスター・追加画像のハッシュ証跡。
- `tools/test-vegetable-recipes.mjs`：今回の60品・既存保持・再計算・参照を検証。
- `tools/test-recipes.mjs`、`tools/test-meat-recipes.mjs`、`tools/run-tests.mjs`：置換後データに対応した回帰検証。
- `tools/test-recipes-browser.mjs`：PC・タブレット・スマートフォンで全60品を確認。
- `tools/test.mjs`：既存VMテストの共有依存ロード競合を修正。共有モジュール作成をPromiseで一元化し、依存のリンクをVMに任せる。
- `VEGETABLE_RECIPE_IMPLEMENTATION_REPORT.md`：本報告。

作業開始前から変更されていた `assets/js/common.js`、`assets/js/pages/public.js`、`assets/js/pages/recommendation-modes.js`、`foods.html`、`recommend.html` には今回の編集を加えていない。

検証結果：

- 全493項目の既存回帰・食材データ・価格テスト成功。さらにレシピ全体、肉類保持、野菜移行テスト成功。
- 新規60件、対象食材ごとに主材料レシピ2件、食材マスター150件、全レシピ301件、使用画像298種を確認。
- 削除対象60件の残存なし、削除済みIDへの食材参照なし。ID・料理名重複なし、画像リンク切れなし。
- 同じZIPの再取り込み結果：追加0件・更新60件・削除0件。登録データが変わらないことを確認。
- 添付画像60枚と料理名の対応を3枚の一覧画像で目視確認。全60件の詳細画面で料理名・画像パス・画像読み込み・栄養・参考元を検証。
- Chromeで1440×1000、768×1024、390×844の各幅について全60件を検証。追加で320px幅の代表3件、参考元URL折り返し、横はみ出しがないことを確認し、PC・スマートフォンのスクリーンショットを目視確認。
- 食材検索、料理検索、既存の絞り込み・ランキング・提案、関連レシピ、豆腐の主材料レシピ維持、鶏もも肉の切替、旧IDの非表示を確認。
- 通信失敗・画像取得失敗時の既存代替表示と再試行を確認。ブラウザの未捕捉例外0件。
- GitHub Pages相当の `/food-concierge/` サブパス配信で検証。`git diff --check` 成功。

確認用証跡は `.qa/vegetable-data-results.json`、`.qa/vegetable-full-test-results.json`、`.qa/recipe-browser-results.json`、`.qa/vegetable-contact-1.png`〜`vegetable-contact-3.png`、`.qa/vegetable-final-pc.png`、`.qa/vegetable-final-sp.png` 等に保存した。`.qa` は既存のGit除外対象である。

実装上の未解決問題はなし。実機スマートフォン・調理実試験・外部参考元URLの現時点での到達性は未検証。動作確認はローカルのブラウザによるもので、公開先へのデプロイは実施していない。
