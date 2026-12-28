/** Reader-facing Vietnamese labels that more than one component uses. */

/** Whether a chapter's guide has been written. */
export const statusLabel = {
  done: "Đã có hướng dẫn",
  todo: "Chưa có hướng dẫn",
} as const;

/** A written chapter's status, from its file's frontmatter. */
export const chapterStatusLabel = {
  studied: "Đã học",
  "ai-draft": "Chưa kiểm duyệt",
} as const;

export const groupLabel = {
  foundation: "Nền tảng",
  peripherals: "Ngoại vi",
  "vehicle-bus": "Mạng xe LIN/CAN/FlexRay",
  capstone: "Đồ án",
} as const;

export const ui = {
  toDark: "Chuyển sang nền tối",
  toLight: "Chuyển sang nền sáng",
  motionOff: "Tắt hiệu ứng chuyển động",
  motionOn: "Bật hiệu ứng chuyển động",
  empty: "Chưa có hướng dẫn",
  copy: "Chép",
  copied: "Đã chép",
  sampleTitle: "Đây là dữ liệu mẫu",
  sampleBody:
    "Số chương và nội dung trên trang đang là bản mẫu để dựng giao diện. Khi hướng dẫn thật được đưa vào, dòng này sẽ biến mất.",
  sourcePrefix: "Nguồn giáo trình",
  chapterCount: "chương đã có hướng dẫn",
} as const;
