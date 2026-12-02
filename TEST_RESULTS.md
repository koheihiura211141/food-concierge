# 検証結果

実施日：2026-12-02（日本時間）。結果：自動チェック92項目成功。

## 実施した検証

Node REPL上のNode.jsランタイムでtools/test.mjsを実行。標準assert、vm.SourceTextModuleとローカルHTTPサーバーを使用。実ブラウザは使用できていません。

- 指示書にある4つの計算例が一致。
- 0・負数・NaN・Infinity・未登録・文字列価格、0gタンパク質、栄養欠損、数値オーバーフローを処理。
- 栄養量は降順、価格・必要金額は昇順、丸め前の数値で順位を決定。
- 最新の有効な購入日、同日の更新日時、参考価格へのフォールバック、公開価格と個人価格の区別。
- 複数条件AND検索、カテゴリ、0件、5つの目的別評価、ビタミン欠損の除外、不正な栄養指定へのフォールバック。
- 購入入力と有効な日付の検証。
- 保存・読み込み、JSON破損・構造破損、保存拒否、一時値保持、専用キーのみの初期化。localStorageはテスト用の代替実装で検証。
- 文字列のHTMLエスケープ、期限切れと残量0の除外、レシピの不足量・費用計算。
- ホームのランキングとランキング画面が同一関数を使用。
- 無効な食材IDの案内と有効な詳細の生成。
- JavaScript8ファイルの構文とimportの参照先。
- HTML23画面のlang、viewport、h1、CSS・JS・画像の実在。
- ホーム、概要、ランキング、食材詳細、献立詳細で生成したリンク先が実在。
- 6資料のSHA-256が中断前の値と一致。

HTTP配信も検証し、23画面とJS/CSS/JSON/SVGが200を返すこと、JavaScriptのContent-Typeが適切なことを確認。ルート配信と /food-concierge/ サブディレクトリ配信の両方で同じ92項目を再実行しました。これは実際のGitHub Pagesへのデプロイ検証ではありません。

## チェック一覧

1. 100円・20g → 20g/100円
2. 50円・20g → 40g/100円
3. 100円・20g → タンパク質10gは50円
4. 300円・500g → 60円/100g
5. 無効価格 0
6. 無効価格 -1
7. 無効価格 NaN
8. 無効価格 Infinity
9. 無効価格 null
10. 無効価格 undefined
11. 無効価格 100
12. ゼロタンパク質で除算しない
13. 栄養の欠損は0にしない
14. 栄養0は有効
15. 負の栄養は除外
16. 重量0は無効
17. オーバーフローは無効
18. 30食材・ID重複なし
19. サンプル出典と未取得日を偽装しない
20. 無効価格・欠損値を順位から除く
21. 栄養ランキング降順
22. 価格ランキング昇順
23. 10g必要金額は昇順
24. 丸め前の数値で順位決定
25. 最新の有効な購入価格を優先
26. 未購入は参考価格
27. 標準ランキングは購入価格を参照しない
28. 同じ購入日なら更新日時で決定
29. 複数条件をANDで適用
30. 検索0件を返せる
31. カテゴリ条件
32. 目的別提案 saving
33. 目的別提案 protein
34. 目的別提案 diet
35. 目的別提案 fiber
36. 目的別提案 nutrition
37. ビタミン欠損を提案から除く
38. 不正な栄養パラメータでも表示可能
39. 無効な日付を除外
40. 購入の必須項目検証
41. 正しい購入の検証
42. 初回は空データ
43. 保存・再読み込み
44. 不正JSONから復帰
45. 型が破損した購入データから復帰
46. 初期化は専用キーだけを削除
47. 既存データがあっても保存失敗時は一時値を優先
48. 保存不可時は失敗を通知し一時値を保持
49. ユーザー文字列をエスケープ
50. 期限切れ・残量0を手持ちから除く
51. レシピの不足量と費用を計算
52. ホームのプレビューは共通ランキング使用
53. 無効な食材IDの案内
54. 有効な食材詳細と出典表示
55. 構文 assets/js/common.js
56. 構文 assets/js/food-service.js
57. 構文 assets/js/pages/account.js
58. 構文 assets/js/pages/extras.js
59. 構文 assets/js/pages/main.js
60. 構文 assets/js/pages/public.js
61. 構文 assets/js/storage.js
62. 構文 assets/js/validation.js
63. HTML・参照パス about.html
64. HTML・参照パス app/dashboard.html
65. HTML・参照パス app/expenses.html
66. HTML・参照パス app/inventory-edit.html
67. HTML・参照パス app/inventory-new.html
68. HTML・参照パス app/inventory.html
69. HTML・参照パス app/login.html
70. HTML・参照パス app/purchase-edit.html
71. HTML・参照パス app/purchase-new.html
72. HTML・参照パス app/purchases.html
73. HTML・参照パス app/ranking.html
74. HTML・参照パス app/recipe-detail.html
75. HTML・参照パス app/recipes.html
76. HTML・参照パス app/recommend.html
77. HTML・参照パス app/register.html
78. HTML・参照パス app/settings.html
79. HTML・参照パス app/shopping.html
80. HTML・参照パス app/waste.html
81. HTML・参照パス food-detail.html
82. HTML・参照パス foods.html
83. HTML・参照パス index.html
84. HTML・参照パス ranking.html
85. HTML・参照パス recommend.html
86. 生成した公開画面・献立詳細のリンク先
87. 資料原本維持 ①企画提案書.html
88. 資料原本維持 ②マーケットリサーチ.html
89. 資料原本維持 ③ペルソナシート.html
90. 資料原本維持 ④サイトマップ.html
91. 資料原本維持 ⑤ワイヤーフレーム.html
92. 資料原本維持 ⑥デザインガイドライン.html

## 未検証

- 320・375・390・768・1024・1280・1440pxの実画面、200%拡大、文字重なり、全体横スクロール、SVGの実表示。
- 実ブラウザ上の検索・フォーム送信・ページネーション・ハンバーガー・削除ダイアログ・フォーカス復帰。
- 実ブラウザ上のデモログイン→購入登録→編集→削除→個人ランキング更新→再読み込みの一連操作。
- スクリーンリーダー、キーボード通し操作、コントラスト測定、WCAG 2.2 AA監査。
- 実ブラウザのlocalStorage制限・プライベートモード・破損データからの画面復旧。
- npm start / npm test のCLI実行。この環境にnode・npmがPATH登録されておらず、同じモジュールをNode REPLで実行しました。
- GitHubへのpush、Pages公開、日本語資料リンクの公開環境での確認。

ブラウザ検証を試みましたが、内蔵ブラウザとWindows Computer Useのどちらも「Computer Use native pipe is unavailable: failed to connect native pipe（指定されたファイルが見つかりません）」となり、接続できませんでした。

## 手動確認の手順

1. READMEの方法でHTTP配信し、トップから目的を選んで複数条件検索。0件からリセット。
2. ランキング7指標を切り替え、詳細を確認。不正な食材IDも確認。
3. デモログイン後、鶏むね肉を300円・500gで登録。60円/100gになり個人ランキングだけに反映することを確認。
4. 履歴編集・削除確認のキャンセルと実行、再読み込み、設定の目的と除外食材の反映を確認。
5. 在庫の期限切れ・期限内・残量0を登録し、献立の不足量を確認。食費・買い物・廃棄も確認。
6. 上記各幅とキーボードで、ナビ・フォーム・表のスクロール・モーダルのフォーカスを確認。

## 直接ファイル起動の修正後

2026-12-02：全96項目成功。file:でのHTTP起動手順表示、HTTPでのモジュール取得失敗の案内、HTTPで正常にimportした場合の待機解除をVM上で検証。bootstrap.js構文検査を追加。実ブラウザ操作は引き続き未検証。
