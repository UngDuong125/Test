# Database — Schema đích

Schema mô tả **mô hình đích** sau migrate. Schema legacy (`quizzes`, …) xem [database.md](./database.md).

Types TypeScript: `backend/src/types/domain.ts`. Migration: [`supabase/migrations/`](../supabase/migrations/). Snapshot: [`supabase/schema.sql`](../supabase/schema.sql). Seed: [`supabase/seed.sql`](../supabase/seed.sql).

## Identity

### `users`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `email` | citext unique, **nullable** | Định danh đăng nhập (khi identifier chứa `@`); NULL với học sinh tạo không cần email |
| `username` | citext unique | Tên đăng nhập (3–32 ký tự `[A-Za-z0-9._-]`); đăng nhập song song với email |
| `display_name` | text nullable | Tên hiển thị (leaderboard, UI); fallback UI → `username` rồi local-part của email |
| `password_hash` | text | |
| `role` | text | `admin` \| `teacher` \| `student` |
| `status` | text | `invited` \| `active` \| `locked` \| `disabled` |
| `must_change_password` | boolean | |
| `temporary_password_expires_at` | timestamptz | |
| `failed_login_attempts` | int | |
| `locked_until` | timestamptz | |
| `email_verified_at` | timestamptz | |
| `last_login_at` | timestamptz | |
| `math_exp` | int | **Projection** từ `exp_ledger`; default 0 |
| `lang_exp` | int | Projection |
| `flang_exp` | int | Projection |
| `sci_exp` | int | Projection |
| `hist_geo_exp` | int | Projection |
| `civic_exp` | int | Projection |
| `tech_exp` | int | Projection |
| `info_exp` | int | Projection |
| `leaderboard_hidden` | boolean | Học sinh tự ẩn khỏi bảng xếp hạng công khai; default false |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

### `sessions`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `user_id` | uuid FK → users | |
| `token_hash` | text unique | Hash session token (cookie) |
| `expires_at` | timestamptz | |
| `revoked_at` | timestamptz nullable | |
| `created_at` | timestamptz | |

### `auth_tokens`

Invite / reset password — giống [database.md](./database.md#bảng-auth_tokens).

## Taxonomy

### `subjects`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | text PK | `TagKey`: `math`, `lang`, … |
| `label` | text | Nhãn UI |

### `topics`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `subject_id` | text FK → subjects | |
| `name` | text | |
| `grade` | int nullable | Lớp áp dụng; `null` = mọi lớp của môn |
| `created_at` | timestamptz | |

Constraint `UNIQUE (subject_id, name, grade)` không chặn trùng khi `grade` là `null` và phân biệt hoa thường — backend kiểm tra trùng tên (không phân biệt hoa thường) trước khi tạo/đổi tên. Quy tắc gắn topic vào câu hỏi: [\_cross-cutting.md](./features/_cross-cutting.md#chủ-đề-topic).

## Questions

### `questions`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `type` | text | Loại câu MVP/mở rộng |
| `subject_id` | text FK → subjects | |
| `grade` | int | |
| `difficulty` | text | `easy` \| `medium` \| `hard` |
| `content` | jsonb | Rich content blocks |
| `answer` | jsonb | |
| `explanation` | jsonb | |
| `points` | numeric | Điểm mặc định |
| `tags` | text[] | Nhãn tự do |
| `status` | text | `draft` \| `review` \| `published` \| `archived` |
| `version` | int | Tăng khi publish |
| `created_by` | uuid FK → users | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

### `question_options`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | text | Option id trong câu (A, B, …) |
| `question_id` | uuid FK | |
| `content` | jsonb | |
| `order` | int | |

### `question_topic_links`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `question_id` | uuid FK | |
| `topic_id` | uuid FK → topics | PK composite |

## Exams

### `exams`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `title` | text | |
| `description` | text | |
| `subject_id` | text FK | |
| `grade` | int | |
| `type` | text | `practice`, `quiz`, `homework`, `worksheet`, `midterm`, `final`, `lesson` |
| `difficulty` | text | |
| `duration` | int | Phút; `0` = không giới hạn thời lượng đề; timer attempt khi `> 0` |
| `total_points` | numeric | |
| `instructions` | text | |
| `settings` | jsonb | Default shuffle/showResult/… |
| `status` | text | `draft` \| `published` \| `archived` |
| `version` | int | Tăng khi publish |
| `created_by` | uuid FK | |
| `owner_id` | uuid FK | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

### `exam_sections`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `exam_id` | uuid FK | |
| `title` | text | |
| `description` | text | |
| `content` | jsonb | Block lý thuyết (text / LaTeX / ảnh). `[]` nếu phần không có lý thuyết |
| `order` | int | |

### `exam_questions`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `exam_id` | uuid FK | |
| `section_id` | uuid FK nullable | |
| `question_id` | uuid FK | Liên kết tới `questions` — **không** nhúng nội dung câu vào đề (Exam Composer tạo Question rồi gắn qua bảng này) |
| `order` | int | |
| `points` | numeric | Override điểm trên đề |

## Distribution

### `classes`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `name` | text | Ví dụ "8A1" |
| `grade` | int | |
| `owner_id` | uuid FK → users | Teacher quản lý |
| `created_at` | timestamptz | |

### `class_members`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `class_id` | uuid FK | |
| `user_id` | uuid FK → users (student) | PK composite |
| `joined_at` | timestamptz | |

### `exam_assignments`

Mỗi bản ghi **luôn** `target_type = 'user'` sau khi giao (kể cả giao theo lớp — expand Strategy B).

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `exam_id` | uuid FK | |
| `target_type` | text | MVP: `'user'` |
| `target_id` | uuid FK → users | Student nhận đề |
| `source_class_id` | uuid FK nullable | Lớp gốc nếu tạo từ bulk assign class |
| `assigned_by` | uuid FK → users | |
| `assigned_at` | timestamptz | |
| `available_from` | timestamptz | |
| `deadline` | timestamptz | |
| `attempt_limit` | int | ≥ 1 |
| `status` | text | Assignment status |
| `settings` | jsonb | Override exam settings |
| `created_at` | timestamptz | |

## Attempts & Results

### `attempts`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `assignment_id` | uuid FK → exam_assignments | |
| `user_id` | uuid FK | |
| `exam_id` | uuid FK | Denormalized |
| `exam_version` | int | Snapshot version |
| `status` | text | Attempt status |
| `started_at` | timestamptz | |
| `submitted_at` | timestamptz nullable | |
| `expires_at` | timestamptz nullable | `started_at + Exam.duration` |
| `score` | numeric nullable | |
| `max_score` | numeric | |
| `percentage` | numeric nullable | |

Một học sinh chỉ có một attempt `in_progress` trên một assignment. Index partial (migration mới, không sửa migration cũ):

```sql
CREATE UNIQUE INDEX attempts_one_in_progress_idx
  ON public.attempts (assignment_id, user_id)
  WHERE status = 'in_progress';
```

Index này chặn hai lần dựng snapshot khi bấm **Bắt đầu** đúp. Hành vi API: [features/student-response.md](./features/student-response.md).

### `attempt_snapshots`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `attempt_id` | uuid PK FK | |
| `payload` | jsonb | Exam structure + question content đã strip answer key |

### `attempt_answers`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `attempt_id` | uuid FK | |
| `question_id` | uuid FK | |
| `value` | jsonb | |
| `is_correct` | boolean nullable | |
| `points_earned` | numeric nullable | |
| `feedback` | text nullable | Teacher manual grade |
| `answered_at` | timestamptz | |

### `grading_records`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `attempt_id` | uuid FK | |
| `graded_by` | uuid FK → users | |
| `graded_at` | timestamptz | |
| `notes` | text nullable | |

## EXP

### `exp_ledger`

Nguồn truth cho EXP. Unique `(attempt_id)`.

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `attempt_id` | uuid FK unique | |
| `user_id` | uuid FK | |
| `subject_id` | text FK → subjects | |
| `exp_earned` | int | |
| `idempotency_key` | text unique nullable | |
| `created_at` | timestamptz | |

Projection `users.*_exp` cập nhật trong cùng transaction khi insert/adjust ledger.

Optional columns: `exam_type` (text), `updated_at` (timestamptz khi regrade).

### `leaderboard_periods`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | text PK | Ví dụ `term_2026_1` |
| `label` | text | |
| `starts_at` | timestamptz | |
| `ends_at` | timestamptz | |

### `media`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `url` | text | |
| `public_id` | text | Cloudinary |
| `mime_type` | text | |
| `byte_size` | int | |
| `uploaded_by` | uuid FK → users | |
| `created_at` | timestamptz | |

### `question_stats` (optional materialize)

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `question_id` | uuid PK FK | |
| `usage_count` | int | |
| `correct_rate` | numeric | |
| `average_points_earned` | numeric | |
| `updated_at` | timestamptz | |

Rebuild từ `attempt_answers` — xem [analytics.md](./features/analytics.md).

## Vocabulary SRS

Spec: [vocabulary-srs.md](./features/vocabulary-srs.md). Migration: `20260924120000_vocabulary_srs.sql`.

### `vocabulary_entries`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `subject_id` | text FK → subjects | |
| `grade` | int | 6–9 |
| `term` | text | Mặt trước flashcard |
| `reading` | text nullable | Phiên âm |
| `definition` | text | Mặt sau |
| `example` | text nullable | |
| `media_id` | uuid FK → media nullable | |
| `tags` | text[] | |
| `status` | text | `draft` \| `published` \| `archived` |
| `created_by` | uuid FK → users | |
| `created_at` / `updated_at` | timestamptz | |

### `vocabulary_banks` / `vocabulary_bank_items`

Nhóm từ vựng theo bộ, độc lập với câu hỏi. Unique `(owner_id, name)`.

### `vocabulary_assignments`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `bank_id` | uuid FK | |
| `target_type` | text | Luôn `user` (sau expand lớp) |
| `target_id` | uuid FK → users | |
| `source_class_id` | uuid FK nullable | |
| `assigned_by` | uuid FK | |
| `assigned_at` | timestamptz | |
| `available_from` | timestamptz | |
| `deadline` | timestamptz nullable | |
| `status` | text | `active` \| `completed` \| `cancelled` |
| `created_at` | timestamptz | |

Partial unique: một assignment `active` / `(bank_id, target_id)`.

### `student_vocabulary_cards`

| Cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `id` | uuid PK | |
| `assignment_id` | uuid FK | |
| `user_id` | uuid FK | |
| `entry_id` | uuid FK | |
| `interval_step` | int 0–4 | Mốc 1/3/7/14/30 ngày |
| `next_review_at` | timestamptz | |
| `last_reviewed_at` | timestamptz nullable | |
| `review_count` / `pass_count` / `fail_count` | int | |
| `status` | text | `learning` \| `mastered` \| `suspended` |
| `created_at` / `updated_at` | timestamptz | |

Unique `(user_id, entry_id, assignment_id)`.

### `vocabulary_review_events`

Audit: `card_id`, `result` (`pass`\|`fail`), `interval_step_before/after`, `reviewed_at`.

## Quan hệ tóm tắt

```text
subjects → topics
topics → question_topic_links → questions
media → questions.content (mediaId)
questions → exam_questions → exams
users → classes → class_members
exams → exam_assignments → attempts → attempt_answers
attempts → exp_ledger → (projection) users.*_exp
leaderboard_periods → (filter) exp_ledger for seasonal ranks

subjects → vocabulary_banks → vocabulary_bank_items → vocabulary_entries
vocabulary_banks → vocabulary_assignments → student_vocabulary_cards
student_vocabulary_cards → vocabulary_review_events
```

Chi tiết nghiệp vụ: [features/_cross-cutting.md](./features/_cross-cutting.md). Migrate: [migration-legacy.md](./migration-legacy.md).

## Bổ sung bởi `20261107000000_ux_improvements_schema.sql`

- `attempt_answers.manual_graded_at timestamptz` — giáo viên đã chấm tay câu này (lúc nộp, câu tự luận lưu `points_earned = 0` nên cần dấu riêng).
- `vocabulary_review_events.result` nhận thêm `hard` (giữ nguyên mốc).
- `student_review_days (user_id, day date, reviews int, PK (user_id, day))` — một dòng mỗi ngày có ôn, dùng cho streak và mục tiêu ngày.
- `feedback_templates (id, owner_id → users, text 1–300 ký tự, created_at, UNIQUE (owner_id, text))` — mẫu nhận xét riêng của từng giáo viên.
- `account_audit_events (id, actor_id, target_user_id, action ∈ {temporary_password_reset, account_imported}, created_at)` — không lưu mật khẩu.

