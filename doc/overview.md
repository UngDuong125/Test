# Tổng quan dự án

## TestArchive là gì?

**TestArchive** là hệ thống tạo, phân phối và làm bài học tập cho học sinh THCS. Hệ thống hỗ trợ nhiều loại câu hỏi tái sử dụng, bộ đề theo môn/lớp/chủ đề, giao đề có giới hạn và theo dõi kết quả từng lần làm bài.

Các feature chính:

- Quản lý câu hỏi có nội dung rich content (text, LaTeX, hình ảnh), đáp án, lời giải và vòng đời draft/review/published/archived.
- Phân loại câu hỏi theo **Chủ đề (Topic)**, tìm kiếm/lọc và chọn câu thủ công hoặc ngẫu nhiên để tạo đề.
- Quản lý **Exam** theo section, thứ tự câu, điểm số, thời lượng, loại đề và trạng thái xuất bản.
- Tạo **ExamAssignment** cho từng học sinh hoặc lớp (expand per student), kèm thời gian mở, deadline, số lần làm và quyền hiển thị kết quả.
- Cho phép học sinh tạo **Attempt**, lưu **Answer**, nộp bài và xem kết quả theo quyền của assignment.
- Tự động chấm các dạng câu hỏi phù hợp; chuyển câu tự luận hoặc câu cần đánh giá nội dung sang teacher chấm thủ công ([manual grading](features/manual-grading.md)).
- Ghi nhận EXP theo `Exam.type` sau khi attempt `graded` và tổng hợp bảng xếp hạng theo môn.
- Ôn từ vựng theo spaced repetition: teacher giao bộ từ, học sinh flashcard với mốc 1/3/7/14/30 ngày — xem [vocabulary-srs](features/vocabulary-srs.md).
- Bài học tương tác: chọn thẻ, nối cặp, sắp xếp, lý thuyết từng phần và kiểm tra ngay trên đề loại `lesson` — xem [interactive-lessons](features/interactive-lessons.md).

Luồng nghiệp vụ chính:

```text
Subject / Topic
	↓
Question (gắn Topic)
	↓
     Exam
	↓
Exam Assignment (student / class)
	↓
    Attempt → Answer → Result / EXP

Subject
	↓
Vocabulary Bank → Vocabulary Entry
	↓
Vocabulary Assignment (student / class)
	↓
StudentVocabularyCard (SRS review)
```

Tên workspace npm: `test-archive-workspace`.

## Tech stack

| Thành phần | Công nghệ | Ghi chú |
| :--- | :--- | :--- |
| Frontend | Next.js 14 (App Router), React 18, Tailwind CSS | `frontend/`, port **3000** |
| Backend | Express 4 + TypeScript (`tsx` khi dev) | `backend/src/server.ts`, port **4000** |
| Database | Supabase (PostgreSQL) | Schema: `supabase/schema.sql` |
| Auth | Email **hoặc** username + mật khẩu, session/token và RBAC | Cookie `HttpOnly`; tài khoản mới dùng mật khẩu tạm gửi qua email và bắt buộc đổi ở lần đầu |
| Ảnh câu hỏi | Cloudinary (upload ký từ backend) | `POST /api/upload` |
| ORM | Không dùng | Truy vấn qua `@supabase/supabase-js` (service role) |

## Vai trò người dùng

| Role | Quyền chính |
| :--- | :--- |
| `admin` | Quản trị người dùng, nội dung, đề và quyền hệ thống |
| `teacher` | Tạo/sửa/chấm câu hỏi, tạo/publish đề, giao đề (exam/lớp mình quản lý) và xem kết quả học sinh |
| `student` | Xem assignment của mình, làm bài, nộp attempt và xem kết quả được phép |
Chi tiết về đăng nhập, mật khẩu tạm, tạo tài khoản qua email và phân quyền nằm trong [Authentication & Authorization](features/authentication-and-authorization.md).

Người dùng không được truy cập assignment của người khác. Chỉ exam đã `published` mới được giao; việc kiểm tra quyền truy cập đi qua `ExamAssignment`, không gắn trực tiếp danh sách đề vào `User` hoặc exam.

## Mô hình nghiệp vụ

| Entity | Vai trò |
| :--- | :--- |
| `Question` | Câu hỏi tái sử dụng, có loại câu, nội dung, đáp án, điểm và lời giải |
| `Exam` | Bộ đề gồm các câu hỏi theo section, thứ tự và điểm số |
| `ExamAssignment` | Metadata giao đề: đối tượng nhận, deadline, attempt limit và setting hiển thị |
| `Attempt` | Một lần học sinh làm đề, giữ snapshot/version của nội dung |
| `Answer` | Câu trả lời và điểm đạt được cho từng câu trong attempt |

Các attempt đã bắt đầu phải giữ snapshot hoặc version của exam/question để việc sửa đề sau đó không làm thay đổi kết quả lịch sử.

## Chấm điểm và EXP

Backend là nơi duy nhất xác thực answer và tính điểm:

```text
score      = Σ pointsEarned
percentage = score / maxScore * 100
```

EXP chỉ được ghi nhận một lần sau khi attempt hợp lệ ở trạng thái hoàn tất/`graded`. EXP thuộc về kết quả của từng attempt, không dựa trên `Exam.highScore`, không lấy score do frontend gửi lên và không cộng khi chỉ mở đề hoặc lưu answer. Leaderboard sắp xếp theo tổng EXP, đồng thời hiển thị EXP theo từng môn.

## Trạng thái chính

- **Question:** `draft` → `review` → `published` → `archived`.
- **Exam:** `draft` → `published` → `archived`.
- **Assignment:** `assigned`, `available`, `in_progress`, `completed`, `expired`, `cancelled`.
- **Attempt:** `in_progress`, `submitted`, `needs_grading`, `graded`, `expired`, `cancelled`.

## Trạng thái implementation

Code hiện tại đã triển khai mô hình trong tài liệu feature, kể cả Vocabulary SRS. Mô hình legacy (`quizzes` nhúng câu hỏi JSONB, `target_user_ids` / `is_global`, `PATCH /api/quizzes` ghi `high_score` + EXP từ score frontend) đã bị loại khỏi code và migration; [migration-legacy.md](./migration-legacy.md) chỉ còn giá trị tham chiếu lịch sử.

- Chấm điểm, snapshot attempt và EXP đều nằm ở backend; EXP ghi vào `exp_ledger` có idempotency (unique `attempt_id`).
- Leaderboard: `period=all` đọc projection `users.*_exp`; các period khác aggregate từ `exp_ledger` (+ `leaderboard_periods`).
- Có unit test (`backend/test/`, `frontend/tests/`; `npm test`). Chưa có suite integration/e2e đầy đủ.
- Hợp đồng tốc độ cho dashboard, làm bài, nộp bài và ôn từ đã được đưa vào code: [features/student-response.md](./features/student-response.md).
- **Cải tiến trải nghiệm — đã có trong code:** skeleton "Hệ thống đang khởi động" (`AuthGate`, trang đăng nhập); trang làm bài có chỉ báo lưu + thử lại khi mất mạng, bảng câu, đánh dấu xem lại, cảnh báo 5/1 phút, hộp xác nhận nộp nêu câu bỏ trống ([student-response.md](./features/student-response.md#11-trải-nghiệm-làm-bài-ux)); dashboard có nhãn sắp hết hạn, sắp xếp ưu tiên, badge thẻ từ đến hạn, chấm "Có điểm mới"; leaderboard không trả email cho học sinh, có lọc theo lớp và "hạng của tôi"; gia hạn/thêm lượt từng học sinh (`PATCH /api/exam-assignments/:id`) và gia hạn cả nhóm (`POST /api/exams/:id/extend`).
- **Cải tiến đợt 2 — đã có trong code:** trang `/history` (lịch sử, biểu đồ % theo môn, lọc bài có câu sai; `GET /api/students/me/history`); tỷ lệ chọn từng phương án trên trang câu hỏi (`optionStats`); xuất CSV kết quả đề (tạo ở trình duyệt); tiến độ ôn từ cho giáo viên (`GET /api/vocabulary-banks/:id/progress`); ôn bằng trắc nghiệm và gõ từ; chấm theo câu `/grading/by-question` kèm mẫu nhận xét; giao bài đang mở cho học sinh mới vào lớp (`syncAssignments`).
- **Cải tiến đợt 3 — đã có trong code (migration `20261107000000_ux_improvements_schema.sql`):** tài khoản không email, import CSV và in phiếu mật khẩu, cấp lại mật khẩu tạm (admin/giáo viên), học sinh `invited` được vào lớp; biệt danh và ẩn khỏi bảng xếp hạng; mức "Khó nhớ", streak và mục tiêu ngày khi ôn từ; chấm tay theo câu lưu được từng phần (`manual_graded_at`); mẫu nhận xét trên server.
- **Cải tiến đợt 4 — đã có trong code:** giao bộ từ đang mở cho học sinh vào lớp sau; badge thẻ đến hạn trên thanh nav; thời gian làm từng câu (ước lượng); chuyển nhóm học sinh sang lớp khác; huy hiệu trên dashboard; ESLint (`next/core-web-vitals`); log JSON mỗi request.
- **Cải tiến phía học sinh (2026-11-07):** chữ tiếng Việt thống nhất; ẩn bài đã hủy, gom bài đã kết thúc; nút Làm lại trên trang kết quả; phát âm từ vựng; luyện lại câu sai `/practice` và ôn thêm từ vựng (cả hai không điểm, không EXP); đăng nhập lại ngay trong trang làm bài khi phiên hết hạn.
- **Không làm (theo quyết định 2026-11-07):** nhắc ôn qua email; đổi mật khẩu tạm cố định `123456` của luồng mời một người. **Chưa làm:** Sentry, e2e, test tích hợp với Postgres thật, sao lưu/lưu trữ năm học, dọn media mồ côi ([_cross-cutting.md](./features/_cross-cutting.md#yêu-cầu-phi-chức-năng)).

Kiến trúc và cấu trúc thư mục chi tiết: [structure.md](./structure.md).

## Môn học (tag)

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

Định nghĩa tại `frontend/constants/tags.ts` và type `TagKey` trong `backend/src/types/domain.ts`.
