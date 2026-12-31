# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Viết test cho ba tiêu chí trong `docs/criteria.md` vào một tệp test mới, chưa sửa code ứng dụng. | Tạo `tests/cancel-started.test.js` với 4 test phủ đủ 3 tiêu chí (hủy tương lai, hủy hôm qua, hủy hôm nay đã bắt đầu, hủy các buổi còn lại của chuỗi lặp). | Chạy `git status` thấy tệp mới ở mục untracked; chạy `npm test` thấy 9 pass / 3 fail đúng lỗi kỳ vọng (`200 !== 409` và hủy thừa buổi đã qua). Chốt commit riêng tệp test (`510d020`). |
| 2 | Viết code để tất cả test đều xanh, không sửa tệp test. | Sửa `server/index.js` kiểm tra giờ bắt đầu theo giờ máy chủ trong route `PATCH /api/bookings/:id/cancel` cho cả `single` và `following`; cập nhật `src/MyBookingsView.jsx` đóng modal khi có lỗi. | Chạy `npm test` đạt 12/12 pass; chạy `git diff -- tests` xác nhận không sửa test; xem `git diff --stat` gọn (2 tệp, +25/-9). Chốt commit (`c963e34`). |
| 3 | Dọn phần code vừa thêm cho gọn, dễ đọc, không đổi hành vi, rồi chạy lại test. | Tách hằng `STARTED_CANCEL_ERROR`, hàm `hasBookingStarted`, và hàm `cancelBookingIds` (có transaction) trong `server/index.js`. | Chạy lại `npm test` vẫn đạt 12/12 pass. Chốt commit (`8ad93bc`). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có | `add861b` |
| Đỏ | `npm test` | `tests 12, pass 9, fail 3` | `Expected values to be strictly equal: 200 !== 409` (2 test); `actual [7, 8, 9, 10] !== expected [9, 10]` (1 test) | `510d020` |
| Xanh | `npm test` | `tests 12, pass 12, fail 0` | Không có | `c963e34` |
| Dọn (Refactor) | `npm test` | `tests 12, pass 12, fail 0` | Không có | `8ad93bc` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Trong `server/index.js`, sửa `hasBookingStarted` luôn trả `false` (vô hiệu hóa kiểm tra lịch đã bắt đầu). | Đỏ (`tests 12, pass 9, fail 3` — đúng 3 test tiêu chí 2a, 2b, 3 báo lỗi). | Hoàn tác bằng `git checkout -- server/index.js` và chạy lại `npm test` xác nhận xanh lại (`12/12 pass`). |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- **Lệch gì:** Khi thêm dòng `setConfirmTarget(null)` vào khối `catch` của `src/MyBookingsView.jsx`, thao tác thay thế chuỗi khớp nhầm thêm cả khối `catch` của `loadBookings` (vì hai khối `catch` giống nhau).
- **Phát hiện bằng cách nào:** Đọc kết quả phản hồi của công cụ sửa tệp (`Made 2 replacements`) thay vì 1.
- **Đã xử lý và kiểm lại ra sao:** Sửa lại ngay để xóa dòng thừa trong `loadBookings`, chỉ giữ `setConfirmTarget(null)` ở `handleConfirmCancel`, sau đó kiểm tra lại `git diff --stat` (`src/MyBookingsView.jsx | 1 +`) và chạy `npm test` (12/12 pass).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `tests/cancel-started.test.js` canh quy tắc mới:
    - Tiêu chí 1: đặt lịch ngày mai rồi gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `200` và trạng thái lịch đổi thành `cancelled`.
    - Tiêu chí 2a & 2b: đặt lịch ngày hôm qua và lịch hôm nay có giờ bắt đầu `00:00` rồi gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'single'}`, mong nhận `409` và trạng thái trong CSDL vẫn là `booked`.
    - Tiêu chí 3: đặt chuỗi lặp 4 tuần bắt đầu từ 8 ngày trước (2 buổi đã qua, 2 buổi chưa bắt đầu), gọi `PATCH /api/bookings/:id/cancel` với `{scope: 'following'}` từ buổi đầu tiên, mong nhận `200`, `cancelledIds` chỉ gồm 2 buổi tương lai, 2 buổi đã qua vẫn là `booked` và 2 buổi tương lai chuyển `cancelled`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test trường hợp gọi `{scope: 'following'}` trên một chuỗi mà **tất cả** các buổi còn lại đều đã bắt đầu (kỳ vọng trả `409`).
  - Chưa test mốc biên chính xác đến từng giây/phút (ví dụ cuộc họp bắt đầu đúng phút hiện tại so với 1 phút sau) vì test dùng giờ hệ thống thật thay vì giả lập đồng hồ (fake clock).
  - Chưa có test tự động cho giao diện web (kiểm tra nút `Hủy lịch` và hiển thị thông báo lỗi trên trình duyệt).
