# Thiết kế Nộ, kỹ năng nhân vật và Tarot

**Bản 1.0 · Đặc tả triển khai đề xuất**

Áp dụng cho các trận bàn cờ hỗ trợ Tarot, gồm Tạo phòng và Chơi Nhanh. Tài liệu này mô tả luật cần đạt. Các điều chỉnh ghi trong tài liệu chưa được áp dụng vào game.

## 1. Vai trò và cách chọn bộ

Mỗi người chọn **1 nhân vật và tối đa 2 lá Tarot**. Nội tại tạo lợi thế đặc trưng, chiêu Nộ tạo một pha có tính quyết định, Tarot bổ sung phương án theo tình hình trên bàn. Một lá có một công dụng chính và một điều kiện sử dụng dễ giải thích.

| Vai trò | Mục tiêu | Bộ gợi ý | Quyết định quan trọng |
|---|---|---|---|
| **Kiểm soát** | Tranh vị trí, chọn đường đi và hạn chế lựa chọn của địch | Tiên Tri + Xúc Xắc Cân Bằng + Nhanh Chân | Dùng lá để loại kết quả cực đoan, giữ Nộ khi cần chọn hẳn tầm thấp hoặc cao |
| **Tấn công** | Tạo áp lực tiền mặt và phá chuỗi Tinh Cầu | Minotaur + Tài Phiệt + Giải Tỏa | Tăng giá ở ô địch dễ rơi vào, giữ Giải Tỏa cho ô nối chuỗi |
| **Phòng thủ** | Giữ tiền, bảo vệ ô quan trọng hoặc hỗ trợ đồng đội | Valkyrie + Bảo Vệ + Thần Giữ Của | Chọn bảo vệ người, Tinh Cầu hay tiền mặt theo mối nguy cụ thể |
| **Đầu tư** | Dùng vốn để mở rộng, nâng cấp và giữ thanh khoản | Luyện Kim Sư + Phiếu Xây Dựng + Thanh Khoản | Quyết định nên nâng ô đang có hay bán một ô lẻ để giữ tiền mặt |

Vai trò là nhãn để tìm thẻ và hiểu nhân vật. Người chơi được phối tự do. **Kiến thức** là hướng phụ của Seer và Học Bổng vì đã có ô Thầy Giáo để tạo điều kiện kích hoạt.

## 2. Luật chung

| Khái niệm | Quy ước |
|---|---|
| **Lượt chính** | Thời gian từ lúc người chơi nhận quyền hành động đến khi chuyển quyền cho người tiếp theo. Tung thêm vẫn nằm trong lượt chính. |
| **Lần tung** | Một lần máy chủ chấp nhận và công bố kết quả xúc xắc. Tung thêm được tính. Di chuyển do thẻ, đẩy lùi và lượt bị bỏ qua không làm tăng bộ đếm. |
| **Dùng kỹ năng** | Mỗi lượt chính dùng tối đa **1 Tarot và 1 chiêu Nộ**, trước khi tung lần đầu. Thứ tự do người chơi chọn. Lượt tung thêm không mở lại hai quyền này. Nội tại tự kích khi đủ điều kiện. |
| **Hồi Tarot** | Đếm theo **lần tung của chính chủ**. Lần tung ngay sau khi dùng thẻ được tính. Ví dụ thẻ hồi 3 lần tung giảm còn 2 sau lần tung đó. Về 0 thì dùng lại ở đầu một lượt chính sau. Lv.2 chỉ rút ngắn hồi, giữ nguyên tác dụng. |
| **Hiệu lực** | Dùng ba mốc rõ ràng gồm “đến hết lượt này”, “đến hết lượt chính kế của mục tiêu” và “đến đầu lượt chính kế của người dùng”. Chặn hoặc hưởng lợi một lần thì xóa ngay khi hiệu ứng giải quyết thành công. |
| **Tài sản và tiền** | % chi phí, tiền thuê và phần thưởng làm tròn xuống đến đơn vị tiền trong ván. **Mức cược** trong công thức là mệnh giá bàn dùng để tính tiền trong ván. Kỹ năng không thay đổi ví Ecoin. |
| **Đích hợp lệ** | Máy chủ kiểm tra chủ sở hữu, đồng đội, lượt, giai đoạn và số dư trước khi xác nhận. Mục tiêu sai hoặc đã biến mất thì không trừ Nộ và không cho thẻ vào hồi chiêu. Nếu khiên hợp lệ chặn đòn, người ra đòn vẫn đã sử dụng kỹ năng. |

Giữ điều kiện thắng của từng chế độ. Với bàn giới hạn 24, 36 hoặc 48 lần tung, xử lý xong lần tung cuối và các quyết định phát sinh rồi mới so **tiền mặt + vốn Tinh Cầu còn sở hữu**. Team cộng theo đội. Cùng điểm cao nhất thì hòa theo luật đang có.

## 3. Nộ và bộ kỹ năng của 10 nhân vật

### Nhịp tích Nộ

- **Mốc để thử cân bằng** là trang phục cơ bản, bắt đầu **25 Nộ**, ngưỡng dùng chiêu **100 Nộ**. Thanh Nộ tối đa bằng giá chiêu trong trận. Đủ Nộ mới dùng được và trừ đúng giá khi dùng thành công.
- **Giữ nguồn tích Nộ và công thức theo chế độ đang có trong đợt đầu.** Ngoài Solo 1v1, lần tung được chấp nhận cộng 25 Nộ cơ bản. Solo 1v1 dùng các mức theo hành động, có trần **25 Nộ mỗi lượt chính**, nhận **10 Nộ cơ bản khi kết thúc lượt có tung** và dùng hồi chiêu Nộ hiện tại. Tách hiển thị giá chiêu khỏi thời gian hồi.
- **Chiết Xuất và Giải Mã Điềm Báo** cộng qua cùng hàm tích Nộ, kể cả trần của Solo. Nếu đang đầy Nộ hoặc đã chạm trần và thực nhận bằng 0, nội tại vẫn sẵn sàng. Nâng từ xa bằng chính chiêu Nộ không kích Chiết Xuất.
- Dùng trang phục cơ bản khi đo chuẩn đầu tiên. Đợt đầu giữ ưu đãi trang phục ở nơi luật hiện tại áp dụng. Nếu mở hàng chờ cạnh tranh chuẩn hóa, đưa giá Nộ, Nộ xuất phát, tốc độ tích và cấp thẻ về cùng chuẩn cho hai bên trong hàng chờ đó.

### Đặc tả từng nhân vật

| Nhân vật | Nội tại tự động | Chiêu Nộ chủ động và giới hạn |
|---|---|---|
| **Tiên Tri** (`Dark_Oracle`) · Kiểm soát | **Mắt Tiên Tri** giảm **10%** tiền thuê phải trả. | **Định Mệnh Đôi** chọn một trong hai tầm cho lần tung kế, **Thấp 2–6** hoặc **Cao 8–12**. Nếu đồng thời có Xúc Xắc Cân Bằng, lấy giao của hai khoảng trên từng viên. HUD hiện tổng mới **4–6** hoặc **8–10** trước khi tung. |
| **Cung Thủ Rừng** (`Forest_Ranger`) · Kiểm soát / Đầu tư | **Bước Chân Thần Tốc** tăng **15%** thưởng cơ bản khi nhận thưởng Xuất Phát. | **Mũi Tên Phá Thuế** chọn một Tinh Cầu địch, giảm **40%** tiền thuê của ô đó đến đầu lượt chính kế của mình. Hiệu lực gắn với ô và biến mất khi ô đổi chủ. |
| **Golem** · Phòng thủ / Đầu tư | **Thân Thể Đá** giảm **15%** phí đặt hoặc nâng Tinh Cầu. | **Khiên Thạch Anh** giảm **50%** khoản thuê dương đầu tiên trong lượt này. Nếu đã được miễn thuê, giữ khiên đến hết lượt. |
| **Minotaur** · Tấn công / Kiểm soát | **Uy Áp Mê Cung** tăng **10%** tiền thuê trên Tinh Cầu của mình. | **Cú Húc Lùi** chọn một địch, lùi ngẫu nhiên **2 hoặc 3 ô**. Chỉ đổi vị trí. Không thu thuê, nhận thưởng Xuất Phát hoặc kích hoạt ô đáp. Có thể bị Kiên Định giảm số bước hoặc khiên Valkyrie chặn. |
| **Pháp Sư Hắc Ám** (`Necromancer_of_the_Shadow`) · Tấn công | **Hút Hồn** nhận thêm **5%** tiền thuê thực trả của một giao dịch do người khác trả. Chi tiết giao dịch ghi rõ khoản cộng thêm. | **Lời Nguyền Hắc Ám** chọn một địch. Tăng **25%** khoản đầu tiên họ thực trả cho thuê, đặt hoặc nâng trong **lượt chính kế của họ**, tối đa thêm **1 mức cược**. Hết lượt hoặc dùng hết thì xóa. |
| **Thần Chết** (`Reaper_Man`) · Tấn công | **Lưỡi Hái Lạnh** thu **3%** tiền mặt của địch khi gặp trên ô, tối đa **½ mức cược mỗi lượt chính**, gồm cả lượt tung thêm. | **Dấu Ấn Tử Thần** chọn một địch. Trong lượt chính kế của họ, khi họ thực trả tiền thuê lần đầu, Thần Chết nhận thưởng bằng **25% khoản thuê đã trả**, tối đa **1 mức cược**. Phần thưởng từ hệ thống. |
| **Zombie** (`Zombie_Villager`) · Phòng thủ / Tấn công | **Sức Sống Dai Dẳng** cộng tiền bằng **15% vốn khởi điểm** khi tiền mặt còn dưới ngưỡng đó sau một lần bị trừ tiền đã xử lý, tối đa **một lần mỗi trận**. Dùng các điểm kiểm tra hiện có. | **Bẫy Độc** chọn một ô thường chưa có bẫy. Địch đầu tiên dẫm lên mất **10% tiền mặt**, tối đa **1 mức cược**, Zombie nhận một nửa. Hiện dấu bẫy trên bàn. Bẫy biến mất khi bị giẫm lên hoặc khi đã qua **3 lượt chính của bàn** tính từ sau lượt đặt. |
| **Luyện Kim Sư** (`Bloody_Alchemist`) · Đầu tư | **Chiết Xuất** nhận **10 Nộ** khi đặt hoặc nâng Tinh Cầu thành công, tối đa một lần mỗi lượt chính, hồi **3 lượt chính của mình**. | **Phản Ứng Luyện Kim** chọn một Tinh Cầu Lv.1 của mình để nâng từ xa. Giữ yêu cầu mở Lv.2 và trả đủ giá nâng. Phiếu Xây Dựng dành cho xây hoặc nâng theo lượt đi. |
| **Seer** · Kiểm soát / Kiến thức | **Giải Mã Điềm Báo** nhận **15 Nộ** sau khi tự trả lời đúng tại ô Thầy Giáo, tối đa một lần mỗi lượt chính, hồi **3 lượt chính của mình**. | **Ngã Rẽ Định Mệnh** cho chọn di chuyển theo **tổng xúc xắc hoặc tổng trừ 1** trong **5 giây** kể từ lúc hiện lựa chọn. Hết thời gian dùng tổng gốc. Cả hai phương án chỉ tính một lần tung. |
| **Valkyrie** · Phòng thủ / Hỗ trợ | **Kiên Định** tự giảm **2 ô** khi bị đẩy lùi. Một lần kích hoạt, hồi **3 lượt chính của mình**. | **Khiên Hộ Tống** chọn bản thân hoặc đồng đội. Ưu tiên gỡ **Lời Nguyền**, sau đó **Dấu Ấn**. Nếu chưa có hai hiệu ứng đó, dựng khiên chặn một lần **Lời Nguyền, Dấu Ấn, Bẫy Độc hoặc đẩy lùi** đến đầu lượt chính kế của người nhận. Khiên chặn trước Kiên Định. |

Quy tắc ghép tác dụng quan trọng. **Miễn thuê** đưa khoản thuê về 0 trước khi tiêu khiên giảm thuê. **Lời Nguyền** và **Dấu Ấn** được dùng hết khi khoản tương ứng thực sự phát sinh. Khi thất bại do hết tiền hay giao dịch bị hủy, máy chủ kiểm tra lại theo giá đã báo trong hộp thoại và tránh trừ hiệu ứng lần hai.

## 4. Bộ 16 lá Tarot

Giữ ID của cả 16 lá, ảnh và dữ liệu cấp thẻ người chơi. Hồi chiêu viết dưới dạng **Lv.1 → Lv.2**, đơn vị là lần tung của người dùng. Các mệnh giá và % dưới đây là cấu hình ban đầu để thử.

| ID | Thẻ · Vai trò | Luật cần đạt | Hồi Lv.1 → Lv.2 |
|---|---|---|---|
| 1 | **Công An** · Kiểm soát | Chọn một địch. Khóa **Tarot** trong lượt chính kế của họ. Họ vẫn tung, di chuyển, dùng Nộ và giải quyết ô như thường. Khóa cùng loại không cộng dồn. | 6 → 3 |
| 2 | **Xúc Xắc Ma Thuật** · Kiểm soát | Sau khi giải quyết lần tung đầu, được tung thêm **1 lần trong lượt này**. Nếu đồng thời được tung thêm do tung đôi hoặc Rương, ưu tiên một lần tung thêm duy nhất cho lượt chính. Bộ đếm bàn vẫn tính lần tung thêm. | 5 → 2 |
| 3 | **Nhận Trợ Giúp** · Tấn công | Chọn một địch còn tiền. Chuyển **10% tiền mặt** của họ sang bạn, tối đa **1 mức cược**. Hiện tên đối thủ và số tiền chuyển. | 5 → 3 |
| 4 | **Nhanh Chân** · Kiểm soát | Sau khi biết ô dự kiến, xét lần lượt **1–6 ô** tiếp theo. Chọn ô thường đầu tiên là ô trống, ô mình hoặc ô đồng đội. Nếu không có ô phù hợp, giữ ô dự kiến. Chỉ kiểm tra một lần sau lần tung kế tiếp. Hiện số ô đi thêm. | 4 → 2 |
| 5 | **Tài Phiệt** · Tấn công | Chọn **1 Tinh Cầu của mình**, tăng **×1,5** tiền thuê tại ô đó. Hết khi thu thuê dương thành công lần đầu hoặc đến đầu lượt chính kế của bạn. Hiện hệ số trên ô để địch có thể né. | 5 → 2 |
| 6 | **Thần Giữ Của** · Phòng thủ | Miễn toàn bộ **khoản thuê dương đầu tiên** của bạn trong lượt này. Ghi rõ số tiền đã tránh được. Lá hết hiệu lực khi kết thúc lượt chính. | 6 → 3 |
| 7 | **Giải Tỏa** · Tấn công | Chọn **1 Tinh Cầu địch**. Lv.2 hạ về Lv.1 qua cùng xử lý hạ cấp của Quái Vật. Giá trị sau hạ cấp không vượt giá trị trước đó. Lv.1 bị phá và ô trở về trống. Ô có Bảo Vệ không phải mục tiêu hợp lệ. | 7 → 4 |
| 8 | **Hoán Đổi** · Kiểm soát | Chọn một ô của mình và một ô của địch, **cùng cấp**. Đổi quyền sở hữu, giữ cấp và vốn gắn với từng ô. Ô được Bảo Vệ không hợp lệ. Xóa Tài Phiệt và Phá Thuế trên hai ô sau đổi chủ. | 6 → 3 |
| 9 | **Tài Phú** · Đầu tư | Nhận tiền mặt bằng **10% vốn khởi điểm**, tối đa **2 mức cược**. Cộng ngay một lần từ hệ thống. | 5 → 2 |
| 10 | **Bảo Vệ** · Phòng thủ | Chọn một Tinh Cầu của mình. Chặn **Giải Tỏa, Hoán Đổi và mua lại cưỡng bức** đến đầu lượt chính kế của bạn. Hồ sơ thẻ liệt kê đúng ba tác dụng này. | 6 → 3 |
| 11 | **Phiếu Xây Dựng** · Đầu tư | Giảm **15%** phí đặt hoặc nâng **một** Tinh Cầu bằng quyết định khi đáp ô. Nếu đặt thẳng Lv.2, cả hai phần chi phí thuộc cùng một giao dịch. Dùng xong hoặc hết lượt thì xóa. | 5 → 3 |
| 12 | **Hộ Phù Canh Gác** · Phòng thủ | Đổi tên từ Tarot Khiên Hộ Tống. Chặn một **Bẫy Độc đánh vào mình** hoặc **một đòn từ ô Quái Vật đánh vào Tinh Cầu của mình**. Hết ở đầu lượt chính kế của bạn. Khi có cả Hộ Phù và khiên Valkyrie, Hộ Phù xử lý Bẫy Độc trước. | 6 → 4 |
| 13 | **Thanh Khoản** · Đầu tư | Chọn một Tinh Cầu của mình, bán ngay và nhận **60% vốn đã đầu tư**. Hiện giá thu trước khi xác nhận. Ô trống lại, cập nhật chuỗi liền kề ngay. | 5 → 3 |
| 14 | **Xúc Xắc Cân Bằng** · Kiểm soát | Ở lần tung kế tiếp, mỗi viên chỉ ra **2–5**. Tổng **4–10** khi dùng riêng. Hết ngay sau lần tung đó. | 5 → 3 |
| 15 | **Học Bổng** · Đầu tư / Kiến thức | Nếu trả lời đúng tại ô Thầy Giáo sau khi di chuyển trong lượt này, nhận thêm **½ mức cược** bằng tiền trong ván. Hết khi nhận hoặc hết lượt. | 4 → 2 |
| 16 | **Vé Qua Trạm** · Đầu tư | Nếu lần di chuyển tiến trong lượt này được thưởng Xuất Phát, nhận thêm **25% thưởng cơ bản**, tối đa **1 mức cược**. Hết khi nhận hoặc hết lượt. | 5 → 3 |

### Thứ tự xử lý khi nhiều hiệu ứng cùng xuất hiện

1. **Xúc xắc** → chốt tầm các viên → tung và ghi đúng một lần → Seer chọn số bước nếu có → Nhanh Chân chọn ô đáp nếu đủ điều kiện → di chuyển và giải quyết ô. Hộp xem trước phải phản ánh đúng lựa chọn còn lại của Seer và các ô Nhanh Chân có thể tới.
2. **Tiền thuê** → tính tiền thuê cơ bản từ cấp và chuỗi → áp dụng tăng, giảm và giới hạn chế độ → áp dụng miễn hoặc giảm lần kế → xử lý trả tiền hay nợ → ghi lượng tiền thực trả. Chỉ kích Hút Hồn và Dấu Ấn khi thu được tiền. Tài Phiệt được tiêu khi giao dịch thu thuê dương thành công.
3. **Đặt và nâng** → tính giá bằng cùng hàm cho preview và xử lý → áp dụng nội tại, Lời Nguyền và Phiếu nếu đủ điều kiện → kiểm tra tiền → lưu vốn theo khoản đã trả → cập nhật hiệu ứng đã dùng. Giữ giá đã xác nhận trong quyết định bán tài sản để trả nợ.
4. **Chống cộng dồn khó đọc** → mỗi loại trạng thái chỉ có một bản trên cùng mục tiêu. Sử dụng lại hợp lệ làm mới hiệu lực, giữ mức mạnh hơn nếu có khác biệt. Khi đổi chủ, xóa buff tiền thuê trước khi tính chuỗi lại.

## 5. Giao diện và dữ liệu

- **Chọn nhân vật và thẻ** hiển thị nhãn vai trò, một câu mô tả hành động và phần chi tiết có điều kiện, mục tiêu, hiệu lực và hồi. Ví dụ **Bảo Vệ · Chọn Một Tinh Cầu Của Bạn · Đến Đầu Lượt Sau**. Giữ phần xem trước hiện có và ảnh Lv.1/Lv.2.
- **Trong trận** hiển thị `Nộ hiện có / giá chiêu`, số lượt hồi riêng nếu có, lý do nút đang khóa và huy hiệu trạng thái trên người hoặc ô. Dùng nhãn kèm biểu tượng để màu sắc chỉ hỗ trợ nhận biết. Khi tác dụng xảy ra, ghi kết quả định lượng vào VFX hoặc nhật ký, ví dụ **Chặn Bẫy Độc**, **Giảm 3.750 phí xây** hoặc **Ô 14 còn Lv.1**.
- **Admin** giữ dữ liệu nhân vật và Tarot đang có. Các giá trị cân bằng và mô tả lấy cùng một nguồn sử dụng bởi máy chủ và giao diện. Giữ `id`, `effect_type`, đường dẫn ảnh và dữ liệu cấp. Cập nhật tên và mô tả của những lá thay đổi bằng migration có kiểm tra ID và loại hiệu ứng. Áp dụng cấu hình mới cho ván khởi tạo sau khi triển khai.
- **Màn kết quả** ưu tiên tối đa hai bước ngoặt từ sự kiện thật, chẳng hạn tiền thuê tránh được hoặc ô nối chuỗi bị hạ cấp. Nếu chưa ghi đủ dữ liệu cho một pha, giữ bảng kết quả hiện có.

## 6. Trình tự triển khai

| Đợt | Hạng mục | Điểm dừng để kiểm tra |
|---|---|---|
| **1. Luật và mô tả** | Bổ sung metadata vai trò và mô tả chung, đổi tên Tarot #12. Chuẩn hóa nguồn hiển thị Nộ, hiệu lực và hồi. Hiện tầm xúc xắc và giá thanh lý trước xác nhận. | Người chơi đọc được chính xác thẻ làm gì, vào lúc nào và tác động vào đâu. Dữ liệu cũ vẫn chọn được đủ 16 lá. |
| **2. Cân bằng Tarot** | Sửa sáu lá có thay đổi tác dụng lớn **#1, #3, #5, #7, #8, #9** bằng handler đang có. Sau đó chuẩn hóa tung thêm, hiệu lực phòng thủ và thứ tự thanh toán theo bảng. | Test thẻ đơn và tổ hợp. Mọi nhịp của lần tung cuối vẫn hoàn tất trước xét điểm. |
| **3. Hoàn thiện Nộ và đối sách** | Chỉnh trần các kỹ năng kinh tế, xử lý Kiên Định và Khiên Valkyrie. Nối ba nội tại điều kiện vào hook sự kiện tự động đang có. Đủ lý do khóa hoặc trạng thái hết hiệu lực trên HUD. | Chơi được bốn bộ gợi ý. Mỗi bộ có một tình huống mạnh và một tình huống bị khắc chế có thể tái hiện. |
| **4. Chơi thử và chốt số** | Đo Solo **36 lần tung** trước, dùng **24 lần tung** để kiểm nhịp của ván ngắn, rồi thử **2v2**. Đổi bên đi trước trong các cặp thử. | Biết ván thường kéo dài bao lâu, chiêu Nộ xuất hiện mấy lần và có lá nào được chọn chỉ vì hiệu quả hơn hẳn. Chỉnh số trước khi mở thêm lá hoặc chế độ. |

Các điểm sửa chính trong code hiện tại gồm `src/server/socket/gameplaySkills.socket.js`, `src/server/game/characterSkillEngine.js`, `src/server/game/tarotEngine.js`, `src/server/game/strategyTarotEffects.js`, `src/server/game/turnSettlementEngine.js`, các handler xử lý ô, kinh tế và bộ hiển thị Tarot. Dùng handler, mã hiệu ứng và payload hiện có khi có thể. Giữ quyền quyết định mục tiêu, tiền và lượt ở máy chủ.

## 7. Nghiệm thu

- Dùng đủ **10 chiêu Nộ và 16 Tarot** qua luồng chơi thông thường. Kiểm riêng các khóa do sai lượt, hết Nộ, thẻ đang hồi, mục tiêu đã mất và đồng đội.
- Kiểm **Công An** khóa đúng một lượt của mục tiêu, cả ở lượt có tung thêm. Kiểm hiệu lực khi hết thời gian mà chưa kích hoạt.
- Kiểm **Giải Tỏa** vào Lv.1, Lv.2 và ô được bảo vệ. Kiểm **Hoán Đổi** cùng cấp, khác cấp, trùng ô và Team 2v2.
- Kiểm **không trừ hai lần** khi gửi lại yêu cầu, gặp hết giờ, bán Tinh Cầu để trả nợ hoặc mất mạng rồi vào lại. Đồng bộ lại HUD từ trạng thái máy chủ.
- Kiểm một ván hết hạn ngay lúc đang trả lời câu hỏi, giải quyết mua hoặc trả nợ. Bộ đếm lên đúng mốc, kết quả trả về một lần và cả bàn thấy cùng số liệu.
- Ghi thời lượng ván, lợi thế người đi trước, số lần dùng Nộ, tần suất chọn thẻ và mức thay đổi tài sản mỗi lần kích hoạt. Mốc thiết kế để thử là **Solo khoảng 10–15 phút** và mỗi người có khoảng **1–3 cơ hội dùng Nộ** trong ván đầy đủ. Đây là mục tiêu đo, thời lượng thực phụ thuộc lượng tung thêm, thời gian quyết định và kết thúc sớm.
