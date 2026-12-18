# Web đặt vé xem phim (Cinema Booking)

Bài tập lớn cuối kỳ môn Lập trình Web (LTW) – Nhóm `<MãNhóm>`.

Ứng dụng cho phép xem phim, chọn ghế, đặt vé, hủy vé; quản trị viên quản lý phim, phòng chiếu, suất chiếu và xem thống kê doanh thu.

## Công nghệ

- **Client:** React 18, TypeScript, Vite, React Router, Redux Toolkit, Context API, axios.
- **Server:** Node.js, Express 5 (ES modules), Mongoose, JWT, bcryptjs.
- **Cơ sở dữ liệu:** MongoDB (5 collection: `users`, `movies`, `rooms`, `showtimes`, `bookings`).

## Cấu trúc thư mục

```
├── client/   # Giao diện React
└── server/
    └── src/
        ├── models/       # Mongoose schema
        ├── routes/       # auth, movies, bookings, tickets, admin
        ├── middleware/   # verifyToken, isAdmin
        ├── app.js        # cấu hình Express + middleware lỗi tập trung
        ├── server.js     # kết nối MongoDB và khởi động server
        └── seed.js       # script tạo dữ liệu mẫu
```

## Yêu cầu cài đặt trước

- Node.js
- MongoDB

## Cài đặt và chạy

### 1. Tải mã nguồn

```bash
git clone https://github.com/thaongan2k7abc-bit/cinema-booking.git
cd <tên-thư-mục-repo>
```

### 2. Cấu hình server

```bash
cd server
npm install
```

Tạo file `server/.env` với nội dung:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/cinema-booking
JWT_SECRET=doi_thanh_chuoi_bi_mat_cua_ban
CLIENT_URL=http://localhost:5173
```

> File `.env` chứa khóa bí mật nên **không** được đưa lên Git (đã nằm trong `.gitignore`).

### 3. Tạo dữ liệu mẫu (seed)

```bash
npm run seed
```

Lưu ý: lệnh này **xóa toàn bộ dữ liệu cũ** rồi tạo lại tài khoản, phim, phòng chiếu và suất chiếu mẫu. Chạy lại bất cứ lúc nào để đưa dữ liệu về trạng thái ban đầu (nên chạy lại nếu các suất chiếu mẫu đã quá hạn).

### 4. Chạy server

```bash
npm run dev
```

Server chạy tại `http://localhost:5000` (thông báo "Đã kết nối MongoDB" nghĩa là thành công).

### 5. Chạy client

Mở terminal mới:

```bash
cd client
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

Chạy kiểm tra build: `cd client && npm run build`.

## Tài khoản demo

Mật khẩu của tất cả tài khoản: `123456`

| Vai trò             | Email              | Quyền                                                                     |
| ------------------- | ------------------ | ------------------------------------------------------------------------- |
| Quản trị (admin)    | `admin@cinema.com` | Toàn quyền, vào được `/admin` (quản lý phim, phòng, suất chiếu, thống kê) |
| Thành viên (member) | `a@cinema.com`     | Xem phim, đặt vé, hủy vé, xem vé của mình                                 |
| Thành viên (member) | `b@cinema.com`     | Như trên (dùng để thử đặt trùng ghế với tài khoản kia)                    |

Có thể tự đăng ký thêm tài khoản thành viên ở trang `/register`.

## Chức năng chính

- **Người dùng:** đăng ký, đăng nhập (JWT hết hạn sau 7 ngày, tự đăng xuất khi hết hạn), xem và đổi thông tin, đổi mật khẩu.
- **Phim:** danh sách, tìm kiếm theo tên, lọc theo thể loại / trạng thái / ngày chiếu, chi tiết phim và suất chiếu.
- **Đặt vé:** sơ đồ ghế dựng từ dữ liệu phòng chiếu, chọn tối đa 8 ghế, tính tổng tiền, đếm ngược giữ ghế 5 phút, báo lỗi 409 khi ghế đã có người đặt.
- **Vé của tôi:** lịch sử vé, hủy vé trước giờ chiếu ít nhất 2 tiếng.
- **Quản trị:** phim, phòng chiếu, suất chiếu (kiểm tra trùng giờ trong phòng, phân trang phía server), thống kê doanh thu theo phim và theo ngày.
- **Giao diện:** responsive cho điện thoại, chế độ sáng/tối.

## Phân công thành viên

| Thành viên                     | Chức năng phụ trách                                                             |
| ------------------------------ | ------------------------------------------------------------------------------- |
| Vũ Thị Thảo Ngân (trưởng nhóm) | Khung dự án, đăng ký / đăng nhập / tài khoản, Context API, quản trị và thống kê |
| Bùi Ánh Quyên                  | Danh sách phim, tìm kiếm, lọc, chi tiết phim; viết báo cáo                      |
| Nguyễn Thị Minh Anh            | Lịch sử vé và hủy vé; thiết kế lại giao diện                                    |
| Đào Ngọc Quỳnh Anh             | Chọn ghế và đặt vé; quay video demo                                             |
| Nguyễn Văn Thăng               | Quản trị và thống kê doanh thu (xem ghi chú ở dòng trưởng nhóm)                 |

Chi tiết đóng góp của từng người xem lịch sử commit và Pull Request trên GitHub.

## Quy trình làm việc nhóm

Mỗi thành viên làm trên nhánh riêng, tạo Pull Request vào `main`, trưởng nhóm review và merge. Không push trực tiếp lên `main`.
