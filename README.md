# h68air

App tự làm để chỉnh bàn phím AULA HERO 68 HE Air trên Windows (hỗ trợ USB-C và 2.4G / 8K).

Viết bằng Rust + Tauri v2, giao diện React/TypeScript.

## Tải về

- [Tải h68air.exe (v2.0.0)](https://github.com/phanloc2006/h68air/releases/latest/download/h68air.exe) (bản Windows chạy trực tiếp, không cần cài đặt)

## Chạy và build

Cần cài sẵn Node.js và Rust.

```bash
npm install
npm run tauri:dev
```

Build bản release:

```bash
npm run tauri:build
```

## Ghi chú

- Chỉ test trên Windows với bàn phím AULA HERO 68 HE Air (VID `372E`).
- Gồm các phần chính: chỉnh đèn (tĩnh & động), hành trình phím từ/RT, remap, key nâng cao và HID debug.
