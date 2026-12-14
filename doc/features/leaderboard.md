# Bảng xếp hạng

## 1. Mục đích

Leaderboard hiển thị thứ hạng student dựa trên tổng EXP đã được ghi nhận từ các `Attempt` hoàn tất. Đây là thống kê tiến trình, không phải danh sách điểm của từng attempt và không dựa trên kỷ lục chung của `Exam`.

Trang: `/leaderboard`.

## 2. Luồng dữ liệu

1. Backend xác thực và chấm `Attempt`.
2. Backend tạo một bản ghi `exp_ledger` idempotent cho attempt đã hoàn tất; projection `users.*_exp` cập nhật từ ledger.
3. Hệ thống tổng hợp EXP theo user và subject (từ ledger hoặc projection).
4. `GET /api/leaderboard` trả về thứ hạng đã tính sẵn hoặc được aggregate từ các bản ghi EXP.

Leaderboard không đọc score từ frontend và không cộng EXP khi chỉ mở đề, lưu answer, hoặc bắt đầu attempt.

## 3. Công thức xếp hạng

```text
subject_exp = Σ expEarned của các attempt hợp lệ trong subject
total_exp   = Σ subject_exp của các subject
```

| Rule | Chi tiết |
| :--- | :--- |
| Đối tượng | Student/user hợp lệ; không hiển thị admin hoặc service account |
| Nguồn điểm | EXP đã ghi nhận từ attempt `graded`/hoàn tất |
| Sắp xếp | `total_exp` giảm dần |
| Tie-break | `total_exp` bằng nhau → `updatedAt` gần nhất, sau đó `userId` tăng dần |
| Giới hạn | Mặc định top 20; backend áp dụng giới hạn |
| Quyền xem | Bảng tổng hợp có thể công khai; chi tiết attempt chỉ user/teacher có quyền xem |

Nếu một attempt được chấm lại, aggregate phải phản ánh đúng policy điều chỉnh EXP và không tạo bản ghi cộng trùng.

## 4. Dữ liệu trả về

```json
{
	"rank": 1,
	"userId": "student_001",
	"displayName": "Nguyễn Văn A",
	"email": "student@example.com",
	"totalExp": 120,
	"subjectExp": {
		"math": 60,
		"lang": 20,
		"flang": 10,
		"sci": 15,
		"hist_geo": 10,
		"civic": 5,
		"tech": 0,
		"info": 0
	}
}
```

`displayName` map từ `users.display_name` (nullable); UI fallback → `username`; local-part của `email` chỉ dùng cho teacher/admin (xem [mục 11](#11-riêng-tư-và-công-bằng-cải-tiến)). Đăng nhập bằng `email` **hoặc** `username`. Schema: [database-target.md](../database-target.md).

Tên field API có thể dùng `camelCase`; frontend không nên tự cộng các cột để quyết định thứ hạng.

## 5. Cột môn và nhãn UI

Khớp `TAG_MAP` trong `frontend/constants/tags.ts`:

| Key | Nhãn |
| :--- | :--- |
| `math` | Toán |
| `lang` | Ngôn ngữ |
| `flang` | Ngoại ngữ |
| `sci` | Khoa học |
| `hist_geo` | Lịch sử - Địa lý |
| `civic` | Giáo dục công dân |
| `tech` | Công nghệ |
| `info` | Tin học |

## 6. Kỳ xếp hạng (seasonal) — P4

Ngoài all-time, leaderboard hỗ trợ cửa sổ thời gian:

| `period` | Ý nghĩa |
| :--- | :--- |
| `all` (mặc định) | Tổng từ mọi `exp_ledger` |
| `week` | ISO week hiện tại (UTC hoặc timezone trường học cấu hình) |
| `month` | Tháng hiện tại |
| `term` | Học kỳ — dùng bảng `leaderboard_periods` |
| `custom` | `from` + `to` query |

```text
GET /api/leaderboard?period=week&limit=20
GET /api/leaderboard?period=term&periodId=term_2026_1&subjectId=math
GET /api/leaderboard?period=custom&from=2026-09-01&to=2026-12-01
```

Công thức trong kỳ:

```text
subject_exp = Σ exp_ledger.exp_earned WHERE created_at ∈ [from, to) AND subject_id = …
total_exp   = Σ subject_exp
```

Regrade (MVP): filter theo `created_at` lần ghi nhận đầu; adjustment cùng `attempt_id` không đổi `created_at`.

UI: tab **Tất cả / Tuần / Tháng / Học kỳ** trên `/leaderboard`.

### Bảng `leaderboard_periods`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | text PK | Ví dụ `term_2026_1` |
| `label` | text | “HK1 2026–2027” |
| `starts_at` | timestamptz | |
| `ends_at` | timestamptz | |

## 7. API

| Method | Endpoint | Mục đích |
| :--- | :--- | :--- |
| `GET` | `/api/leaderboard?limit=20` | All-time tổng hợp |
| `GET` | `/api/leaderboard?subjectId=math&limit=20` | All-time theo môn |
| `GET` | `/api/leaderboard?period=week\|month\|term\|custom&…` | Theo kỳ |
| `GET` | `/api/leaderboard/periods` | Danh sách học kỳ |
| `GET` | `/api/students/:id/exp` | EXP một student (có quyền) |

API tính thứ hạng sau filter/limit/tie-break; không để frontend `.slice(0, 20)`.

```json
{
  "period": "week",
  "from": "2026-09-01T00:00:00Z",
  "to": "2026-09-08T00:00:00Z",
  "entries": []
}
```

## 8. UI

- Hiển thị hạng, tên hiển thị, tổng EXP và EXP theo môn. **Không hiển thị email** cho người xem là student (xem mục 11).
- Có empty state: *“Chưa có dữ liệu xếp hạng.”*
- Có loading và error state.
- Có thể lọc theo môn và theo kỳ (tuần/tháng/học kỳ).
- Không hiển thị điểm/answer key của người khác.
- Link tới dashboard chỉ dành cho thao tác làm bài; link tới result phải kiểm tra quyền truy cập.

## 9. File liên quan

| Layer | Path |
| :--- | :--- |
| UI | `frontend/app/leaderboard/page.tsx` |
| API | `backend/src/modules/leaderboard/` |
| EXP policy | [exp.md](./exp.md) |
| Migration | [migration-legacy.md](../migration-legacy.md) |
| Attempt/result | [attempt-and-result.md](./attempt-and-result.md) |
| Tags | `frontend/constants/tags.ts` |

## 10. Tương thích với implementation hiện tại

Implementation hiện tại dùng `GET /api/leaderboard` (+ `GET /api/leaderboard/periods`):

- `period=all` (mặc định): đọc projection `users.*_exp` (cache từ ledger).
- `period=week|month|term|custom`: aggregate `exp_ledger` trong cửa sổ thời gian.
- Limit / rank / tie-break do backend trả về.
- Nguồn ghi EXP: `exp_ledger` (xem [exp.md](./exp.md)). Lộ trình legacy chỉ còn tham chiếu: [migration-legacy.md](../migration-legacy.md).

## 11. Riêng tư và công bằng (cải tiến)

Người dùng là học sinh THCS (trẻ vị thành niên), nên bảng công khai phải tối thiểu hóa dữ liệu cá nhân.

- **Không trả `email`** trong response `GET /api/leaderboard` khi người gọi là `student`. Teacher/admin vẫn có thể nhận `email`/`username` để đối chiếu. Fallback tên hiển thị cho student: `displayName` → `username` (không dùng local-part của email, vì dễ lộ tên thật/ngày sinh).
- Cho phép học sinh đặt **biệt danh** hiển thị (`displayName`) và tùy chọn **ẩn khỏi bảng công khai** (vẫn thấy hạng của mình). Học sinh bị ẩn không tính vào top nhưng vẫn có EXP.
- **Xếp hạng theo lớp:** `GET /api/leaderboard?classId=` chỉ gồm thành viên lớp đó; quyền: thành viên lớp, owner lớp, admin. Mặc định học sinh thấy bảng lớp của mình trước bảng toàn trường để người yếu hơn không bị nản.
- **Hạng của tôi:** response luôn kèm `me: { rank, totalExp }` kể cả khi ngoài top 20, để học sinh biết mình đang ở đâu.
- Tùy chọn gamification (làm sau): streak ngày, huy hiệu mốc EXP; tính từ `exp_ledger`, không ghi trực tiếp.

Trạng thái code: đã có bỏ `email` cho student, `classId`, `me`, biệt danh (`display_name`, sửa qua `PATCH /api/auth/me`) và ẩn khỏi bảng (`users.leaderboard_hidden`). Học sinh ẩn bị bỏ khỏi `entries`, các hạng được đánh số lại; học sinh đó vẫn nhận `me.rank` = vị trí sau mọi học sinh hiển thị đứng trước. Thẻ cài đặt nằm trên `/leaderboard`. Chưa làm: huy hiệu.

Tiêu chí xong: payload cho student không có field `email`; học sinh ngoài top vẫn thấy `me`; bảng lớp chỉ chứa thành viên lớp.
