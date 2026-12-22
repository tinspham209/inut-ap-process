# Clarification: Theo dõi chi phí đã thanh toán trên Trello

**Giai đoạn SDD:** Specs → Clarify → Plan → Test-plan → Implement local; acceptance và rollout còn mở.
**Trạng thái (03/11/2026):** Lưu các quyết định đã chốt về **range / comment / card count / NO_INVOICE**, cùng quy tắc nền giữ nguyên. Đã implement, test local và thử có phép trên board test; [spec kỹ thuật](./specs.md) không phải bằng chứng production đã hỗ trợ. P01–P09 và các xác nhận production trước đây chỉ thuộc baseline cũ.

## Mục tiêu kinh doanh và user stories

Giám đốc/Kế toán cần xem số đã chi của **tháng hiện tại hoặc range tháng đã chọn**, số phiếu được cộng, số phiếu/tiền được đánh dấu không có hóa đơn và breakdown theo loại chi phí. Kết quả ghi vào description hoặc comment sẵn có trên **một card tổng được cấu hình**. Paid/Amazing Fields/native labels là dữ liệu nguồn, không phải text trên card tổng/comment. Phiếu sai thì dừng, không cộng thiếu hoặc báo thành công giả.

| Vai trò | Hành động cần làm |
| --- | --- |
| Người đề nghị | Tạo phiếu ở Draft, **gắn mình làm assignee**; điền tiêu đề, số tiền VND, loại chi phí, hình thức, diễn giải/chứng từ; **không nhập Ngày thanh toán**. Khi chuyển Requesting, **thêm Giám đốc làm assignee, comment @mention Giám đốc** để báo cần duyệt. |
| Giám đốc | Xem xét; khi duyệt và chuyển Approved, **thêm Kế toán làm assignee, comment @mention Kế toán** để bàn giao. |
| Kế toán | Kiểm tra phiếu và duyệt lần hai, chi tiền; **chỉ Kế toán nhập ngày/giờ thực chi trước Paid**. Khi chuyển Paid, **comment xác nhận thanh toán, ngày/giờ, hình thức**; có thể @mention người đề nghị. |
| Người chuyển cột/hủy phiếu | **Mọi lần chuyển cột đều comment** sự kiện và lý do/trạng thái, gắn/nhắc người xử lý tiếp. Phiếu chưa chi muốn archive phải **chuyển Discard, comment lý do hủy rồi mới archive**. Phiếu Paid **không chuyển Discard, không archive hoặc xóa**. |
| Người vận hành | Nhận Telegram có **link phiếu lỗi, field sai/thiếu và lý do**, mở phiếu để báo đúng người sửa; Ngày thanh toán do Kế toán sửa. |
| Hệ thống | Đọc/validate tất cả Paid, lọc range theo giờ VN, tính tiền/count/breakdown và subset `NO_INVOICE`; chỉ cập nhật description hoặc comment báo cáo đã chỉ định trên card tổng. Không tạo comment workflow, gán assignee, duyệt hoặc chuyển cột. |

Việc gắn người, @mention/comment, chỉ Kế toán điền ngày và chỉ người có trách nhiệm chuyển cột là **quy trình con người**, không phải quyền khóa được Trello/Amazing Fields Free cưỡng chế. Comment/assignee là audit/nhắc việc, **không** là nguồn số liệu để tính hoặc bằng chứng API tự kiểm tra người duyệt.

## Quyết định bản cập nhật 03/11/2026

| ID | Điểm mơ hồ/yêu cầu | Quyết định của chủ board |
| --- | --- | --- |
| CL-R1 | `start`/`end` ban đầu là `MM-YYYY`, sau đó mô tả ngày 00:00/23:59 | **Giữ input `MM-YYYY`**, không đổi sang `DD-MM-YYYY`. Start là ngày 1 tháng start; end là ngày cuối tháng end. |
| CL-R2 | `end > start` không cho lấy riêng tháng 10 | Chấp nhận **`end >= start`**; `10-2026` / `10-2026` tính trọn một tháng. So sánh năm/tháng, không lexicographic. Không có cả hai thì default tháng hiện tại; có thì bắt buộc đủ cặp. |
| CL-R3 | Mốc end 23:59 có thể bỏ giây cuối | Bao gồm tới **23:59:59.999**, giờ `Asia/Ho_Chi_Minh`; nội bộ dùng trước 00:00 ngày kế tiếp để không mất giao dịch. |
| CL-R4 | Range chứa tháng tương lai hoặc tháng hiện tại chưa xong | Reject tháng sau tháng hiện tại. Tháng hiện tại tính tới **`asOf` thực tế đầu lượt**, không tới thời điểm giả cuối tháng. |
| CL-R5 | Format một tháng/nhiều tháng | `Tháng báo cáo: MM-YYYY` hoặc `MM-YYYY đến MM-YYYY`; thêm **`Đợt tính: DD-MM-YYYY đến DD-MM-YYYY` ngay sau Tháng báo cáo**, rồi `Cập nhật: DD-MM-YYYY HH:mm`. |
| CL-R6 | “Tổng số card trong tháng” là số quét hay số được cộng? | Đổi tên thành **`Tổng số card trong đợt tính`**, đếm card Paid hợp lệ trong range được cộng tiền. Không thêm hậu tố `card`. Một ID chỉ một lần. |
| CL-R7 | Dùng `NO_INVOICE` như thế nào? | Match đúng tên native Trello, phân biệt hoa/thường, không trim; chỉ subset của Paid trong range. Không có label definition trên board **vẫn trả count/chi bằng 0**. |
| CL-R8 | Card không hóa đơn có cộng vào tổng không? | Có, vẫn góp vào tổng/phương thức/hạng mục bình thường; hai chỉ số no-invoice là subset, không trừ hoặc cộng lần hai. Kế toán chịu trách nhiệm gắn/bỏ label, không tự đọc attachments để phân loại. |
| CL-R9 | `cmt_id` chọn comment ở đâu, nội dung được thay đến đâu? | Chỉ comment sẵn có **trên card tổng**, tài khoản token có quyền sửa; giữ nội dung ngoài block báo cáo. Sai đích/quyền/ID thì lỗi, **không fallback description/tạo comment**. Không có param thì description. |
| CL-R10 | Range ghi description có bị cron đổi không? | Giữ hành vi yêu cầu: range không `cmt_id` ghi description; lượt mặc định sau thay lại bằng tháng hiện tại. Khuyến nghị comment cho lịch sử, không đổi cron/trigger để pin báo cáo. |
| CL-R11 | Có đổi JSON không, hay chỉ text báo cáo? | **Đồng bộ `month` theo format kỳ mới**, thêm `start`/`end` và count/no-invoice metrics. Chấp nhận thay đổi contract JSON; kiểm consumer trước rollout. |

CL-R8 là diễn giải trực tiếp của yêu cầu thống kê subset; CL-R10 giữ đúng chọn đích đã yêu cầu và cảnh báo vận hành đã nêu. Contract kỹ thuật ở [spec §4–5](./specs.md): query strict/rỗng/trùng/lạ trả 400 trước I/O, `cmt_id` dùng comment/action object ID 24 hex, response báo đúng `updatedTarget`/`updatedCommentId`, labels thiếu/hỏng là lỗi nguồn chứ không bằng chứng 0. Task/test ownership và evidence ở plan/test-plan.

**Điểm cần người vận hành/Kế toán lưu ý khi rollout:** không có dấu `NO_INVOICE` không chứng minh có hóa đơn; label phải được duy trì đúng khi bổ sung hóa đơn. Comment có thể do tài khoản MCP tạo nhưng token service là tài khoản khác; quyền sửa phải kiểm chứng trên board test, không tự suy đoán. Báo cáo lịch sử tính lại theo field/label hiện tại, không phải khóa sổ; comment không auto-refresh cùng cron description. Các tài liệu nguồn có khác biệt cũ về Thủ quỹ/Kế toán; amendment này không sửa workflow hoặc giả vờ cưỡng chế vai trò.

## Phạm vi và ràng buộc đã chốt

- **Draft → Requesting → Approved → Paid**; Discard cho phiếu chưa chi. Chỉ Paid **đang hoạt động** được cộng. Card archived **còn thuộc Paid là vi phạm quy trình**: phát hiện, dừng tính và báo để khôi phục, không bỏ qua âm thầm hay cộng như hợp lệ. Không xóa vĩnh viễn Paid vì lịch sử và phép tính lại phụ thuộc card gốc.
- Nguồn tiền/ngày/phương thức/hạng mục là bốn field Amazing Fields; `NO_INVOICE` native chỉ xác định subset hóa đơn. Option hạng mục 0 không hiển thị, thứ tự CFG. Nhiều đợt dùng nhiều card, mỗi ID chỉ một lần. Không dùng label/text/comment/attachment/avatar thay field bắt buộc.
- Đọc lại **mọi Paid mỗi lượt**, kể cả ngoài range; field sai/archived/ngày tương lai ở ngoài range cũng chặn toàn lượt. Range dựa ngày thực chi theo giờ VN và `asOf` thực tế cố định, không phải ngày tạo/move hoặc mốc giả cuối kỳ.
- Một card tổng theo env nhận description/comment, không tạo card/bản chốt mới. `bbElWm0C` là card test. Tổng hạng mục bằng tổng chi; subset không hóa đơn không vượt tổng. Sửa phiếu/label cũ làm lịch sử tính lại thay đổi. Ba trigger HTTPS/secret giữ nguyên, cron **19:00 giờ VN**. Không dashboard biểu đồ, phân quyền vai trò hoặc số dư.
- Nếu thiếu/sai field Paid, API trả **422** với chi tiết card/field/lý do, **không** ghi số mới. **Một Telegram tổng hợp/lượt lỗi** tới chat vận hành có link đến phiếu, tên field sai/thiếu và lý do; không gửi số tiền, giá trị field, chứng từ, mô tả hoặc credentials. Chat chỉ gồm người có quyền xem phiếu; khi tin quá dài, nêu số phiếu chưa liệt kê và giữ chi tiết đầy đủ trong response. Không có lưu bền vững để chống trùng giữa các lượt lỗi độc lập.
- Telegram dùng `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` từ **env** do chủ board điền, không lưu vào specs/code/Trello. Không gửi Telegram được vẫn trả lỗi gốc 422 với `notification.status: "failed"` và để cron-job.org cảnh báo HTTP lỗi. Các lỗi hạ tầng giữ mã lỗi tương ứng; Telegram bắt buộc cho lỗi field Paid, không mặc định cho mọi lỗi.
- **Rate-limit/auth caller (bổ sung 03/10/2026):** dùng ba secret env riêng `RECONCILE_BUTTON_SECRET`, `RECONCILE_CRON_SECRET` và `RECONCILE_PAID_TRIGGER_SECRET`; chỉ phân biệt caller theo secret header, không theo query/body. `paid_trigger` dùng riêng secret, bypass cooldown nút 60 giây nhưng vẫn chịu in-flight lock chung; nếu một lượt đang chạy thì trả `409`, không queue. Nút thủ công vẫn có cooldown 60 giây và `429` + `Retry-After`; cron bypass cooldown nhưng cũng không chạy chồng. Log chỉ ghi caller type, không ghi secret. Cả ba secret phải khác nhau. Giới hạn vẫn cần một instance hoặc tầng state dùng chung nếu deploy nhiều instance.
- Amazing Fields pluginData là format nội bộ; schema/option không đọc được thì fail closed, không lấy comment làm đầu vào kế toán. Native labels thiếu/hỏng/truncated phải lấy đủ hoặc lỗi nguồn; mảng label hợp lệ rỗng/board không định nghĩa `NO_INVOICE` mới có nghĩa subset 0. Không lưu dữ liệu kế toán vào DB/file.

### Làm rõ cách đọc và giải mã Amazing Fields

Amazing Fields **không lưu bốn field cần tính ở Trello native Custom Fields**. API đọc pluginData của đúng Amazing Fields Power-Up (`AMAZING_FIELDS_PLUGIN_ID`) từ board và từng phiếu Paid. Cấu hình `CFG` inline và card `FD` được giải nén LZString UTF-16; nếu board có `CFG-RK`, service dùng read key để đọc cấu hình version 22 từ endpoint nội bộ của Amazing Fields. Endpoint không có contract công khai ổn định; read key là thông tin nhạy cảm, không log. Dùng cấu hình board để đối chiếu **ID field** của card với `Số tiền`, `Loại chi phí`, `Hình thức thanh toán`, `Ngày thanh toán` và đối chiếu **ID option** với lựa chọn thực tế; không đọc số tiền từ chuỗi VND hiển thị trên giao diện, description hoặc comment.

Sau khi giải mã, kiểm đúng board/schema/type/bốn field/option. Số tiền là VND nguyên dương, phương thức đúng hai lựa chọn, ngày/giờ có timezone để lọc range VN; hạng mục hợp lệ dùng cho breakdown. Chỉ dữ liệu đã validate mới đi vào phép cộng. Native labels được đọc riêng, không nằm trong CFG/FD. Thiếu/sai/đổi format thì dừng, không đoán hoặc ghi báo cáo một phần. Chi tiết ở [spec §3–4](./specs.md).

## Tiêu chí nghiệm thu (explicit từ specs và quyết định clarification)

1. Trong tháng có phiếu Paid tiền mặt **2.000.000 VND** và chuyển khoản **3.000.000 VND**: card/API trả **5.000.000 / 2.000.000 / 3.000.000 VND**; phiếu Approved/Discard không cộng, lặp chạy không cộng chồng.
2. Draft gắn người đề nghị; Requesting thêm Giám đốc và comment @mention; Approved thêm Kế toán và comment @mention; Paid chỉ sau khi Kế toán điền ngày/giờ và comment xác nhận. Mọi chuyển cột, gồm chuyển ngược và hủy, có comment để audit. Đây là thao tác của người dùng, API không giả vờ tự kiểm soát quyền.
3. Archive **phiếu chưa chi**: chuyển Discard và comment trước. **Không archive Paid**; nếu Trello có card archived còn ở Paid, không xuất tổng mới mà báo rõ để khôi phục. Không chuyển Paid sang Discard để hoàn/đảo chi.
4. Phiếu Paid thiếu/sai field (kể cả tháng cũ) → lỗi 422 nêu phiếu/field, **không ghi số mới**, Telegram chứa **link đúng phiếu, field và lý do** cho chat đã được phép xem; không chứa số tiền/chứng từ/secret. Telegram lỗi → 422 và `notification.status: "failed"`; cron-job.org cảnh báo dự phòng.
5. Nút bấm trong 60 giây sau lượt nút thành công → 429 + `Retry-After`, không I/O; lỗi retry ngay. Cron/paid-trigger không cooldown nhưng cùng khóa. Chỉ một card tổng, mỗi lượt chỉ một đích description/comment.

**Nghiệm thu bản cập nhật:** AC-R1–AC-R9 ở [spec §7](./specs.md) là nguồn cho các task U01–U06 trong [plan §8](./plan.md) và cases NR01–NR24 trong [test-plan §7](./test-plan.md). Bao gồm đủ cặp/range/boundary, count đúng tập cộng, exact native label/subset, quyền comment/không fallback, parity format/JSON, label/đích conflict và kiểm consumer/rollout. Không coi các test tháng hiện tại/description cũ là bằng chứng các AC mới.

## Kiểm chứng suy ra để đưa vào Plan (không thêm phạm vi)

- Không có phiếu Paid hoặc một phương thức không có giao dịch → các dòng tương ứng là **0 VND sau khi chạy thành công**; template còn trống không phải 0.
- Trong cùng một lượt có nhiều lỗi → danh sách `issues` đầy đủ trong response, Telegram **một tin tổng hợp**, số phiếu lỗi là số card riêng biệt; tin có thể rút gọn nếu dài nhưng không giấu rằng còn lỗi.
- Cần bảo đảm người vận hành đọc được response/log khi Telegram cắt bớt danh sách; thử ca lỗi end-to-end với nút và cron. Nếu bấm lỗi lặp lại, Telegram có thể lặp tin vì đã chọn cho retry lỗi không cooldown.
- Kiểm tra thao tác nhập ngày/giờ trên board test tại ranh giới tháng và múi giờ thiết bị; phía tính toán luôn dùng giờ Việt Nam. Ngày 1 trước cron 19:00, có thể bấm nút để cập nhật ngay; cho đến lúc đó card cũ vẫn ghi rõ tháng/thời gian cũ.
- Khi cron và nút hoặc hai người bấm đồng thời, chỉ một lượt xử lý; nếu nguồn bị sửa lúc đọc hoặc không thể xác nhận snapshot ổn định trước ghi, dừng an toàn và chạy lại. Nếu có nhiều instance, cần cơ chế giới hạn/điều phối chung trước go-live.
- Giữ field/option ID và không xóa Paid; nếu Amazing Fields đổi schema thì kiểm tra parser trên board test. Giám sát thời gian `Cập nhật` và lỗi host/Trello ngay cả khi những lỗi này không nằm trong cảnh báo Telegram dành cho field sai.

**Điều kiện rollout:** các quyết định range/count/label/comment/format đã chốt và được implement local. Tài khoản token sửa comment do chính nó tạo đã kiểm được trên board test; implementation chủ động từ chối tác giả khác, không mặc định quyền admin. Giới hạn comment Trello, compatibility consumer, Kế toán đối chiếu độc lập và deadline/quota host vẫn cần kiểm chứng trước rollout. Ngưỡng cooldown/archive/cảnh báo và nhóm chat đã chốt trước đó không thay đổi.
