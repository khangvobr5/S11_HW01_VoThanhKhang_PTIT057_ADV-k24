# Trả lời yêu cầu Bài tập Ex06 — Red, Green, Refactor

## 1. Bước Đỏ (Red) — Phân tích kết quả từng test

Tệp test mới: `tests/cancel-started.test.js` (commit `510d020`).

Trước khi commit, `git status` hiển thị tệp `tests/cancel-started.test.js` ở mục `Untracked files` (chưa theo dõi). Kết quả chạy `npm test`: **12 tests, 9 pass, 3 fail** (8 test cũ qua + 1 test mới qua + 3 test mới đỏ).

| Test mới | Tiêu chí tương ứng | Kết quả ở bước Đỏ | Dòng lỗi chính / Giải thích |
|---|---|---|---|
| `tiêu chí 1: hủy lịch trong tương lai thì được` | Tiêu chí 1 | **PASS ngay** | **Giải thích:** Hiện tại `PATCH /api/bookings/:id/cancel` cho phép hủy mọi lịch đang ở trạng thái `booked` mà không kiểm tra thời gian, nên lịch trong tương lai cũng được hủy bình thường (trả `200`, chuyển `cancelled`). |
| `tiêu chí 2a: hủy lịch đã qua (ngày hôm qua) bị từ chối 409 và giữ nguyên Đã đặt` | Tiêu chí 2 | **FAIL** | `AssertionError: Expected values to be strictly equal: 200 !== 409` — server vẫn trả `200` và cho hủy lịch ngày hôm qua. |
| `tiêu chí 2b: hủy lịch hôm nay đã bắt đầu bị từ chối 409 và giữ nguyên Đã đặt` | Tiêu chí 2 | **FAIL** | `AssertionError: Expected values to be strictly equal: 200 !== 409` — server vẫn trả `200` và cho hủy lịch hôm nay đã bắt đầu (`00:00`–`23:59`). |
| `tiêu chí 3: hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu` | Tiêu chí 3 | **FAIL** | `AssertionError: Expected values to be strictly deep-equal: actual [7, 8, 9, 10] !== expected [9, 10]` — chế độ `scope: 'following'` hủy luôn cả 2 buổi đã qua trong chuỗi lặp thay vì chỉ hủy 2 buổi chưa bắt đầu. |

## 2. Bước Xanh (Green)

Commit `c963e34`: cài đặt kiểm tra thời điểm bắt đầu của lịch so với giờ hiện tại trên máy chạy máy chủ (`new Date()`) trong `server/index.js`, và đóng hộp thoại xác nhận khi có lỗi ở `src/MyBookingsView.jsx` để thông báo lỗi hiển thị rõ trên trang.

- Không sửa tệp test (`git diff -- tests` trống).
- `git diff --stat`:
  ```text
   server/index.js        | 33 ++++++++++++++++++++++++---------
   src/MyBookingsView.jsx |  1 +
   2 files changed, 25 insertions(+), 9 deletions(-)
  ```
- Kết quả `npm test`: **12 tests, 12 pass, 0 fail**.

## 3. Bước Dọn (Refactor)

Commit `8ad93bc`: tách phần vừa thêm thành hai hàm trợ giúp rõ ràng và một hằng thông báo lỗi dùng chung trong `server/index.js`, không đổi hành vi:
- `STARTED_CANCEL_ERROR`: thông báo lỗi `409` dùng chung.
- `hasBookingStarted({date, startTime}, now = new Date())`: hàm thuần kiểm tra lịch đã bắt đầu hoặc đã qua theo giờ máy chủ.
- `cancelBookingIds(ids)`: cập nhật trạng thái `cancelled` cho danh sách ID trong một transaction SQLite (`BEGIN`/`COMMIT`/`ROLLBACK`).
- Kết quả `npm test` sau khi dọn: **12 tests, 12 pass, 0 fail**.

## 4. Kiểm tra trên giao diện Web

- Đã đặt lịch ngày hôm qua (`29/12/2026`, `09:00–10:00`, `Họp hôm qua`) và lịch ngày mai (`31/12/2026`, `09:00–10:00`, `Họp ngày mai`).
- Khi bấm hủy lịch ngày hôm qua: API trả `409` với thông báo `"Không thể hủy lịch đã bắt đầu hoặc đã qua"`, lịch giữ nguyên trạng thái `Đã đặt`.
- Khi bấm hủy lịch ngày mai: API trả `200`, lịch chuyển sang trạng thái `Đã hủy`.
- Ảnh chụp màn hình đã lưu trong thư mục `evidence/`:
  - `evidence/05-web-cancel-yesterday-rejected.png`: bấm hủy lịch ngày hôm qua (`29/12/2026`) bị từ chối với thông báo lỗi và giữ nguyên `Đã đặt`.
  - `evidence/06-web-cancel-tomorrow-success.png`: bấm hủy lịch ngày mai (`31/12/2026`) thành công, chuyển trạng thái thành `Đã hủy` trong khi lịch hôm qua vẫn `Đã đặt`.
