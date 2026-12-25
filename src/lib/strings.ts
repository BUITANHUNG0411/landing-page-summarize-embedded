/** Reader-facing Vietnamese labels that more than one component uses. */

/** Whether a chapter's guide has been written. */
export const statusLabel = {
  done: "Đã có hướng dẫn",
  todo: "Chưa có hướng dẫn",
} as const;

export const groupLabel = {
  foundation: "Nền tảng",
  peripherals: "Ngoại vi",
  "vehicle-bus": "Mạng xe LIN/CAN/FlexRay",
  capstone: "Đồ án",
} as const;

/** The eight blocks of the guide template, in the order they are shown. */
export const chapterBlock = {
  why: "Vì sao cần bước này",
  concepts: "Khái niệm cần nắm",
  steps: "Thực hành từng bước",
  outputs: "Ví dụ output thật",
  commonMistakes: "Lỗi hiểu thường gặp",
  selfCheck: "Tự kiểm tra",
  summary: "Tóm tắt",
  readNext: "Đọc tiếp",
} as const;

export const ui = {
  toDark: "Chuyển sang nền tối",
  toLight: "Chuyển sang nền sáng",
  motionOff: "Tắt hiệu ứng chuyển động",
  motionOn: "Bật hiệu ứng chuyển động",
  empty: "Chưa có hướng dẫn",
  emptyBlock: "Phần này chưa được viết",
  realOutput: "Output thật",
  exampleOutput: "Ví dụ minh họa",
  copy: "Chép",
  copied: "Đã chép",
  sampleTitle: "Đây là dữ liệu mẫu",
  sampleBody:
    "Số chương và nội dung trên trang đang là bản mẫu để dựng giao diện. Khi hướng dẫn thật được đưa vào, dòng này sẽ biến mất.",
  sourcePrefix: "Nguồn giáo trình",
  chapterCount: "chương đã có hướng dẫn",
} as const;
