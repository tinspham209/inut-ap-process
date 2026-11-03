# Quy trình theo dõi tiền đã chi trên Trello

**Tài liệu nghiệp vụ bản cập nhật (03/11/2026) dành cho Kế toán/Giám đốc.** Phần range/comment/số phiếu/NO_INVOICE đã implement local nhưng **chưa deploy hoặc nghiệm thu đầy đủ**. Bản production đang chạy có thể vẫn chỉ tính tháng hiện tại và ghi description với format cũ. Chủ board báo các trigger production hoạt động; bằng chứng và gate còn mở theo dõi trong [plan](./plan.md).

Hướng dẫn thao tác từng bước trên board nằm ở [ap-process-board-user-guide.md](./ap-process-board-user-guide.md).

## Kế toán sẽ xem được gì?

Sau khi bản cập nhật được triển khai và nghiệm thu, description hoặc comment được chỉ định trên thẻ **Tổng chi trong tháng** có cùng thứ tự:

- **Tháng báo cáo**
- **Đợt tính** — ngày đầu tháng bắt đầu đến ngày cuối tháng kết thúc.
- **Cập nhật** — thời điểm chạy thành công gần nhất, theo giờ Việt Nam.
- **Tổng số card trong đợt tính:** số phiếu Paid hợp lệ thực sự được cộng trong đợt, không phải toàn bộ phiếu đã quét.
- **Tổng chi trong tháng:** tổng tiền đã thanh toán trong đợt đang xem, có thể gồm nhiều tháng.
- **Chi tiền mặt trong tháng:** phần đã trả bằng tiền mặt.
- **Chi chuyển khoản trong tháng:** phần đã trả bằng chuyển khoản.
- **Tổng card không có hóa đơn:** số phiếu trong đợt có label native đúng tên `NO_INVOICE`.
- **Tổng chi không có hóa đơn:** tổng tiền chính các phiếu được đánh dấu đó.
- **Chi theo hạng mục trong tháng:** tổng tiền của từng loại chi phí phát sinh; chỉ hiện hạng mục có chi, theo thứ tự cấu hình trên board.

**Tổng chi = tiền mặt + chuyển khoản = tổng các hạng mục.** Phần không hóa đơn **đã nằm trong các tổng**, không cộng thêm hoặc loại khỏi tổng. Các nhãn “trong tháng” giữ nguyên nhưng mọi chỉ số áp dụng cho toàn **Đợt tính**. Đây là tiền đã chi, không phải số dư. VND trên thẻ dùng dấu phẩy hàng nghìn; JSON giữ số nguyên. Count không thêm chữ `card`.

Ví dụ minh họa, không phải số liệu thật:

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

## Ai thực hiện việc gì?

| Người thực hiện | Trách nhiệm |
| --- | --- |
| Người đề nghị chi | Tạo phiếu tại **Draft**, gắn **chính mình làm người phụ trách (assignee)**, nhập tiêu đề, số tiền VND, loại chi phí, hình thức thanh toán trong Amazing Fields; ghi lý do và đính kèm chứng từ. **Để trống Ngày thanh toán.** Khi chuyển sang **Requesting**, thêm Giám đốc làm người phụ trách và **bình luận @nhắc tên Giám đốc** để báo cần duyệt. |
| Giám đốc | Xem xét phiếu ở Requesting. Khi duyệt và chuyển sang **Approved**, thêm Kế toán làm người phụ trách và **bình luận @nhắc tên Kế toán** để báo cần kiểm tra/thanh toán. |
| Kế toán | Kiểm tra thông tin và chứng từ ở Approved, xác nhận số tiền/hình thức thực tế và duyệt lần hai. Sau khi trả tiền, **chính Kế toán nhập Ngày thanh toán (cả ngày và giờ thực tế)** trong Amazing Fields; kiểm tra đã lưu đúng rồi **mới chuyển sang Paid**. **Bình luận xác nhận đã thanh toán, ngày/giờ và hình thức** khi chuyển cột. |
| Hệ thống sau bản cập nhật | Đọc/kiểm mọi Paid, lọc range tháng, đếm phiếu và subset NO_INVOICE, cộng tiền/phương thức/hạng mục; chỉ cập nhật description hoặc comment báo cáo đã chỉ định trên card tổng. Không tự duyệt/chuyển/sửa phiếu chi hoặc nhãn. |
| Người phụ trách vận hành | Nhận cảnh báo Telegram có **link phiếu và tên ô thiếu/sai** nếu phiếu Paid bị lỗi; mở phiếu, báo người phụ trách/Kế toán sửa rồi cập nhật lại. |

**Draft → Requesting → Approved → Paid** là đường đi của phiếu. **Mỗi lần chuyển cột phải để lại một bình luận nêu việc vừa làm và lý do/trạng thái**; nếu có người xử lý tiếp thì nhắc tên và gắn họ làm người phụ trách. Trello lưu ai bình luận và lúc nào; khi chuyển ngược để sửa cũng phải bình luận. Chỉ phiếu thực sự trả tiền mới vào Paid; phiếu Approved **chưa** được tính. Phiếu chưa chi mà không tiếp tục thì **chuyển từ Draft/Requesting/Approved sang Discard**, bình luận lý do hủy và nhắc người liên quan. **Nếu muốn lưu trữ phiếu chưa chi, phải chuyển sang Discard và bình luận trước khi bấm Lưu trữ.** Muốn dùng lại thì khôi phục về Draft/Requesting và duyệt lại. **Phiếu đã Paid phải giữ ở Paid: không chuyển Discard, không lưu trữ và không xóa**, vì làm vậy sẽ mất khoản chi khỏi các lần tính lại.

**Quy tắc “chỉ Kế toán nhập Ngày thanh toán”, gắn người phụ trách và bình luận mỗi lần chuyển cột là trách nhiệm của nhóm, không phải khóa kỹ thuật trên Trello Free.** Gói đang dùng không bảo đảm chặn người khác sửa field, kéo phiếu sang Paid hay tự buộc điền đủ ô/bình luận. Hai vòng duyệt, đặc biệt bước Kế toán kiểm tra trước Paid, giúp bảo đảm thông tin đúng. Nếu cần đối chiếu ai đã sửa, xem lịch sử hoạt động của Trello và Amazing Fields.

## Cách ghi phiếu để tính đúng

Mỗi phiếu Paid là **một lần thanh toán** bằng **một** hình thức Tiền mặt hoặc Chuyển khoản. Người đề nghị nhập **Tiêu đề**, **Số tiền**, **Loại chi phí**, **Hình thức thanh toán** ngay khi tạo theo quy trình; Ngày thanh toán **để trống**. Kế toán có thể sửa số tiền/hình thức nếu thực tế khác đề nghị; sau khi đã chi, Kế toán nhập ngày **và giờ** thực chi rồi mới chuyển Paid. Đơn vị tiền tệ hiển thị trong Amazing Fields là **VND**.

Nếu một khoản chi trả nhiều đợt, **mỗi đợt là một phiếu riêng**. Có thể dán link các phiếu liên quan vào nhau để dễ đối chiếu; mỗi đợt đã trả vẫn được cộng theo số tiền trên phiếu của đợt đó. Mô tả và tệp đính kèm để giải thích khoản chi và lưu chứng từ, **không** thay thế số tiền/ngày/hình thức trong Amazing Fields. Người tạo phiếu có thể được tìm trong lịch sử thẻ; avatar trên thẻ có thể là người được giao việc, không nhất thiết là người tạo.

### Đánh dấu không có hóa đơn

Kế toán gắn label **native Trello đúng tên `NO_INVOICE`** cho phiếu không có hóa đơn, và bỏ label khi thông tin hóa đơn đã được cập nhật theo quy ước của nhóm. Service chỉ đọc dấu này trên phiếu Paid trong đợt tính; không tự mở/đánh giá attachment để xác nhận hóa đơn. Label khác màu nhưng cùng tên vẫn đánh dấu; tên sai hoa/thường hoặc có dấu cách thêm không được tính.

**Không có label không chứng minh đã có hóa đơn.** Nếu board chưa có definition NO_INVOICE, hai chỉ số này vẫn là 0, không báo lỗi; Kế toán phải kiểm quy ước gắn label trước khi dùng số 0 làm kết luận. Dữ liệu labels đọc thiếu/hỏng từ Trello thì service báo lỗi, không đoán 0. Bản cập nhật không đổi workflow Thủ quỹ/Kế toán hoặc quyền Trello Free.

## Hệ thống tính và cập nhật khi nào?

Mỗi lượt vẫn kiểm tất cả Paid, kể cả ngoài đợt; phiếu Draft/Requesting/Approved/Discard không cộng. Lọc theo **Ngày thanh toán thực tế giờ Việt Nam**, không title/ngày tạo/move. Start là 00:00 ngày 1 tháng đầu; end bao gồm cả 23:59:59.999 ngày cuối tháng cuối. Không có range thì tháng hiện tại; range explicit phải có cả `start` và `end` dạng **MM-YYYY**, cho hai tháng bằng nhau, không end trước start hoặc tháng tương lai. Tháng hiện tại mới tính tới thời điểm `Cập nhật`, không phải số đủ cả tháng.

Ví dụ yêu cầu tháng 10: `POST /v1/reconcile?start=10-2026&end=10-2026`. Nhiều tháng: `start=10-2026&end=11-2026`, dòng tháng là `10-2026 đến 11-2026`; `Đợt tính` ghi `01-10-2026 đến 30-11-2026`. Chạy ngày 03/11 chỉ có số đến giờ chạy đó. Endpoint/param đã test local/board test; **chưa xác nhận production đã deploy**.

Hệ thống tính lại từ các phiếu Paid mỗi lần chạy, **không cộng chồng lên kết quả cũ**. Bấm cập nhật hai lần không làm chi phí tăng gấp đôi. Nếu Kế toán sửa một phiếu Paid hoặc loại chi phí của phiếu, lần cập nhật sau sẽ phản ánh số tổng và breakdown mới. **Giữ mọi phiếu đã chi ở Paid lâu dài** để có đủ dữ liệu đối chiếu và tính lịch sử; nếu vô tình lưu trữ phiếu vẫn nằm trong Paid thì hệ thống báo lỗi, không lặng lẽ tính thiếu.

Theo xác nhận của chủ board, cron đang chạy **mỗi ngày lúc 19:00 giờ Việt Nam**; ticket được chuyển vào `Paid` cũng tự kích hoạt tính lại. Khi cần xem ngay, dùng nút **Trigger Get Total** trên toolbar; nút không hiện hộp xác nhận. Khi vừa chuyển ticket vào `Paid`, không bấm nút thêm cho cùng ticket; cũng không bấm liên tục. Bản cập nhật tiếp theo dùng secret/caller riêng cho Paid-trigger để bỏ cooldown của nút, nhưng vẫn trả 409 nếu một lượt khác đang chạy. Owner/admin phải thêm `RECONCILE_PAID_TRIGGER_SECRET` vào host và cập nhật header của Automation sau khi deploy bản đó; không chia sẻ giá trị secret. Cho tới khi thay đổi được deploy, automation hiện tại vẫn dùng button caller và cooldown 60 giây. Nếu trigger bị trả 409 hoặc chưa thấy card tổng được làm mới, kiểm tra dòng `Cập nhật`, để cron chạy hoặc bấm thủ công một lần sau khi lượt trước kết thúc. Khi host ngủ do ít hoạt động, lượt đầu có thể mất khoảng **50–60 giây** để khởi động; chờ tối đa **3 phút**. Nếu quá 3 phút chưa thấy card đổi, kiểm tra “Tháng báo cáo” và “Cập nhật”, rồi báo người vận hành. **Luôn xem hai dòng này** trước khi dùng số liệu; đầu tháng card có thể còn hiển thị tháng trước cho tới lượt chạy thành công đầu tiên của tháng mới.

Nếu một phiếu Paid thiếu tiêu đề, số tiền, loại chi phí, hình thức hoặc Ngày thanh toán, nhập sai dạng hoặc giá trị không hợp lệ, **toàn bộ lần cập nhật dừng**: hệ thống trả lỗi chỉ rõ phiếu và ô cần kiểm tra, đồng thời gửi **một tin Telegram có link mở từng phiếu lỗi, tên ô thiếu/sai và lý do** cho người phụ trách vận hành. Tin **không chứa số tiền, giá trị đã nhập, nội dung phiếu, chứng từ hay mật khẩu**; nhóm nhận tin phải gồm người được quyền xem phiếu. Người vận hành mở đúng link, báo người làm phiếu hoặc Kế toán sửa; với ô Ngày thanh toán thì **Kế toán là người nhập/sửa**. Sau đó chạy lại.

Khi có lỗi, **không ghi tổng hoặc breakdown mới**; card có thể còn hiển thị kết quả của lần cập nhật thành công trước đó, nên phải kiểm tra tháng và giờ cập nhật trước khi dùng. Nếu Telegram không gửi được, lần chạy vẫn báo lỗi và có thêm cảnh báo dự phòng từ lịch chạy tự động; **không coi là đã thông báo thành công**. Thông tin bot và nơi nhận tin Telegram chỉ lưu trong cấu hình bảo mật của service, không ghi vào thẻ hoặc tài liệu. Nếu tháng này chưa có phiếu chi, chỉ **sau khi chạy thành công** hệ thống mới hiển thị các tổng **0 VND** và heading hạng mục không có dòng chi; các ô đang để trống không có nghĩa là 0.

## Mỗi tháng có cần tạo một thẻ kết quả mới không?

**Không.** Vẫn một thẻ tổng. Mặc định tháng hiện tại; bản cập nhật cho xem tháng cũ/range bằng cách cộng lại Paid trong đợt. Dữ liệu gốc là phiếu và label hiện tại, không phải card tổng. Sửa phiếu/label cũ làm số tính lại thay đổi; không lập bản chốt sổ cố định.

**Ghi vào comment:** truyền `cmt_id` object ID của một comment sẵn có trên **chính card tổng**, do tài khoản Trello của token service tạo. Implementation hiện từ chối comment của tác giả khác. Chỉ thay block báo cáo, giữ ghi chú ngoài block. Comment sai/đã xóa/không có quyền gây lỗi, không tự tạo comment mới hoặc chuyển sang ghi description. Người vận hành lấy ID và kiểm quyền, không dùng card ID/URL thay comment ID.

**Lưu ý:** range không có `cmt_id` thay description; cron/trigger mặc định tiếp theo sẽ thay lại bằng tháng hiện tại. Khuyến nghị comment cho lịch sử. Comment không tự cập nhật cùng cron; muốn tính lại phải gọi đúng ID. Luôn xem `Tháng báo cáo`, `Đợt tính`, `Cập nhật` trước dùng số. Cập nhật comment không làm báo cáo thành bản khóa sổ.

**Biểu đồ theo Loại chi phí là giai đoạn sau:** một trang báo cáo riêng có thể đọc các phiếu Paid, nhóm theo **tháng thanh toán** và **Loại chi phí** để so sánh các tháng. Trang đó sẽ đọc dữ liệu của từng phiếu, **không** đọc lịch sử từ thẻ Tổng chi trong tháng vì thẻ này chỉ hiện tháng hiện tại. Chức năng biểu đồ chưa nằm trong phần triển khai này.

Các chi tiết dành cho người triển khai nằm trong [đặc tả kỹ thuật](./specs.md).
