/** Reader-facing Vietnamese labels that more than one component uses. */

export const statusLabel = {
  done: "Đã học",
  learning: "Đang học",
  todo: "Chưa học",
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
  empty: "Chưa học",
  realOutput: "Output thật",
  copy: "Chép",
  copied: "Đã chép",
} as const;
