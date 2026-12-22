# Đặc tả kỹ thuật: Theo dõi chi phí đã thanh toán trên Trello

**Trạng thái (03/11/2026):** Bản cập nhật **range / comment / NO_INVOICE** đã implement và kiểm thử local/board test, **chưa xác nhận deploy hoặc hoàn tất nghiệm thu System**. Comment cùng tác giả token và description đã được kiểm trên board test; giới hạn comment, quyền sửa comment người khác và acceptance kế toán/consumer vẫn mở. P01–P09 là bằng chứng bản cũ; P10 và bằng chứng host vẫn theo dõi trong [plan.md](./plan.md). [Quyết định đã chốt](./clarification.md), [bản dành cho Kế toán](./specs-ke-toan.md).

## 1. Mục tiêu và phạm vi

Một card Trello được cấu hình qua `TRELLO_RESULT_CARD_ID`, tên `Tổng chi trong tháng`, nhận báo cáo tại **description hoặc một comment sẵn có trên chính card đó**. Báo cáo gồm kỳ/ngày tính, thời điểm cập nhật, số phiếu được cộng, tổng chi, hai phương thức, số phiếu/tổng chi được đánh dấu không có hóa đơn và breakdown theo hạng mục. Đơn vị VND; tổng chi bằng tổng hai phương thức và bằng tổng theo hạng mục. Đây là số **đã chi**, không phải số dư quỹ hoặc tài khoản. Card `bbElWm0C` là card **test**, không dùng link này thay cấu hình production.

Không truyền range thì vẫn tính tháng hiện tại; truyền range thì tính **một hoặc nhiều tháng đã chọn**. Không tạo card mới mỗi tháng, không tự tạo comment, không dựng dashboard hoặc lưu bản chốt vào DB/file. Trello/Paid là nguồn sự thật; sửa field, label hoặc di chuyển phiếu cũ sẽ làm báo cáo tính lại thay đổi. Comment báo cáo là một bản trình bày **có thể cập nhật**, không phải bản chốt sổ bất biến. Dashboard/biểu đồ, số dư và khóa sổ nằm ngoài bản cập nhật.

## 2. Quy trình phiếu, assignee và audit

| Cột | Ai thực hiện, điều kiện và thao tác trên card |
| --- | --- |
| `Draft` | Người đề nghị tạo card, **thêm chính mình làm assignee**, nhập tiêu đề, `Số tiền`, `Loại chi phí`, `Hình thức thanh toán` vào Amazing Fields, ghi mục đích trong description native, đính kèm chứng từ. **Để trống `Ngày thanh toán`.** |
| `Requesting` | Người đề nghị chuyển Draft → Requesting, **thêm Giám đốc làm assignee**, comment trên card **@mention Giám đốc** báo cần duyệt. |
| `Approved` | Giám đốc duyệt, chuyển Requesting → Approved, **thêm Kế toán làm assignee**, comment **@mention Kế toán** báo cần kiểm tra/thanh toán. Kế toán xem lại chứng từ, số tiền, loại và hình thức thực tế, duyệt lần hai rồi chi tiền. |
| `Paid` | **Chỉ Kế toán** nhập ngày/giờ thực chi vào Amazing Fields, xác nhận đã lưu đúng rồi mới chuyển Approved → Paid. Kế toán comment trên card xác nhận đã thanh toán, ngày/giờ và hình thức để lưu dấu vết; có thể @mention người đề nghị. **Không archive, chuyển Discard hay xóa vĩnh viễn phiếu Paid.** |
| `Discard` | Chỉ phiếu **chưa thanh toán** từ Draft/Requesting/Approved. Người chuyển comment lý do hủy, @mention người liên quan. Muốn archive phiếu chưa chi, **phải chuyển sang Discard và comment trước, rồi mới archive**. Nếu dùng lại, khôi phục về Draft/Requesting và duyệt lại. |

**Mọi lần chuyển cột**, kể cả chuyển ngược hoặc đưa phiếu sang Discard, đều cần comment ghi sự kiện và lý do/trạng thái; nếu có người xử lý ở cột mới thì @mention và gắn assignee phù hợp. Trello ghi tài khoản/thời điểm comment. Giữ các assignee đã thêm để truy vết nếu nhóm không chủ động thay đổi quy ước. Comment/assignee là **nhắc việc và audit**, không phải nguồn tính toán; API không tạo comment workflow, gán người, duyệt, tự chuyển cột hay xác minh hai lần duyệt. Ngoại lệ mới chỉ là **cập nhật comment báo cáo đã chỉ định trên card tổng**. Trello Free/Amazing Fields Free không cưỡng chế quyền chỉ Kế toán được điền `Ngày thanh toán`/chuyển Paid, không bắt buộc điền field trước khi tạo hoặc cưỡng chế comment. Bản cập nhật không thay đổi phân công Thủ quỹ/Kế toán trong hướng dẫn board.

Một phiếu Paid là **một lần thanh toán** bằng đúng một phương thức. Trả nhiều đợt thì tạo nhiều phiếu, có thể gắn link Trello native giữa chúng để đối chiếu; mỗi phiếu được cộng một lần riêng. Phiếu đã chi phải **ở Paid lâu dài** để việc tính lại và dashboard lịch sử không mất khoản chi. Discard không phải nơi lưu hoặc đảo khoản đã chi.

## 3. Dữ liệu và nguồn sự thật

Board thử nghiệm `DfIesTRJ`, Paid list `6ab1722c3ff9a38479bc155e`, card kết quả `bbElWm0C`; cấu hình ID qua env để đổi sang production. Service chỉ ghi **một đích/lượt**: description card kết quả hoặc comment được chỉ định trên card đó. Không ghi phiếu chi, Amazing Fields, nhãn, assignee hoặc comment workflow. Không có nhãn `already-check`.

| Trường | Nguồn/quy tắc |
| --- | --- |
| Tiêu đề | Tên card native, không được trống. |
| `Số tiền` | Amazing Fields, số nguyên VND dương; giao diện hiển thị tiền tệ VND, không tính từ chuỗi đã định dạng hoặc quy đổi ngoại tệ. |
| `Loại chi phí` | Amazing Fields, đúng một lựa chọn hợp lệ; dùng để nhóm tổng chi theo hạng mục trong range được chọn. |
| `Hình thức thanh toán` | Amazing Fields, đúng một trong `Tiền mặt` / `Chuyển khoản`; Kế toán xác nhận lại trước Paid. |
| `Ngày thanh toán` | Amazing Fields, **chỉ Kế toán nhập ngày và giờ thực chi trước Paid**; người đề nghị để trống. Dùng để phân tháng theo `Asia/Ho_Chi_Minh`. |
| `NO_INVOICE` | Label **native Trello** trên phiếu, match đúng tên, phân biệt hoa/thường, không trim. Một hoặc nhiều label cùng tên vẫn chỉ đánh dấu phiếu một lần. Dùng cho subset không hóa đơn, không thay số tiền/ngày/phương thức trong Amazing Fields. |
| Description/attachments/link/assignee/comment | Chứng từ, diễn giải và audit; **không** dùng làm số liệu chi hoặc thay thế một field thiếu. |

Amazing Fields Power-Up `60e068efb294647187bbe4f5` hiện có bốn field cần dùng. Board mapping được đọc từ `GET /boards/{id}/pluginData`: `CFG` inline được giải nén với `LZString.decompressFromUTF16`, hoặc `CFG-RK` dùng read key để đọc cấu hình version 22 từ service nội bộ Amazing Fields. Card values `FD` từ `GET /cards/{id}/pluginData` được giải nén UTF-16 rồi parse JSON; map theo field/option ID của board config, kiểm tra board ID, version/schema/type và option duy nhất. Bỏ qua key của field đã xóa nhưng không bỏ qua field bắt buộc hiện tại; không dùng comment lịch sử hoặc nhãn làm nguồn thay thế. Plugin payload là format nội bộ: nếu không đọc được thì **dừng an toàn**, không suy diễn ra số.

Đọc đầy đủ native labels của từng Paid card từ Trello, không chỉ màu hoặc text trong description. `labels: []` hợp lệ là không có dấu `NO_INVOICE`; **board không có label definition này vẫn thành công với count/chi không hóa đơn bằng 0**. Không cần một bước bắt buộc kiểm label definition của board. Response thiếu/hỏng/truncated labels hoặc trang đọc lỗi không được coi là mảng rỗng: dừng lỗi nguồn nếu không lấy đủ. Kế toán chịu trách nhiệm gắn/bỏ label; absence **không chứng minh** đã có hóa đơn, attachment cũng không tự quyết định chỉ số này. Các label khác, gồm `no_invoice`, `NO_INVOICE `, `Urgent`, `Cần bổ sung`, `Đã chi`, không ảnh hưởng subset.

## 4. Range, phép tính và format báo cáo

### 4.1. Chọn range và mốc thời gian

Chốt `asOf` **thời điểm thực tế đầu lượt** một lần; không giả lập `asOf` về cuối tháng lịch sử để tính range. Query `start` và `end` đều là `MM-YYYY`, tháng `01`–`12`, năm bốn chữ số `0001`–`9999`, không nhận ngày đầy đủ, khoảng trắng, giá trị rỗng hoặc format khác. So sánh theo **năm/tháng**, không theo thứ tự chuỗi.

| Input | Range chuẩn hóa theo `Asia/Ho_Chi_Minh` |
| --- | --- |
| Không có cả `start` lẫn `end` | Ngày 1 đến ngày cuối **tháng hiện tại của `asOf`**. |
| Có cả hai | Ngày 1 tháng `start`, 00:00:00.000 (bao gồm) đến ngày cuối tháng `end`, 23:59:59.999 (bao gồm). |
| Chỉ có một; format sai; `end < start`; tháng tương lai | `400 INVALID_REQUEST`, không gọi Trello/Telegram hoặc ghi đích. |

**Cho `end = start`** để lấy trọn một tháng; quyết định này thay yêu cầu `end > start` ban đầu. Không cho tháng sau tháng hiện tại của `asOf`. Tháng hiện tại được chọn chỉ tính dữ liệu đến `asOf`, không suy diễn số cho phần còn lại của tháng. Biểu diễn nội bộ bằng `[rangeStart, rangeEndExclusive)`, trong đó `rangeEndExclusive` là 00:00 ngày 1 sau tháng `end`, tránh bỏ sót phần giây/millisecond của phút 23:59. Mốc `Đợt tính` hiển thị cả ngày đầu/cuối được chọn; `Cập nhật` cho biết số liệu thực tế tính đến lúc nào.

Ví dụ `start=10-2026&end=10-2026` chọn `[2026-09-30T17:00:00.000Z, 2026-10-31T17:00:00.000Z)`; `start=10-2026&end=11-2026` chọn hai tháng, nhưng chạy ngày 03/11 chỉ cộng tới `asOf` ngày đó. `start=12-2025&end=01-2026` hợp lệ qua năm mới. Không có giới hạn số tháng bổ sung; không bỏ phiếu hoặc nới deadline/quota trong im lặng để hoàn thành range dài.

### 4.2. Kiểm tra và tính

Đọc và kiểm tra **tất cả card ở Paid**, kể cả phiếu ngoài range; không giải mã phiếu Draft/Requesting/Approved/Discard để cộng. Lấy cả archive để phát hiện card archived vẫn thuộc Paid: **dừng, báo lỗi**, cần người phụ trách khôi phục, không bỏ qua hoặc cộng như hợp lệ. Archive phiếu chưa chi sau Discard không ảnh hưởng.

Mỗi card Paid phải có tiêu đề, số nguyên VND dương (và tổng an toàn), đúng một loại chi phí, đúng một phương thức, timestamp thanh toán hợp lệ **không sau `asOf`**. Field sai hoặc ngày thanh toán tương lai ở bất kỳ Paid nào, kể cả ngoài range, vẫn chặn toàn lượt. Tập đủ điều kiện gồm **card ID duy nhất**, active, hợp lệ, `rangeStart <= paidAt < rangeEndExclusive` và `paidAt <= asOf`. Với mỗi card đủ điều kiện, cộng `Số tiền` một lần vào một phương thức, một hạng mục và, nếu có label đúng tên, vào subset không hóa đơn:

```text
Tổng số card trong đợt tính  = số card đủ điều kiện trong range, không phải số đã quét
Chi tiền mặt trong tháng     = tổng Số tiền các card đủ điều kiện chọn Tiền mặt
Chi chuyển khoản trong tháng = tổng Số tiền các card đủ điều kiện chọn Chuyển khoản
Tổng chi trong tháng         = Chi tiền mặt trong tháng + Chi chuyển khoản trong tháng
Tổng card không có hóa đơn   = số card đủ điều kiện có label native tên NO_INVOICE
Tổng chi không có hóa đơn    = tổng Số tiền chính các card không có hóa đơn
Chi theo hạng mục H          = tổng Số tiền các card đủ điều kiện chọn hạng mục H
```

Dùng count không âm và tiền VND nguyên an toàn. Tổng hạng mục phải bằng tổng chi; `noInvoiceCardCount <= totalCardCount`, `noInvoiceSpentVnd <= totalSpentVnd`. Các khoản không hóa đơn **đã nằm trong tổng chi**, không cộng lần hai hoặc loại khỏi tổng/hạng mục/phương thức. Không có card đủ điều kiện thì tất cả count/tiền bằng 0, breakdown `[]` sau lượt thành công. Có card đủ điều kiện thì tổng chi dương; subset rỗng phải có count/tiền cùng bằng 0. Count/tiền vượt miền an toàn hoặc bất biến không khớp phải dừng, không ghi.

Description và comment hiển thị các hạng mục tổng >0 theo thứ tự option `Loại chi phí` trong CFG; không sắp theo tiền/tên, không có dòng hạng mục 0. Luôn giữ heading, kể cả không phát sinh. Chạy lại tính từ nguồn, không cộng tổng cũ; sửa field/label/membership phản ánh ở lượt kế tiếp. Không dùng ngày tạo/comment/move thay ngày thanh toán.

### 4.3. Format chung cho description và comment

Một tháng: `Tháng báo cáo: MM-YYYY`; nhiều tháng: `Tháng báo cáo: MM-YYYY đến MM-YYYY`. Các nhãn có chữ `trong tháng` vẫn giữ nguyên như yêu cầu, nhưng **mọi chỉ số đều cho toàn đợt tính**, không chia riêng từng tháng. Dòng mới `Đợt tính` nằm ngay sau `Tháng báo cáo`, rồi tới `Cập nhật: DD-MM-YYYY HH:mm` theo giờ Việt Nam. Count hiển thị số nguyên, không thêm chữ `card`; VND dùng dấu phẩy hàng nghìn. Ví dụ **dữ liệu giả**:

```text
Tháng báo cáo: 10-2026
Đợt tính: 01-10-2026 đến 31-10-2026
Cập nhật: 03-11-2026 11:00
Tổng số card trong đợt tính: 2
Tổng chi trong tháng: 5,000,000 VND
Chi tiền mặt trong tháng: 2,000,000 VND
Chi chuyển khoản trong tháng: 3,000,000 VND
Tổng card không có hóa đơn: 1
Tổng chi không có hóa đơn: 2,000,000 VND
Chi theo hạng mục trong tháng:
- Hạng mục A: 2,000,000 VND
- Hạng mục B: 3,000,000 VND
```

Chín dòng cố định trên và heading/các dòng hạng mục sau heading là vùng service quản lý. Chỉ thay vùng quản lý, giữ nguyên nội dung ngoài vùng ở **cả hai loại đích**. Nếu đích chưa có báo cáo, thêm block với khoảng cách dòng thích hợp, không xóa nội dung hiện có. Nhận diện năm nhãn của bản cũ để chuyển format slash sang hyphen, bổ sung dòng mới và thay breakdown, không nhân đôi block khi chạy lại. Tên hạng mục phải đơn dòng, không trống/ký tự điều khiển; không render được thì lỗi trước ghi. Kiểm giới hạn độ dài riêng của description/comment, không cắt số liệu hoặc nội dung ngoài vùng để báo thành công.

## 5. API, giới hạn bấm nút và ghi kết quả

### 5.1. Request và quyền caller

Giữ route HTTPS **`POST /v1/reconcile`**, không thêm `/reconcile` alias hoặc GET báo cáo. Body vẫn chỉ rỗng hoặc `{}`. Query mới:

| Param | Contract |
| --- | --- |
| `start`, `end` | Hai giá trị `MM-YYYY`; vắng cả hai thì default, có thì bắt buộc cả hai; quy tắc §4.1. |
| `cmt_id` | Optional, **Trello comment/action object ID 24 ký tự hex**, không phải card ID, URL/short link hoặc ARI của MCP. Có độc lập với range; vắng thì description, có thì chỉ sửa comment đó trên card tổng. |

Param được truyền nhưng rỗng không phải vắng; mỗi param chỉ được xuất hiện một lần. Query không thuộc ba tên trên bị từ chối `400 INVALID_REQUEST`, không dùng query/body để khai caller. Xác thực trước để request không có quyền luôn `401`; query/body sai được chặn trước Trello/Telegram. Ví dụ:

```text
POST /v1/reconcile
POST /v1/reconcile?start=10-2026&end=10-2026
POST /v1/reconcile?start=10-2026&end=11-2026&cmt_id=<comment-object-id>
POST /v1/reconcile?cmt_id=<comment-object-id>
```

Trello Automation khi vào Paid, cron 19:00 giờ VN (12:00 UTC), nút `Trigger Get Total` giữ ba secret riêng trong `Authorization`: `RECONCILE_PAID_TRIGGER_SECRET`, `RECONCILE_CRON_SECRET`, `RECONCILE_BUTTON_SECRET`. Chỉ header quyết định caller. Cron/paid-trigger bypass cooldown nút, cả ba chịu cùng in-flight lock, chạy chồng trả 409 không queue. Không thêm secret hoặc env comment ID; caller chọn đích mỗi request. `GET /health` và `GET /v1/config-check` giữ nguyên khả năng read-only, không tính hoặc ghi báo cáo/comment.

**Nút thủ công:** tối đa **một lượt thành công mỗi 60 giây trên toàn board**, cooldown bắt đầu lúc lượt thành công hoàn tất. Yêu cầu nút trong cooldown trả `429` và `Retry-After` (giây còn lại), **không đọc Trello, không ghi card, không gửi Telegram**. Paid-trigger không chịu cooldown nút, nhưng lượt đang chạy dở không được chạy chồng: trigger đến sau trả `409`; không có queue/retry tự động. Cron cũng bypass cooldown nút nhưng vẫn chung in-flight lock. Lượt thất bại **không tạo cooldown** để người dùng sửa dữ liệu rồi thử lại; nếu liên tục gọi khi vẫn sai có thể phát nhiều Telegram, cần lưu ý vận hành. Chỉ lưu metadata thời gian/cooldown tạm trong bộ nhớ, không lưu dữ liệu kế toán; một instance hoặc tầng rate-limit dùng chung là điều kiện để giới hạn chính xác khi deploy.

### 5.2. Chọn và ghi đúng đích

Vẫn verify board/Paid list/card kết quả qua env; card tổng phải active, cùng board, không ở Paid. Không có `cmt_id`: chỉ cập nhật description. Có `cmt_id`: đọc comment/action, xác nhận là **comment trên đúng card tổng**, còn tồn tại và tài khoản `TRELLO_API_TOKEN` có quyền sửa; không chấp nhận activity khác hoặc comment phiếu nguồn/board khác. Sai loại/đích → `400 COMMENT_TARGET_MISMATCH`; không tồn tại/đã xóa → `404 COMMENT_NOT_FOUND`; không có quyền → `403 COMMENT_NOT_EDITABLE`. Không tìm theo text để tự chọn comment khác.

Quyền chỉnh sửa comment của người khác không được giả định; implementation hiện chỉ chấp nhận comment **do chính tài khoản token tạo**, còn khác tác giả trả `403 COMMENT_NOT_EDITABLE`. Người vận hành chuẩn bị comment bằng tài khoản token có quyền sửa và lấy object ID qua API/tool. Bản xuất thủ công trước đây được tạo bằng tài khoản MCP; không mặc định token service là cùng tài khoản. **Không tạo comment mới, không sửa description hoặc đích khác để fallback** khi comment lỗi.

Một vòng đọc/validate/tính, rồi kiểm lại membership, archive, tên phiếu, CFG/FD, **native labels** và nội dung/quyền/identity của đích được chọn ngay trước ghi. Thêm/bỏ/đổi tên label trong lúc chạy cũng là source conflict. Xung đột nhận biết được → 409, không ghi. Comment mode không ghi description; description mode không ghi comment. Không retry write mù khi timeout/response mất: đọc lại **đúng đích** và nguồn; chỉ 200 nếu xác nhận nội dung báo cáo đúng, nguồn không đổi và đích còn hợp lệ. Trello không có transaction/CAS được chứng minh; race sau lần đọc cuối vẫn phải được ghi rõ, không hứa snapshot tuyệt đối.

**Cảnh báo vận hành:** range không có `cmt_id` thay description bằng báo cáo lịch sử/range. Lượt cron/paid-trigger/nút tiếp theo không có query sẽ thay lại bằng tháng hiện tại. Khuyến nghị comment cho lịch sử; không tự khóa, pin hoặc đổi cấu hình trigger. Comment không tự refresh khi cron cập nhật description; muốn tính lại phải gọi với đúng `cmt_id`. Lỗi giữ nguyên nội dung cũ, không được coi số cũ là kết quả mới.

### 5.3. Response và lỗi

200 chỉ sau khi ghi và xác nhận đúng đích. `month` đổi từ `MM/YYYY` sang **cùng text kỳ hiển thị**: `MM-YYYY` hoặc `MM-YYYY đến MM-YYYY`; đây là thay đổi JSON có chủ đích, phải kiểm consumer trước rollout. `start`/`end` là tháng đã chuẩn hóa `MM-YYYY`, kể cả khi default. `asOf` vẫn ISO UTC thực tế đầu lượt. Thêm `totalCardCount`, `noInvoiceCardCount`, `noInvoiceSpentVnd`; giữ ba tổng, `spentByExpenseType` và `updatedCardUrl` là URL card tổng ở cả hai mode. Thêm `updatedTarget: "description" | "comment"`; **chỉ comment mode** có `updatedCommentId` object ID đã sửa. Không dùng URL card làm bằng chứng comment đã được cập nhật.

Ví dụ JSON **giả**, description mode:

```json
{
  "status": "success",
  "month": "10-2026",
  "start": "10-2026",
  "end": "10-2026",
  "asOf": "2026-11-03T04:00:00.000Z",
  "totalCardCount": 2,
  "totalSpentVnd": 5000000,
  "cashSpentVnd": 2000000,
  "bankTransferSpentVnd": 3000000,
  "noInvoiceCardCount": 1,
  "noInvoiceSpentVnd": 2000000,
  "spentByExpenseType": [
    { "expenseType": "Hạng mục A", "spentVnd": 2000000 },
    { "expenseType": "Hạng mục B", "spentVnd": 3000000 }
  ],
  "updatedCardUrl": "https://trello.com/c/bbElWm0C",
  "updatedTarget": "description"
}
```

Validate schema/bất biến cả các field mới, `month` phải khớp `start`/`end`, đích response phải khớp request; schema hỏng → `502 INVALID_RECONCILIATION_RESULT`, không tạo cooldown. `spentByExpenseType` chỉ có tên đơn dòng duy nhất, số nguyên dương, theo CFG order và sum bằng tổng chi. `400/401` cho request/auth, `403/404` cho comment như trên, `409` cho in-flight/source/target conflict, `422` cho dữ liệu Paid, `429` cho cooldown, `502/503` cho nguồn/hạ tầng. Lỗi đều có code rõ, không gửi Telegram cho query/comment/quyền/độ dài, không fallback hoặc trả thành công giả.

## 6. Lỗi dữ liệu, Telegram và vận hành

Kiểm tra toàn bộ Paid **trước khi ghi**, ở cả hai mode/range. Với card thiếu/sai tiêu đề, `Số tiền`, `Loại chi phí`, `Hình thức thanh toán`, `Ngày thanh toán` hoặc không giải mã đúng field bắt buộc: trả **HTTP 422** với `code: "INVALID_PAID_CARD_DATA"` và danh sách `issues` gồm `cardId`, `cardUrl`, `field`, `reason` (`missing`, `invalid_format`, `invalid_value`, ...). Trả đầy đủ vấn đề, không bỏ qua phiếu sai/ghi báo cáo một phần. Native labels không đọc được là lỗi nguồn, không phải bằng chứng thiếu hóa đơn hoặc field Amazing Fields sai.

Gửi **một tin Telegram tổng hợp/lượt lỗi** đến chat vận hành: thời điểm, số phiếu lỗi, **link mở từng phiếu lỗi trên Trello**, tên field sai/thiếu và lý do. Khi quá dài, giới hạn tin và nói rõ còn bao nhiêu phiếu chưa liệt kê; response vẫn có danh sách đầy đủ. **Không gửi số tiền, giá trị field, nội dung mô tả, chứng từ, raw payload hay credentials.** Chat nhận tin phải chỉ có người được phép xem các phiếu; encode/escape nội dung để tránh link giả hoặc lỗi định dạng. Người vận hành mở card, nhờ người đề nghị/Kế toán sửa (Ngày thanh toán do Kế toán sửa), rồi chạy lại.

Gửi Telegram qua HTTPS với timeout và retry hữu hạn khi lỗi tạm thời. Nếu Telegram lỗi, vẫn giữ mã lỗi dữ liệu gốc `422`, trả `notification.status: "failed"` và ghi lỗi có kiểm soát; gửi được thì `"sent"`. Cron-job.org cần bật cảnh báo khi HTTP thất bại làm kênh dự phòng. `429`/`409` do bấm nút nhanh/chạy chồng **không phải lỗi field**, không gửi Telegram. Lỗi hạ tầng/API khác giữ mã lỗi phù hợp; Telegram **bắt buộc với lỗi field Paid** chứ không mặc định gửi với mọi lỗi. Lỗi archived Paid phải trả lỗi rõ card để khôi phục; không được xuất bản số mới. Secret Telegram chỉ từ env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` do chủ board điền; thiếu cấu hình là lỗi phải hiện rõ, không âm thầm bỏ qua. Không có DB bền vững để chống gửi trùng giữa các lượt lỗi độc lập.

Env giữ nguyên: `TRELLO_API_KEY`, `TRELLO_API_TOKEN`, `TRELLO_BOARD_ID`, `TRELLO_PAID_LIST_ID`, `TRELLO_RESULT_CARD_ID`, `AMAZING_FIELDS_PLUGIN_ID`, `RECONCILE_CRON_SECRET`, `RECONCILE_BUTTON_SECRET`, `RECONCILE_PAID_TRIGGER_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `PORT` nếu host yêu cầu. Không commit credentials, không lưu dữ liệu kế toán vào DB/file/field khác. Logs chỉ metadata đã redact (request ID, caller, stage, status/code, duration/count); không log query/raw comment ID, nội dung báo cáo, native label payload, field values hoặc secret.

## 7. Tiêu chí nghiệm thu và giai đoạn dashboard

Các tiêu chí nền bên dưới vẫn áp dụng; format/phạm vi mới ở §4–5 thay phần chỉ tháng hiện tại/description của bản cũ. Bằng chứng P01–P09 cũ không đóng các AC mới:

| ID | Tiêu chí bản cập nhật |
| --- | --- |
| AC-R1 | Không range → tháng VN hiện tại; bắt buộc cặp khi explicit, strict `MM-YYYY`, `end >= start`, reject tháng tương lai/query trùng/lạ/rỗng và body có fields trước I/O; route/auth/cooldown/lock giữ nguyên. |
| AC-R2 | Một/nhiều tháng, qua năm/tháng nhuận; đủ phút cuối, đầu range bao gồm/cuối exclusive; `asOf` thực tế cố định, tháng hiện tại chỉ tới `asOf`; toàn bộ Paid vẫn được validate, mỗi card trong range đúng một lần. |
| AC-R3 | `Tổng số card trong đợt tính`/`totalCardCount` chỉ đếm tập được cộng, không số đã quét; không có dữ liệu → 0 sau lượt thành công; không overflow/invariant mismatch. |
| AC-R4 | `NO_INVOICE` native exact-name subset trong range, không double count; count/chi là subset của tổng; board không có label definition → 0; thiếu/hỏng labels response thì lỗi, không 0 giả. |
| AC-R5 | `cmt_id` chỉ comment sẵn có, đúng card tổng, có quyền sửa; lỗi ID/type/đích/quyền/xóa không fallback/tạo comment/sửa description. |
| AC-R6 | Description/comment cùng format chín dòng + category block, ngày/tháng hyphen, dòng `Đợt tính`, range text, giữ outside-managed content, chuyển format cũ không trùng; limit và label đơn dòng fail closed. |
| AC-R7 | API/đích khớp mọi chỉ số, schema JSON mới, `updatedTarget`/`updatedCommentId` đúng; chỉ 200 sau verified write, các lỗi không tạo cooldown. |
| AC-R8 | Fingerprint gồm native labels và đúng đích; sửa label/comment/nguồn giữa lượt → conflict; write mơ hồ re-read, không retry mù. Regression Telegram/privacy/quota/auth, không write phiếu nguồn. |
| AC-R9 | Owner/Kế toán kiểm consumer JSON/format mới, quyền token sửa comment, snapshot tính lại không khóa sổ, cron ghi đè description lịch sử và comment không auto-refresh; chỉ test board có phép sau Static/Runtime. |

1. Card Paid trong tháng 2.000.000 VND tiền mặt và 3.000.000 VND chuyển khoản → tổng tiền mặt/chuyển khoản/tổng chi **2.000.000 / 3.000.000 / 5.000.000 VND** trên card và API, cùng breakdown theo `Loại chi phí` có tổng các hạng mục bằng 5.000.000 VND. Card/API hiển thị VND có dấu phẩy phân tách hàng nghìn, còn API giữ số nguyên. Hạng mục 0 không hiện thành dòng; thứ tự theo Amazing Fields option. Draft/Requesting/Approved/Discard không tính. Hai phiếu trả hai đợt được cộng riêng.
2. Người tạo gắn chính mình ở Draft; khi Requesting thêm Giám đốc và comment @mention; khi Approved thêm Kế toán và comment @mention; trước Paid Kế toán nhập ngày/giờ thực chi và khi chuyển Paid comment xác nhận. Mọi chuyển cột có comment; phiếu chưa chi được comment/chuyển Discard trước archive; Paid **không archive**. API không giả vờ cưỡng chế quy trình con người.
3. Phiếu Paid thiếu/sai field, kể cả của tháng cũ, → toàn lượt lỗi `422`, không ghi kết quả; Telegram có link đúng phiếu + field/lý do nhưng không chứa số tiền/chứng từ/secret. Nếu Telegram lỗi, response giữ 422 và báo trạng thái gửi thất bại. Archive còn ở Paid → dừng, báo lỗi; không bỏ phiếu khỏi tổng trong im lặng.
4. Ranh giới 23:59 cuối tháng / 00:00 đầu tháng theo giờ VN, chạy lại không nhân đôi, sửa phiếu ở Paid phản ánh lần sau; một card kết quả duy nhất đổi tháng sau lần chạy mới.
5. Nút bấm trong **60 giây sau lượt thành công** trả `429`/`Retry-After`, không gọi Trello/Telegram; lỗi không tạo cooldown; cron secret riêng không bị cooldown. Request đang xử lý không chạy chồng. Các lỗi Power-Up/Trello không trả thành công giả.

**Dashboard lịch sử giai đoạn sau:** range endpoint mới trả một báo cáo tổng hợp, không thêm ứng dụng/biểu đồ hoặc time series theo từng tháng. Dashboard tương lai đọc phiếu Paid và nhóm tháng × hạng mục, không lấy lịch sử từ card tổng/comment. Muốn khóa số đã chốt phải đặc tả lưu bản chốt riêng.

### Tham chiếu

- [Trello REST OpenAPI v3](https://dac-static.atlassian.com/cloud/trello/swagger.v3.json?_v=1.1245.0). `GET /boards/{id}/pluginData` đã đọc được trên board test nhưng không liệt kê trong OpenAPI này; kiểm tra tính tương thích trước triển khai.
- [Trello Automation HTTP requests](https://support.atlassian.com/trello/docs/issuing-http-requests/) — POST hỗ trợ custom headers.
