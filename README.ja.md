# Meguruto

[English](README.md) | 日本語

日帰りや週末の小旅行に最適な、出発地を考慮した日本旅行プランナーです。

**[meguruto.app](https://meguruto.app)**でぜひお試しください。ゲストとして閲覧や計画を立てることも、会員登録をして旅程を保存し、複数のデバイス間で同期させることも可能です。

![Meguruto homepage](docs/assets/meguruto-homepage.png)

## なぜこれを作ったのか

日本に移住してからは、簡単な旅行の計画を立てるだけでも、一度に5つのタブを開く必要がありました。移動時間を確認するためのGoogleマップ、天気予報、運賃計算ツール、旅行ブログ、そして場所を比較するためのメモアプリです。

観光スポットのリストは数多くありますが、実際にどこから出発するかという条件を絞り込んだものはほとんどありません。Megurutoなら、その選択を一か所で済ませることができます。出発地、利用可能な時間、移動手段、予算、興味を選択するだけで、所要時間、おおよその費用、季節の適性を比較しながら、さまざまな選択肢を確認できます。

## できること

- **実際に行ける場所を探す**：出発地を起点に、時間、交通手段、予算、季節、興味に合わせて絞り込めます。
- **比較する**：目的地を並べて比較できます。お気に入り、行きたい場所リスト、訪れた場所の地図も保存できます。
- **1日の計画を立てる**：移動区間を含む旅程の提案と、前提条件つきの旅行費用の目安（範囲）を表示します。
- **共有する**：限定公開の旅行リンクや、グループで投票できる候補リストのアンケートを送れます。
- **英語・日本語に対応**：PWAとしてインストールして使うこともできます。

## 仕組みについて

- **カタログ：** 日本全国の1,200以上の目的地について、英語・日本語のコンテンツ、関連情報、および構築時にSEO対策が施されたページを掲載しています。
- **レコメンデーション：** まず実現可能性（出発地からの所要時間、滞在期間、交通手段の有無）で絞り込み、その後、予算の適合度、季節、興味・関心順にランク付けします。
- **交通機関と予算：** 厳選された路線情報、OpenRouteServiceの自動車ルート、および範囲を限定した見積もりを組み合わせています。費用は範囲で表示され、その出典も明記されています。運賃が不明な場合やデータが欠落している場合は、デフォルトでゼロとみなされるのではなく、「利用不可」と表示されたままとなります。
- **使用技術：** React、TypeScript、Vite、Tailwind CSS、i18next、Cloudflare Pages Functions（サーバー側の限定的な処理：車のルート、ODPT、フィードバック、エラー、共有、メール）に加え、認証および旅行データの同期にはオプションでSupabaseを利用しています。アカウントがなくてもゲストとして閲覧可能です。

## ローカルで動かす

Node 22.14.0 が必要です（`.nvmrc` を参照してください）。

```sh
npm ci
npm run dev        # http://localhost:5173
```

このアプリは、キーを一切使用せずに動作します。サインインや旅行の同期を試すには、`.env.example`を`.env`にコピーし、ご自身のSupabaseのURLとanonキーを追加してください。サーバーサイドの機能（車のルート、ODPT、フィードバック、メール）は`functions/`にあり、`.dev.vars.example`内のシークレットが必要です。このファイルは`.dev.vars`にコピーされますが、どちらのファイルもコミットされることはありません。

プルリクエストを開く前に、`npm run verify`を実行し（作業中は`-- --quick`を追加してください）、その結果の表をプルリクエストに貼り付けてください。ユニットテスト：`npm run test:run`。エンドツーエンドテスト：`npm run test:e2e`。詳細は[テスト戦略](docs/testing-strategy.md)をご覧ください。

## ドキュメント

**ここから始めましょう**

- [アーキテクチャ](docs/architecture.md)：実行時、ビルド、およびデプロイ
- [レコメンデーションエンジン](docs/recommendation-engine.md)
- [移動手段の推定](docs/transport-estimation.md)
- [データの品質](docs/data-quality.md)：不完全なカタログデータがユーザーを誤解させないようにする方法
- [テスト戦略](docs/testing-strategy.md)
- [設計上の意思決定（ADR）](docs/decisions/)
- [カタログおよびデータ用スクリプト](scripts/README.md)
- [Meguruto APIドキュメント](https://meguruto.app/docs) (OpenAPI)

**特長**

- [旅行情報の共有](docs/trip-sharing.md) および [Xでの共有](docs/x-sharing.md)
- [不確実性の表示スタイル](docs/uncertainty-display-style.md)、[UIの基礎](docs/ui-foundations.md)、[Glass UI](docs/glass-ui.md)

**運用と分析**

- [PostHogの設定](docs/posthog-setup.md)、[GA4のサインアップアトリビューション](docs/ga4-signup-attribution.md)、[リピーターアカウント](docs/returning-accounts.md)
- [Search Consoleのワークフロー](docs/search-console-workflow.md)、[オーガニック成長カレンダー](docs/organic-growth-calendar.md)
- [E2E ダッシュボード (Allure)](docs/kai-126-allure-dashboard.md)

このリポジトリでAIエージェントを使って作業されますか？まずは [CLAUDE.md](CLAUDE.md) から始めてみてください。

## ライセンス

現時点ではライセンスファイルは含まれていないため、デフォルトではすべての権利が留保されています。

[Aneesh Patil](https://anee5h.com) によって作成されました。
