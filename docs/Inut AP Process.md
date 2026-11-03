> **Nguồn yêu cầu lịch sử:** tài liệu này lưu ý tưởng ban đầu, không mô tả
> implementation hiện tại. Xem [specs](./specs.md) và
> [hướng dẫn board](./ap-process-board-user-guide.md) cho quy trình, giới hạn và
> trạng thái triển khai hiện hành.

4 column: Draft \- Requesting \- Approved \- Paid in Week \- Paid 

Ticket field gồm:  
* Title Ticket   
* Loại chi phí:   
* Số tiền:    
* Hình thức thanh toán: Chuyển khoản/Tiền mặt   
* Ngày tháng năm: cho chọn để sau này có thể xuất report theo tháng hoặc năm 
* Ghi chú: cho phép nhập thêm thông tin bổ sung nếu cần

Mỗi ticket sẽ cho attachment các file. 

Trên board tổng sẽ thể hiện 2 dòng Tồn quỹ tiền mặt và Số dư ngân hàng 

Khi ticket được move qua cột Paid, tùy hình thức thanh toán là CK hay Tiền mặt, sẽ trừ vào số dư Quỹ/Ngân hàng tương ứng.  

Loại chi phí bao gồm:  

* Chi phí lương   
* Chi phí VPP   
* Chi phí thuê nhà   
* Chi phí điện nước   
* Chi phí vận chuyển   
* Chi phí quảng cáo   
* Chi phí nguyên vật liệu    
* Chi phí BHXH   
* Chi phí vay   
* Chi phí sữa chữa   
* Chi phí máy móc   
* Chi phí bàn ghế thiết bị làm việc   
* Chi phí phúc lợi   
* Chi phí thuế   
* Chi phí hoa hồng
* Chi phí khác 

Có tracking History của Ticket 

Ticket chỉ khi được approve mới được đi tiền 

Khi Ticket ở cột Paid: Khóa ko ai dc sửa số tiền ngoại trừ Kế toán 

Chỉ Giám Đốc/Kế toán mới có quyền approve ticket 
