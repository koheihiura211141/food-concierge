# 肉類レシピ34品 実装報告

実装日：2026-12-03（日本時間）。既存の食材ページ・料理検索・レシピ詳細のデータ構造を使用。ZIP内の追加指示より、ユーザー指定の削除・置換を優先しました。GitHub Pagesへのpush・公開は行っていません。

## 件数と保存

- 実装前303品 → 旧36品削除 → 新34品追加 → 実装後301品。
- 鶏むね肉8品を含む対象外267品はJSON内容のSHA-256が変更前と一致。食材マスター150品目はファイル全体のSHA-256が一致。
- 削除前のGit状態はクリーン。復元用ZIP：`.qa/before-meat-recipes-20261203.zip`。変更前コミット：`5d4efd3a79b862438ab218b9141499ef1d53efc7`。バックアップZIPは変更前の全追跡ファイルを収録。復元時はこのZIPを別ディレクトリに展開して比較・復元できます。追加ファイルはZIPに含まれません。

## 削除した36品

- recipe-005：鶏もも肉（皮なし）のしょうが焼き
- recipe-006：鶏もも肉（皮なし）のトマト煮
- recipe-007：鶏もも肉（皮あり）の香ばし焼き
- recipe-008：鶏もも肉（皮あり）のしょうが焼き
- recipe-009：鶏ささみのキャベツ蒸し
- recipe-010：鶏ささみの卵炒め
- recipe-011：鶏ひき肉の野菜そぼろ丼
- recipe-012：鶏ひき肉と豆腐のつくね
- recipe-013：鶏手羽元のしょうが煮
- recipe-014：鶏手羽元のトマト煮
- recipe-015：鶏レバーのしょうが焼き
- recipe-016：鶏レバーのしょうが煮
- recipe-017：砂肝のしょうが焼き
- recipe-018：砂肝の香ばし焼き
- recipe-019：豚ヒレ肉のしょうが焼き
- recipe-020：豚ヒレ肉のキャベツ蒸し
- recipe-021：豚ロース肉のしょうが焼き
- recipe-022：豚ロース肉とキャベツのフライパン蒸し
- recipe-023：豚もも肉とキャベツのフライパン蒸し
- recipe-024：豚もも肉のトマト煮
- recipe-025：豚バラ肉とキャベツのフライパン蒸し
- recipe-026：豚バラ肉と野菜のスープ
- recipe-027：豚肩ロース肉のしょうが焼き
- recipe-028：豚肩ロース肉のトマト煮
- recipe-029：豚ひき肉の野菜そぼろ丼
- recipe-030：豚ひき肉と豆腐のつくね
- recipe-031：牛もも肉（赤身）のしょうが焼き
- recipe-032：牛もも肉（赤身）とキャベツのフライパン蒸し
- recipe-033：牛肩ロース肉とキャベツのフライパン蒸し
- recipe-034：牛肩ロース肉のトマト煮
- recipe-035：牛ひき肉の野菜そぼろ丼
- recipe-036：牛ひき肉と豆腐のつくね
- recipe-037：ロースハムの卵炒め
- recipe-038：ロースハムとトマトのサラダ
- recipe-039：ウインナーと野菜のスープ
- recipe-040：ウインナーとキャベツのフライパン蒸し

## 登録した34品

鶏肉12品、豚肉12品、牛肉6品、肉加工食品4品。

- meat-a1：照り焼きチキン
- meat-a2：親子丼
- meat-b1：エビチリ風ささみ
- meat-b2：ささみとキャベツのねぎ和え
- meat-c1：もやしのつくねバーグ
- meat-c2：ふわふわ豆腐ハンバーグ
- meat-d1：手羽元と卵のさっぱり煮
- meat-d2：手羽元と大根の甘酢煮
- meat-e1：鶏レバーのしょうが甘辛煮
- meat-e2：鶏レバーのニラもやし炒め
- meat-f1：砂肝と長ねぎの塩レモン炒め
- meat-f2：砂肝のニラもやし炒め
- meat-g1：豚ヒレ肉のおろしたまねぎソテー
- meat-g2：豚ヒレ肉のピカタ
- meat-h1：豚肉のしょうが焼き
- meat-h2：肉巻きキャベツの照り焼き
- meat-i1：トマトドレッシングの豚しゃぶサラダ
- meat-i2：豚肉とにんじんの甘辛炒め
- meat-j1：豚バラともやしのとろみ炒め
- meat-j2：豚バラとキャベツの蒸し料理
- meat-k1：ポークジンジャー
- meat-k2：豚肩ロースのねぎ塩焼き
- meat-l1：麻婆豆腐
- meat-l2：厚揚げと豚ひき肉のとろとろ煮
- meat-m1：牛肉とピーマンの青椒肉絲風
- meat-m2：牛赤身肉のガーリックステーキ
- meat-n1：牛肉とたまねぎの甘辛牛丼
- meat-n2：牛肉とキャベツのすき焼き風
- meat-o1：牛ひき肉とキャベツの辛みそ炒め
- meat-o2：牛ひき肉の肉じゃが
- meat-p1：キャベツとハムの卵炒め
- meat-p2：きゅうりとハムの和風サラダ
- meat-q1：ウインナーとじゃがいものジャーマンポテト風
- meat-q2：ウインナーと小松菜の卵炒め

## 食材との紐づけ

46食材から参照。主材料リンク36件、関連リンク146件。画像IDと実食材IDは食材名・imageMappingIdの両方で検証し、ingredients.foodIdには実食材IDを保存。鶏もも肉は2レシピを皮あり・皮なしで共有し、食材ページの遷移元または詳細の主材料選択で栄養・費用を再計算します。同一レシピの複製はありません。

|食材（レシピ管理ID）|新規のメインレシピ|新規の関連レシピ|
|---|---|---|
|鶏もも肉（皮なし）（food-003）|meat-a1、meat-a2|—|
|鶏もも肉（皮あり）（food-004）|meat-a1、meat-a2|—|
|鶏ささみ（food-005）|meat-b1、meat-b2|—|
|鶏ひき肉（food-006）|meat-c1、meat-c2|—|
|鶏手羽元（food-007）|meat-d1、meat-d2|—|
|鶏レバー（food-008）|meat-e1、meat-e2|—|
|砂肝（food-009）|meat-f1、meat-f2|—|
|豚ヒレ肉（food-010）|meat-g1、meat-g2|—|
|豚ロース肉（food-011）|meat-h1、meat-h2|—|
|豚もも肉（food-012）|meat-i1、meat-i2|—|
|豚バラ肉（food-013）|meat-j1、meat-j2|—|
|豚肩ロース肉（food-014）|meat-k1、meat-k2|—|
|豚ひき肉（food-015）|meat-l1、meat-l2|—|
|牛もも肉（赤身）（food-016）|meat-m1、meat-m2|—|
|牛肩ロース肉（food-017）|meat-n1、meat-n2|—|
|牛ひき肉（food-018）|meat-o1、meat-o2|—|
|ロースハム（food-019）|meat-p1、meat-p2|—|
|ウインナー（food-020）|meat-q1、meat-q2|—|
|鶏卵（全卵）（food-045）|—|meat-a2、meat-d1、meat-g2、meat-p1、meat-q2|
|木綿豆腐（food-055）|—|meat-c2|
|絹ごし豆腐（food-056）|—|meat-l1|
|厚揚げ（food-060）|—|meat-l2|
|キャベツ（food-067）|—|meat-b2、meat-h1、meat-h2、meat-j2、meat-k1、meat-n2、meat-o1、meat-p1|
|もやし（food-068）|—|meat-c1、meat-e2、meat-f2、meat-j1、meat-k2|
|トマト（food-070）|—|meat-i1、meat-k1|
|ミニトマト（food-071）|—|meat-a1、meat-g1、meat-g2、meat-h1|
|レタス（food-072）|—|meat-a1、meat-g1、meat-g2、meat-i1、meat-m2|
|たまねぎ（food-073）|—|meat-a2、meat-c2、meat-g1、meat-h1、meat-i1、meat-k1、meat-n1、meat-n2、meat-o2、meat-q1|
|にんじん（food-074）|—|meat-i2、meat-o2|
|小松菜（food-076）|—|meat-q2|
|大根（food-078）|—|meat-c2、meat-d2|
|きゅうり（food-079）|—|meat-p2|
|ピーマン（food-080）|—|meat-m1|
|長ねぎ（food-084）|—|meat-a2、meat-b1、meat-b2、meat-c1、meat-c2、meat-d2、meat-f1、meat-j1、meat-k2、meat-l1、meat-l2、meat-o1|
|ニラ（food-085）|—|meat-e2、meat-f2|
|にんにく（food-095）|—|meat-b1、meat-e2、meat-f1、meat-f2、meat-g1、meat-k2、meat-l1、meat-m1、meat-m2|
|しょうが（food-096）|—|meat-b1、meat-c1、meat-d1、meat-d2、meat-e1、meat-e2、meat-h1、meat-k1、meat-l1、meat-l2|
|しいたけ（food-100）|—|meat-n2|
|白米（food-104）|—|meat-a2、meat-n1|
|じゃがいも（food-116）|—|meat-m1、meat-o2、meat-q1|
|レモン（food-133）|—|meat-f1、meat-k2|
|ごま（food-143）|—|meat-b2、meat-i2、meat-p2|
|オリーブオイル（food-146）|—|meat-g1、meat-g2、meat-h2、meat-i1、meat-k1、meat-m2、meat-o2、meat-p1、meat-p2、meat-q1、meat-q2|
|ごま油（food-147）|—|meat-b1、meat-c1、meat-c2、meat-e2、meat-f1、meat-f2、meat-i2、meat-k2、meat-l1、meat-l2、meat-m1、meat-o1|
|米みそ（food-148）|—|meat-l1、meat-o1|
|こいくちしょうゆ（food-149）|—|meat-a1、meat-a2、meat-b1、meat-c1、meat-c2、meat-d1、meat-d2、meat-e1、meat-e2、meat-f2、meat-g1、meat-h1、meat-h2、meat-i1、meat-i2、meat-j1、meat-j2、meat-k1、meat-l1、meat-l2、meat-m1、meat-n1、meat-n2、meat-o1、meat-o2、meat-p1、meat-p2、meat-q2|

## 画像・表示・計算

- 添付WebP34枚をそのまま使用。全画像のSHA-256がZIPの画像と一致。meat-b2はZIPに含まれる修正版。旧レシピ専用SVG36枚を削除し、共有画像は維持。
- 34枚の一覧を目視確認。料理名との大きな食い違いは見当たりません。切り出し由来の付け合わせや盛り付けは参考イメージです。牛ステーキの画像の赤みは添付注記を維持。
- 画像は既存のobject-fit:containで比率を保持し、lazy loading・代替テキスト・AI生成表示を適用。
- 料理説明、調理時間、人数、材料・分量、手順、費用、5栄養素、参考元を既存詳細に表示。参考元は元JSONのURLを保持し、別タブ・noopener noreferrerを指定。参考元の画像や文章は取り込んでいません。
- 既存の可食部100g成分値と参考価格・個人購入価格による重量換算を優先。未登録調味料15種はmeat-recipe-calculation.jsに明記した仮定値。未登録食材の架空IDは作成していません。
- 砂肝の炭水化物、こいくちしょうゆの食物繊維はマスター未測定のため、その材料の当該成分を合計に含めず、画面に明示。完全な分析値ではありません。白米は炊飯前重量、手羽元は骨込み購入重量と可食部重量を分けています。
- 使用食材・購入価格による変動、加熱損失・煮汁・酒の揮発の未反映を画面に明記。

## ファイル

変更：

- recipe_pack/recipes.json
- assets/js/recipe-service.js
- assets/js/pages/recipes.js
- tools/test-recipes.mjs
- tools/test-recipes-browser.mjs
- tools/run-tests.mjs

追加：

- assets/js/meat-recipe-calculation.js
- tools/import-meat-recipes.mjs
- tools/meat-migration-fixture.json
- tools/test-meat-recipes.mjs
- MEAT_RECIPE_IMPLEMENTATION_REPORT.md
- recipe_pack/images/meat-a1.webp ～ meat-q2.webp（a～q各2枚、34ファイル）

削除：recipe_pack/images/recipe-005.svg ～ recipe-040.svg（36ファイル）。

ローカルQA・バックアップ・ZIP展開先は.gitignore対象の.qa/内。

## 検証と制限

- 既存の回帰・食材・価格テスト491件とレシピ整合性テストが成功。追加の移行検証で267品保持、マスター不変、36品完全削除、34品の名前・画像ハッシュ・全登録材料リンク・再計算・鶏もも共有を検証。
- GitHub Pages相当の /food-concierge/ サブパスでPC1440×1000・タブレット768×1024・スマートフォン390×844の実Chromeテストを実施。詳細結果は .qa/recipe-browser-results.json。
- 参考元27ユニークURLへのNodeからの全件HTTP取得は、この環境でfetch failedとなり到達確認できませんでした。ブラウジングツールでは、ささみキャベツ・豆腐ハンバーグ・牛丼・小松菜ウインナーの4参考ページの到達と料理の対応を確認。全件の外部サイト到達・将来のリンク維持は未保証。
- 実調理および外部公開は未実施。個人端末固有の表示や実売価格は検証対象外。

## 最終動作確認結果・修正内容

最終ブラウザテストは3画面幅すべて成功。34品×3画面の画像読み込み・料理名・食物繊維表示・外部リンク属性・横はみ出しなしを検証。料理検索では鶏もも肉の皮あり・皮なしから同じ2品が重複なく表示され、無関係なキーワードで0件になることを確認。旧IDは未登録案内、関連レシピ・画像失敗時の代替表示・データ取得失敗からの再試行も成功。JavaScript未捕捉例外0件。git diff --check成功。

修正した問題：既存の画像URL許可条件が新規meat-WebPを拒否していた点、詳細に食物繊維と料理説明の表示がなかった点、鶏もも肉の共通レシピで材料と栄養を切り替える手段がなかった点、参考リンクに外部リンク属性がなかった点を修正。検証コードは旧303品・1食材1主材料の固定条件を新構造に更新し、移行保持検証を通常テストに追加。ブラウザテストの食材IDの取り違え・検索条件の持ち越しも修正しました。

未解決事項は上記の栄養未測定成分・調味料仮定値・全外部URLの到達確認・未公開です。確認済みの機能障害は残っていません。
