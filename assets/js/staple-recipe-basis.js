// 100g当たりの公式代表値と添付資料の仮定単価。食材マスターとは別管理。
export const stapleRecipeBasis = {
  "grain:白米（炊飯後）": {
    "foodNumber": "01088",
    "officialName": "こめ　［水稲めし］　精白米　うるち米",
    "values": [
      156,
      2.5,
      0.3,
      37.1,
      1.5,
      31.099999999999998
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price",
    "priceFoodId": "015",
    "priceYield": 2.2
  },
  "grain:1:梅干し": {
    "values": [
      33,
      0.9,
      0.1,
      10.5,
      3.6,
      180
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:青じそ": {
    "values": [
      32,
      3.9,
      0.1,
      7.5,
      7.3,
      350
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:だし汁": {
    "values": [
      2,
      0.3,
      0,
      0.2,
      0,
      3
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:玄米（炊飯後）": {
    "foodNumber": "01085",
    "officialName": "こめ　［水稲めし］　玄米",
    "values": [
      152,
      2.8,
      1,
      35.6,
      1.4,
      63.818181818181806
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price",
    "priceFoodId": "112",
    "priceYield": 2.2
  },
  "grain:1:コチュジャン": {
    "values": [
      230,
      5,
      2,
      48,
      2,
      130
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:お好み焼きソース": {
    "values": [
      130,
      1,
      0,
      31,
      1,
      60
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:マヨネーズ": {
    "values": [
      668,
      1.4,
      75.3,
      0.7,
      0,
      140
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:青のり": {
    "values": [
      164,
      29,
      5,
      41,
      38,
      500
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:トマト缶": {
    "foodNumber": "06184",
    "officialName": "（トマト類）　加工品　ホール　食塩無添加",
    "values": [
      21,
      0.9,
      0.2,
      4.4,
      1.3,
      40
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:粉チーズ": {
    "foodNumber": "13038",
    "officialName": "＜牛乳及び乳製品＞　（チーズ類）　ナチュラルチーズ　パルメザン",
    "values": [
      445,
      44,
      30.8,
      1.9,
      0,
      450
    ],
    "salt": 3.8,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:1:コンソメ": {
    "values": [
      235,
      7,
      4,
      43,
      0,
      150
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:パセリ": {
    "values": [
      36,
      4,
      0.7,
      6.3,
      6.8,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:黄パプリカ": {
    "values": [
      28,
      0.8,
      0.2,
      7,
      1.3,
      130
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:塩": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      2
    ],
    "salt": 100,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:1:こしょう": {
    "values": [
      326,
      10.9,
      6,
      63.7,
      25.2,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:ピザ用チーズ": {
    "foodNumber": "13036",
    "officialName": "＜牛乳及び乳製品＞　（チーズ類）　ナチュラルチーズ　ゴーダ",
    "values": [
      356,
      25.8,
      29,
      1.4,
      0,
      230
    ],
    "salt": 2,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:2:ケチャップ": {
    "values": [
      119,
      1.5,
      0.1,
      27.6,
      0.5,
      60
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:マヨネーズ": {
    "values": [
      668,
      1.4,
      75.3,
      0.7,
      0,
      140
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:こしょう": {
    "values": [
      326,
      10.9,
      6,
      63.7,
      25,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:マスタード": {
    "values": [
      174,
      6,
      10,
      15,
      3,
      200
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:青ねぎ": {
    "values": [
      27,
      1.8,
      0.3,
      5.7,
      2.6,
      120
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:めんつゆ（3倍濃縮）": {
    "values": [
      98,
      4,
      0,
      20,
      0,
      65
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:2:酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:ケチャップ": {
    "values": [
      104,
      1.6,
      0.2,
      27.4,
      1.7,
      60
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:唐辛子": {
    "values": [
      270,
      14,
      12,
      58,
      46,
      500
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:塩": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      3
    ],
    "salt": 100,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:パセリ": {
    "values": [
      36,
      4,
      0.7,
      6.3,
      6.8,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:中華麺（蒸し）": {
    "foodNumber": "01049",
    "officialName": "こむぎ　［中華めん類］　蒸し中華めん　蒸し中華めん",
    "values": [
      162,
      4.9,
      1.7,
      35.6,
      3.1,
      40
    ],
    "salt": 0.3,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:3:豚こま切れ肉": {
    "values": [
      201,
      19,
      14,
      0,
      0,
      150
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:焼きそばソース": {
    "values": [
      130,
      1.5,
      0.1,
      31,
      0,
      70
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:青のり": {
    "values": [
      150,
      20,
      2,
      40,
      35,
      800
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:きくらげ（戻し）": {
    "foodNumber": "08007",
    "officialName": "（きくらげ類）　きくらげ　ゆで",
    "values": [
      14,
      0.6,
      0.2,
      5.2,
      5.2,
      70
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:3:オイスターソース": {
    "values": [
      105,
      7.7,
      0.3,
      18,
      0,
      100
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:片栗粉": {
    "values": [
      338,
      0.1,
      0.1,
      81.6,
      0,
      40
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:顆粒だし": {
    "values": [
      224,
      24,
      0,
      32,
      0,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:みりん": {
    "values": [
      241,
      0.3,
      0,
      43,
      0,
      50
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:3:砂糖": {
    "values": [
      391,
      0,
      0,
      99,
      0,
      30
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:さつまいも": {
    "foodNumber": "02045",
    "officialName": "＜いも類＞　（さつまいも類）　さつまいも　塊根　皮つき　生",
    "values": [
      127,
      0.9,
      0.5,
      33.1,
      2.8,
      55
    ],
    "salt": 0.1,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:4:だし汁": {
    "values": [
      3,
      0.3,
      0,
      0.3,
      0,
      8
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:みりん": {
    "values": [
      241,
      0.3,
      0,
      43,
      0,
      50
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:砂糖": {
    "values": [
      391,
      0,
      0,
      99,
      0,
      30
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:青ねぎ": {
    "values": [
      27,
      1.8,
      0.3,
      5.7,
      2.6,
      120
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:片栗粉": {
    "values": [
      338,
      0.1,
      0.1,
      81.6,
      0,
      45
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:サラダ油": {
    "values": [
      921,
      0,
      100,
      0,
      0,
      100
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:梅干し": {
    "values": [
      33,
      0.9,
      0.2,
      10.5,
      2.5,
      250
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:唐辛子": {
    "values": [
      270,
      12,
      5,
      58,
      40,
      600
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:4:豚こま切れ肉": {
    "values": [
      220,
      18,
      16,
      0,
      0,
      150
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "grain:たらこ": {
    "foodNumber": "10202",
    "officialName": "＜魚類＞　（たら類）　すけとうだら　たらこ　生",
    "values": [
      131,
      24,
      4.7,
      0.4,
      0,
      350
    ],
    "salt": 4.6,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "grain:4:バター": {
    "values": [
      700,
      0.6,
      81,
      0.2,
      0,
      220
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed:乾燥わかめ": {
    "foodNumber": "09044",
    "officialName": "わかめ　カットわかめ　乾",
    "values": [
      186,
      17.9,
      4,
      42.1,
      39.2,
      400
    ],
    "salt": 23.5,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "seaweed::穀物酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::砂糖": {
    "values": [
      391,
      0,
      0,
      99.2,
      0,
      30
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::塩": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      10
    ],
    "salt": 100,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::鶏ガラスープの素": {
    "values": [
      217,
      12,
      1,
      37,
      0,
      200
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed:乾燥芽ひじき": {
    "foodNumber": "09050",
    "officialName": "ひじき　ほしひじき　ステンレス釜　乾",
    "values": [
      180,
      9.2,
      3.2,
      58.4,
      51.8,
      450
    ],
    "salt": 4.7,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "seaweed::だし汁": {
    "values": [
      3,
      0.3,
      0,
      0.3,
      0,
      8
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::みりん": {
    "values": [
      241,
      0.3,
      0,
      43.2,
      0,
      50
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::マヨネーズ": {
    "values": [
      668,
      1.7,
      74.8,
      1.5,
      0,
      110
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::サラダ油": {
    "values": [
      921,
      0,
      100,
      0,
      0,
      100
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed:生もずく": {
    "foodNumber": "09038",
    "officialName": "（もずく類）　もずく　塩蔵　塩抜き",
    "values": [
      4,
      0.2,
      0.1,
      1.4,
      1.4,
      90
    ],
    "salt": null,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "approximation": "生もずくに対し塩蔵・塩抜き状態を近似使用"
  },
  "seaweed::小麦粉": {
    "values": [
      349,
      8.3,
      1.5,
      75.8,
      2.5,
      35
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed::片栗粉": {
    "values": [
      330,
      0.1,
      0.1,
      81.6,
      0,
      45
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "seaweed:温かいご飯": {
    "foodNumber": "01088",
    "officialName": "こめ　［水稲めし］　精白米　うるち米",
    "values": [
      156,
      2.5,
      0.3,
      37.1,
      1.5,
      31.099999999999998
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price",
    "priceFoodId": "015",
    "priceYield": 2.2
  },
  "seaweed::青ねぎ": {
    "values": [
      27,
      1.8,
      0.3,
      5.7,
      2.6,
      120
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake:はんぺん": {
    "foodNumber": "10385",
    "officialName": "＜水産練り製品＞　はんぺん",
    "values": [
      93,
      9.9,
      1,
      11.4,
      0,
      120
    ],
    "salt": 1.5,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "fishcake::青じそ": {
    "values": [
      32,
      3.9,
      0.1,
      7.5,
      7.3,
      300
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake::片栗粉": {
    "values": [
      338,
      0.1,
      0.1,
      81.6,
      0,
      40
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake::サラダ油": {
    "values": [
      900,
      0,
      100,
      0,
      0,
      60
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake::みりん": {
    "values": [
      241,
      0.3,
      0,
      43,
      0,
      50
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake:かまぼこ": {
    "foodNumber": "10379",
    "officialName": "＜水産練り製品＞　蒸しかまぼこ",
    "values": [
      93,
      12,
      0.9,
      9.7,
      0,
      130
    ],
    "salt": 2.5,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "fishcake::マヨネーズ": {
    "values": [
      668,
      1.4,
      75.3,
      0.7,
      0,
      100
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake:わさび": {
    "foodNumber": "17081",
    "officialName": "＜香辛料類＞　わさび　練り",
    "values": [
      265,
      3.3,
      10.3,
      39.8,
      0,
      300
    ],
    "salt": 6.1,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price",
    "missingNutrients": [
      "食物繊維"
    ]
  },
  "fishcake::青ねぎ": {
    "values": [
      27,
      1.8,
      0.3,
      5.7,
      2.6,
      100
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake::だし汁": {
    "values": [
      3,
      0.3,
      0,
      0.3,
      0,
      8
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake:さつま揚げ": {
    "foodNumber": "10386",
    "officialName": "＜水産練り製品＞　さつま揚げ",
    "values": [
      116,
      11.3,
      2.4,
      12.6,
      0,
      130
    ],
    "salt": 2,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "fishcake::砂糖": {
    "values": [
      391,
      0,
      0,
      99,
      0,
      30
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake:カニカマ": {
    "foodNumber": "10376",
    "officialName": "＜水産練り製品＞　かに風味かまぼこ",
    "values": [
      89,
      12.1,
      0.5,
      9.2,
      0,
      120
    ],
    "salt": 2.2,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price"
  },
  "fishcake:ご飯": {
    "foodNumber": "01088",
    "officialName": "こめ　［水稲めし］　精白米　うるち米",
    "values": [
      156,
      2.5,
      0.3,
      37.1,
      1.5,
      31.099999999999998
    ],
    "salt": 0,
    "sourceUrl": "https://www.mext.go.jp/content/20260327-mxt_kagsei-mext-000029402_02.xlsx",
    "priceStatus": "assumed-state-price",
    "priceFoodId": "015",
    "priceYield": 2.2
  },
  "fishcake::酢": {
    "values": [
      25,
      0.1,
      0,
      2.4,
      0,
      30
    ],
    "salt": null,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  },
  "fishcake::水": {
    "values": [
      0,
      0,
      0,
      0,
      0,
      0
    ],
    "salt": 0,
    "source": "添付資料の仮定値",
    "priceStatus": "assumed"
  }
};
