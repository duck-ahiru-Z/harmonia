# Harmonia

画像や図形をキャンバスに配置し、質感や動き、素材の重なりを調整して作品を作るブラウザ用アートツールです。

公開先: https://harmonia-art.vercel.app/

## 使い方

1. 画像を読み込むか、素材棚からピースを追加します。
2. 素材を選択して、大きさ・回転・透明度を調整します。
3. 線画・紙化・網点・色面・鉛筆・木版のスタイルや、質感を選びます。対象は「選択だけ」「すべて」で切り替えられます。
4. 「漂流」「引力」「浸食」の環境や再生状態を切り替え、素材の動きを確認します。
5. 融合モード・強さを調整し、作品をPNGに書き出します。

## ローカル開発

Node.jsとnpmを用意し、リポジトリのルートで実行します。Next.js 14.2.35、React 18、TypeScript、Fabric.js、Zustand、Tailwind CSSを利用します。

```sh
npm ci
npm run dev
```

http://localhost:3000/ を開きます。終了は Ctrl+C です。

```sh
npm run lint
npm run build
npm start
```

`npm start` はビルド済みのアプリを起動します。専用の自動テストスクリプトはpackage.jsonにありません。

## 主な構成

- `src/app/page.tsx`: 画面の組み立て
- `src/components/CanvasArea.tsx`: Fabric.jsのキャンバス、画像読み込み、加工、PNG出力
- `src/components/SidebarLeft.tsx`: 動きの環境設定
- `src/components/BottomPanel.tsx`: 素材、質感、選択対象、融合の操作
- `src/store/useHarmoniaStore.ts`: Zustandの共有状態
- `src/app/AhiruAnalytics.tsx`: アクセス計測

## データについて

画像の読み込みと加工はブラウザのキャンバスで行います。作品をサーバーへ保存する機能はありません。ページを閉じる前に、必要な作品をPNGとして書き出してください。
