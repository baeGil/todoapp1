#  Todo App

Xây dựng với Next.js 14, cung cấp trải nghiệm người dùng mượt mà và giao diện hiện đại.

## Components

- **Framework**: Next.js 14 với App Router
- **Ngôn ngữ**: TypeScript
- **Styling**: Tailwind CSS 4 + Tailwind Animate
- **UI Components**: Radix UI Primitives
- **Form Handling**: React Hook Form + Zod validation
- **Icons**: Lucide React
- **Charts**: Recharts
- **Date Handling**: Date-fns + React Day Picker
- **State Management**: React Context + Custom Hooks
- **Notifications**: Sonner toasts

## 📦 Cài đặt

1. **Clone repository**:
   ```bash
   git clone https://github.com/baeGil/todoapp1.git
   ```

2. **Cài đặt dependencies**:
   ```bash
   npm install
   # hoặc
   yarn install
   # hoặc
   pnpm install
   ```

3. **Chạy development server**:
   ```bash
   npm run dev
   # hoặc
   yarn dev
   # hoặc
   pnpm dev
   ```

4. **Mở trình duyệt**: Truy cập [http://localhost:3000](http://localhost:3000)

## 🏗️ Cấu trúc Dự án

```
todoapp3/
├── app/                 # Next.js App Router pages
├── components/         # React components
│   ├── ui/            # UI components (Radix-based)
│   └── *.tsx          # Feature components
├── contexts/          # React Context providers
├── hooks/            # Custom React hooks
├── lib/              # Utility functions và configs
├── public/           # Static assets
├── styles/           # Global styles
└── docs/             # Documentation
```

## ✨ Tính năng Chính

### 📋 Quản lý Công việc
- Tạo, chỉnh sửa, xóa và đánh dấu hoàn thành task
- Phân loại công việc theo danh mục
- Ưu tiên và deadline tracking
- Tìm kiếm và lọc công việc

### ⏰ Pomodoro Timer
- Bộ đếm thời gian Pomodoro tích hợp
- Theo dõi session history
- Thống kê năng suất làm việc

### 📊 Time Tracking
- Theo dõi thời gian làm việc trên từng task
- Phân tích thời gian sử dụng
- Báo cáo hiệu suất hàng ngày/tuần

### 🎯 Deadline Management
- Quản lý deadline công việc
- Timeline view cho deadlines sắp tới
- Nhắc nhở tự động

### 🎨 Giao diện Người dùng
- **Dark/Light Mode** hỗ trợ theme
- **Responsive Design** cho desktop và mobile
- **Smooth Animations** với Tailwind Animate
- **Custom Scrollbars** với styling nhất quán

## 🆘 Hỗ trợ

Nếu bạn gặp vấn đề hoặc có câu hỏi:

1. Kiểm tra `Issues` để xem nếu vấn đề đã được báo cáo
2. Tạo một issue mới với mô tả chi tiết
3. Bao gồm screenshots nếu có thể

---

**Gilgamesh ❤️**