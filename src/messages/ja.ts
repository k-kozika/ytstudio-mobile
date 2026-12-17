import type { en } from "./en";

export const ja = {
  moreActions: "その他の操作",
  closeSearch: "検索を閉じる",
  close: "閉じる",
  detailsAndActions: "詳細・操作",
  previewAndVisibility: "プレビューと公開設定",
  editSubtitles: "字幕の編集",
  toolsAndSettings: "編集ツールと設定",
  stepBack: "少し戻す",
  stepForward: "少し進める",

  reports: "レポート",
  reportSource: "分析対象",
  reportControls: "分析条件",
  closeReportControls: "条件を閉じる",
  period: (range?: string) => (range ? `期間 ${range}` : "期間"),
  metrics: "指標",
  filters: (count?: number) => (count ? `フィルタ ${count}` : "フィルタ"),
  compare: "比較",
  comparing: "比較中",
} satisfies typeof en;
