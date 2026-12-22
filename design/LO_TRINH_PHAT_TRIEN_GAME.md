# Lộ trình phát triển Cờ Tỷ Phú — Đấu Trường Trí Tuệ

**Định vị đề xuất:** Cờ tỷ phú đối kháng với ván ngắn, có pha lật kèo và có thể rủ bạn vào chơi ngay. Tinh cầu tạo thế trận, Tarot và kỹ năng tạo lựa chọn, còn câu hỏi có thể cứu người chơi khỏi một lượt tưởng như đã thua.

Tài liệu này là danh sách ý tưởng để triển khai dần. Các con số như thời lượng ván, số lượt và độ dài mùa là điểm bắt đầu để thử với người chơi.

## 1. Thứ tự ưu tiên

| Đợt | Tính năng | Điều muốn chứng minh |
| --- | --- | --- |
| 1 | Đấu Nhanh 1v1, hướng dẫn trong ván, Đấu lại | Người mới vào ván nhanh, hiểu mình vừa thắng hay thua vì đâu và muốn chơi thêm. |
| 2 | Khoảnh khắc lật kèo, Thế Cờ Hôm Nay | Người chơi có chuyện để kể sau trận và có thể mở game khi bạn bè chưa online. |
| 3 | Cúp Bạn Bè, thử nghiệm 2v2 cuối tuần | Người chơi tự mời nhau và quay lại theo nhóm. |
| 4 | Bộ ngoại hình đầu tiên, ví dụ Băng Lam | Người chơi muốn mua một bộ vì thích diện mạo và thực sự trang bị sau khi mua. |
| 5 | Mùa Đấu Hạng thử nghiệm, Thông thạo nhân vật, Sổ Hành Trình | Chơi lâu dài có mục tiêu và kết quả xếp hạng đủ đáng tin để người chơi theo đuổi. |

## 2. Đấu Nhanh 1v1

**Lời hứa với người chơi:** Có khoảng mười phút rảnh vẫn kịp đánh một ván có mở đầu, cao trào và kết quả.

### Luật bản đầu

- Dùng bản đồ, tinh cầu, xúc xắc, Tarot và kỹ năng đang có. Vào ván với cùng vốn khởi điểm, cùng giới hạn số lá Tarot và cùng luật tính tiền thuê.
- Thử mục tiêu **8–12 phút**. Bắt đầu với khoảng **8 lượt mỗi người**, hoàn tất đủ lượt của cả hai trước khi tính điểm. Phá sản kết thúc ván sớm. Máy chủ đếm lượt và xử lý tình huống hết lượt khi người chơi đang trả tiền thuê hoặc trả lời câu hỏi.
- Nếu cả hai còn trụ, thử tính **tiền mặt + giá trị thanh lý tinh cầu**. Khi bằng điểm, so tiền mặt, rồi chấp nhận hòa nếu vẫn bằng. Bán đất đúng mức thanh lý phải giữ nguyên tổng điểm quy đổi. Mua đất ngay lượt cuối tạo chi phí và cơ hội chiến thuật, thay vì tự động làm điểm tăng theo toàn bộ giá mua.
- Giữ đồng hồ lượt dễ đọc. Khi mất kết nối ngắn, cho người chơi trở lại đúng ván. Nếu phải có bot tiếp quản, hiển thị rõ thời điểm tiếp quản. Giai đoạn đầu có thể dùng bot trong luồng tập chơi để hàng chờ thật tập trung vào đối thủ thật.
- Một nút **Chơi ngay** ở sảnh dẫn vào hàng chờ chính. Trong ván đầu, giải thích ở đúng khoảnh khắc: đầu lượt nhắc bấm xúc xắc, trước ô thuê đắt gợi ý xem Tarot, khi thiếu tiền cho thấy có thể bán tinh cầu. Mỗi lời nhắc cần ngắn và có thể bỏ qua.

### Một tình huống đáng nhớ

Đối thủ đã gom hai tinh cầu ngay trước mặt bạn. Bạn có thể tiêu Tarot để giảm tiền thuê hoặc để dành cho lượt chốt điểm. Nếu mạo hiểm và trụ được, lá bài đó có thể cứu lượt cuối. Nếu thất bại, màn kết quả chỉ ra ô thu tiền thuê quyết định để bạn biết mình còn lựa chọn nào.

### Cách triển khai từng bước

1. Tạo bộ luật riêng cho Đấu Nhanh và cho phép bật bằng cấu hình thử nghiệm. Các ván hiện tại vẫn dùng bộ luật của chế độ tương ứng.
2. Thêm màn ghép trận và trình bày số lượt còn lại, cách tính tổng tài sản quy đổi và lý do kết thúc.
3. Chạy các tình huống cần kiểm tra: phá sản, hòa điểm, lượt cuối đang treo hộp thoại, mất mạng rồi quay lại, người đi trước mua đất vào cuối ván.
4. Theo dõi thời gian vào ván, thời lượng trung vị và nhóm ván dài nhất. Đọc lại các ván kéo dài và các pha người chơi bỏ giữa trận trước khi sửa đồng hồ.

**Xong bản đầu khi:** Một người mới có thể tự vào ván, chơi đến kết quả và giải thích được điều kiện thắng. Hai phía nhận cùng kết quả từ máy chủ.

### Bản thử trong dự án

- Từ sảnh, vào **Đấu Trường Trí Tuệ → Đấu Nhanh 1v1 → Tìm đối thủ** để ghép hai tài khoản thật. Hai bên có 100K tiền trong ván, tối đa hai lá Tarot, và tám lượt tiêu chuẩn mỗi bên. Mỗi lượt tiêu chuẩn cho tối đa một lần tung thêm. Phá sản hoặc đầu hàng kết thúc sớm.
- Khi hết lượt, máy chủ tính 60% giá trị đầu tư cho mỗi tinh cầu còn giữ, cộng tiền mặt và dùng tiền mặt làm tiêu chí phụ. Bằng cả hai thì hòa. Ván thử chưa trao Ecoin, EXP hay điểm hạng.
- Màn kết quả hiển thị lý do kết thúc, bảng điểm, tối đa hai tình huống thực sự xảy ra và nút Đấu lại. Hai bên có một phút để đồng ý. Mất kết nối hoặc rời màn kết quả đóng lời mời.
- Cấu hình `QUICK_DUEL_ENABLED=0` tắt Đấu Nhanh. Đặt `QUICK_DUEL_ENABLED=1` để bật thử trong môi trường production. Môi trường phát triển mặc định bật. Máy chủ ghi thời gian chờ và thời lượng ván thử vào log nhóm MATCH.
- Cần đo thời lượng và thử luồng kết nối lại bằng hai thiết bị trước khi mở rộng đợt thử. Chưa áp dụng các chỉ số của ván thường làm số liệu nền nếu chưa đo.

## 3. Đấu lại và Khoảnh Khắc Lật Kèo

Hai tính năng này nằm cùng màn kết quả. Một bên giúp người chơi hiểu điều vừa xảy ra, bên còn lại cho họ cơ hội phục thù ngay.

| Hạng mục | Bản đầu | Sau khi có người dùng |
| --- | --- | --- |
| **Đấu lại** | Bấm **Đấu lại** gửi lời mời cho đối thủ. Nếu cả hai đồng ý, tạo ván mới và giữ cấu hình chế độ. Nếu bên kia rời hoặc từ chối, hiện **Tìm trận mới**. | Cho cả nhóm ở lại phòng 2v2, đổi phe hoặc luân phiên đấu. |
| **Khoảnh khắc lật kèo** | Sau trận hiện tối đa hai tình huống từ sự kiện máy chủ xác nhận. Ví dụ **“Còn 4K, bán 2 tinh cầu để trả hết 30K tiền thuê”** hoặc **“Đáp đúng ở ô Thầy Giáo, đủ vốn giữ lại tinh cầu cuối”**. | Tạo ảnh kết quả có nhân vật, cánh, số lượt, tình huống và mã thử thách để người chơi tự chọn chia sẻ. |

- Với Tarot, chỉ hiển thị con số giải cứu nếu hệ thống biết khoản thuê gốc và khoản thực trả. Nếu chỉ biết lá bài được dùng, mô tả hành động đã xảy ra.
- Trao thưởng và ghi nhận kết quả một lần theo mã trận. Khi người chơi lặp lại với cùng đối thủ, theo dõi dấu hiệu farm nhiệm vụ trước khi cho các trận này tính vào xếp hạng.
- Đo tỷ lệ bấm **Đấu lại**, tỷ lệ lời mời được chấp nhận và số ván tiếp theo thực sự bắt đầu. Tách lượt mở ảnh khỏi lượt mở game từ ảnh được chia sẻ.

**Xong bản đầu khi:** Người chơi có thể xong ván rồi vào ván kế tiếp từ một màn hình. Rời game hoặc mất mạng giữa lúc chờ đồng ý không làm kẹt phòng.

## 4. Thế Cờ Hôm Nay

### Bản đối kháng online

- Vào **Đấu Trường Trí Tuệ → Thế Cờ Hôm Nay**, chọn cược 5.000, 20.000 hoặc 50.000 Ecoin. Hai tài khoản chọn cùng mức để gặp nhau. Nút trong phòng chờ cũng mở chế độ này.
- Bản đồ rừng dùng chung 18 ô vuông cho Xây Ẩn và Đoán Phá. Hai người tự đổ xúc xắc trên đường đi riêng tư, đặt tự động tinh cầu LV2 tại ô dừng khi còn suất và có thể dời nhà trên ô đã đi qua. Mỗi người có cùng ba suất.
- Khi cả hai về đích, đồng hồ chốt nhà chạy đủ 60 giây. Pha Đoán Phá mới hiện danh tính đối thủ và số tinh cầu còn lại. Khi thoát giữa trận, mở lại nút Thế Cờ Hôm Nay để chơi tiếp. Thắng nhận tổng hai khoản cược, hòa hoàn cược từng bên.
- Dữ liệu, kỷ lục và API của bản giải thế cờ dưới đây được lưu riêng. Kiểm thử chế độ online bằng `node scripts/test-forest-duel.mjs`.

**Lời hứa:** Mở game giờ nào cũng có một thế cờ ngắn để thử. Bạn và bạn bè giải cùng bài, rồi so cách xử lý.

### Ba bài có thể làm đầu tiên

| Tên bài | Tình huống | Mục tiêu phụ để chơi lại |
| --- | --- | --- |
| **4K trước cửa phá sản** | Còn 4K, chạm ô thuê 30K, có ba tinh cầu đủ để bán theo nhiều tổ hợp. Trụ qua hai lượt. | Giữ được tinh cầu có tiền thuê cao nhất, hoặc còn nhiều tiền mặt nhất sau hai lượt. |
| **Tấm vé qua Băng Thành** | Ba ô trước mặt đều nguy hiểm. Có một lá Tarot phòng thủ và hai lượt để đến vùng an toàn. | Qua được mà vẫn giữ lá Tarot, hoặc kết thúc với ít tiền thuê phải trả nhất. |
| **Lần chốt của Thầy Giáo** | Ngân sách chỉ đủ giữ một phương án. Câu hỏi và thời điểm dùng kỹ năng tạo hai đường sống. | Hoàn thành với ít thao tác nhất. Khi bài có câu hỏi, công khai chung một bộ câu hỏi và dùng tiêu chí phụ rõ ràng. |

### Luật và cách vận hành

- Mỗi ngày mở một bài lúc **00:00 giờ Việt Nam**. Một bài dùng chung trạng thái xuất phát, bộ bài và chuỗi xúc xắc. Máy chủ áp dụng cùng lượt xúc xắc cho cùng thứ tự tung. Nếu một hành động cho phép tung thêm, thể hiện rõ việc nó tiêu thụ số tiếp theo.
- Cho thử lại miễn phí. Ghi nhận mốc hoàn thành đầu tiên và kỷ lục tốt nhất của ngày. Thưởng nhẹ như kinh nghiệm mùa hoặc vật phẩm hồ sơ theo mốc. Người chơi có thể gửi mã bài và kết quả cho bạn mà không công khai đáp án.
- Làm **7 bài sẵn** cho tuần mở thử. Bản đầu dùng một cấu hình cho mỗi bài với bản đồ, vị trí, vốn, tài sản, Tarot, thứ tự xúc xắc, mục tiêu và thời gian mở. Lưu phiên bản để người chơi đang giải tiếp tục dùng đúng đề nếu có chỉnh sửa.
- Đặt một lối vào ở sảnh và một lối từ phòng chờ. Người chơi có thể mở thế cờ khi đang rảnh rồi trở lại sảnh sau khi xong.

**Theo dõi:** Lượt mở, hoàn thành trong lần đầu, chơi lại để cải thiện, và tỷ lệ người đã giải ở ngày trước quay lại giải ngày tiếp theo. Nếu nhiều người bỏ ở cùng một bước, kiểm tra lời giải thích và luật trước khi tăng thưởng.

**Xong bản đầu khi:** Hai tài khoản chơi cùng một bài nhận cùng các điều kiện đã công bố, kết quả cập nhật ổn định và thưởng hoàn thành không thể nhận hai lần.

### Bản thử trong dự án

- Mở **Đấu Trường Trí Tuệ → Thế Cờ Hôm Nay** hoặc bấm cùng nút trong phòng chờ. Thế cờ được trình bày trong một hộp riêng với vị trí, tiền mặt, tinh cầu và số lượt. Người trong phòng vẫn vào trận khi chủ phòng bắt đầu.
- Bảy đề xoay theo ngày Việt Nam từ 11/12/2026. Mỗi lượt chơi lưu phiên bản đề, thứ tự xúc xắc, trạng thái và kỷ lục trên máy chủ. Chơi lại miễn phí và chỉ lần hoàn thành đầu tiên của mỗi tài khoản trong mỗi ngày nhận 10 EXP.
- Có thể sao chép mã đề và kết quả hoàn thành. Mã cố định theo ngày và đề, còn đáp án và các lượt xúc xắc chưa đến vẫn ở máy chủ.

## 5. Cúp Bạn Bè cuối tuần

**Lời hứa:** Có một buổi hẹn ngắn để chơi cùng nhóm và có kết quả chung mang về.

- Chọn một khung giờ cuối tuần sau khi quan sát lúc nhiều người online, ví dụ **20:00 thứ Bảy**. Dùng phòng riêng và mã mời đang có. Thông báo giờ và luật rõ trên sảnh.
- Đợt đầu, thử **2v2 theo nhóm bốn người**. Nếu người tham gia ít, cho nhóm tự hẹn và mở phòng trong cửa sổ sự kiện. Thử hai ván đổi phía, tính số ván thắng; hòa thì chung hạng hoặc chơi ván quyết định nếu cả nhóm còn thời gian.
- Cú hích riêng cho 2v2: có một mục tiêu chung như giữ được ba tinh cầu đến hết mốc lượt. Phiên bản đầu có thể chỉ ghi nhận mục tiêu ở màn kết quả. Sau đó thử những quyết định phối hợp rõ ràng như một lượt hỗ trợ đồng đội trả tiền thuê, nếu luật đồng đội hiện tại phù hợp.
- Dùng danh hiệu tuần, khung đội hoặc ảnh tổng kết làm phần thưởng. Người thắng khoe thành tích, người thua vẫn có thể rủ đấu lại. Có thể thử **Thế Cờ Đồng Đội** vào một cuối tuần khác để đổi không khí.

**Theo dõi:** Bao nhiêu mã được dùng để vào phòng, bao nhiêu phòng đủ bốn người, số nhóm chơi hết và số nhóm hẹn lại tuần sau.

**Xong bản đầu khi:** Từ mã mời đến lúc đủ người và vào trận đều có trạng thái dễ hiểu. Chủ phòng có thể rời hoặc đổi người trước khi bắt đầu mà không làm hỏng lịch hẹn của nhóm.

## 6. Bộ ngoại hình bán trực tiếp

**Lời hứa:** Người chơi biết món mình sắp mua trông thế nào trên nhân vật của họ, ở đúng những nơi bạn bè sẽ nhìn thấy.

### Bộ đầu tiên: Băng Lam

| Thành phần | Nơi nhìn thấy | Ưu tiên |
| --- | --- | --- |
| **Cánh Băng Lam** | Xem trước trong Cửa hàng, trên nhân vật trong hồ sơ, phòng chờ và bàn đấu. | Dùng bộ cánh hiện có nếu phù hợp. Đảm bảo dáng cánh rõ khi thu nhỏ và khi đổi hướng. |
| **Dấu chân kết tinh** | Hiện thoáng dưới chân khi nhân vật chạy. | Dùng số lượng hiệu ứng nhỏ, tránh che ô và dòng tiền. Làm sau khi mẫu cánh chạy ổn trong trận. |
| **Khung hồ sơ Băng Thành** | Hồ sơ bản thân, hồ sơ bạn bè và màn kết quả nếu bố cục phù hợp. | Tạo một điểm dễ nhận ra ở kích thước nhỏ. |

- Bán trực tiếp với giá hiển thị trước. Có lựa chọn mua món lẻ và mua trọn bộ. Nếu người chơi đã sở hữu một món, hiển thị cách tính phần còn lại để họ biết mình nhận gì.
- Cho xem **Đứng / Chạy** trên nhân vật đang trang bị. Màn preview cần cho thấy rõ cánh hướng nào, hiệu ứng xuất hiện ở đâu và bộ hoàn chỉnh trông thế nào.
- Các món trong bộ dùng cho ngoại hình. Đấu Hạng dùng chung chuẩn sức mạnh. Ưu đãi VIP có thể áp dụng vào giảm giá trang trí hoặc phần thưởng ngoài trận nếu quy tắc được công bố rõ.
- Mở bán một bộ trước rồi đọc số liệu **xem trước → mua → trang bị → xuất hiện trong ván**. Nhiều người xem mà ít mua thì tìm hiểu mẫu, giá và bước thanh toán. Mua nhiều mà ít trang bị thì kiểm tra giao diện Túi đồ và trải nghiệm qua các màn.

**Xong bản đầu khi:** Người chơi hiểu trọn gói gồm gì, nhìn được trước khi mua, trang bị được sau giao dịch và thấy đúng trên thiết bị khác khi đăng nhập lại. Giao dịch đã xác nhận vẫn chỉ cấp một lần quyền sở hữu.

## 7. Đấu Hạng và Thông Thạo Nhân Vật

Hai loại tiến độ phục vụ hai mục tiêu riêng. **Đấu Hạng** đo năng lực đối kháng. **Thông Thạo** ghi nhận cách một người chơi sử dụng nhân vật yêu thích.

### Mùa Đấu Hạng thử nghiệm

- Dùng luật Đấu Nhanh đã cho kết quả ổn định. Nếu chưa đủ người để chạy hai hàng chờ song song, mở Đấu Hạng trong khung giờ rõ ràng trước.
- Thử chuẩn hóa cấp Tarot và tập lựa chọn nhân vật/thẻ dùng trong xếp hạng. Hiển thị luật này trước khi ghép ván. Sao hoặc điểm hạng chỉ thay đổi từ kết quả máy chủ xác nhận, có lý do cộng trừ rõ ở cuối trận.
- Cho xem lịch sử vài ván gần nhất, tiến độ tới bậc tiếp theo và cách kết mùa. Thưởng cuối mùa bằng huy hiệu, khung, hiệu ứng hoặc danh hiệu có thể trưng bày.
- Xác định trước cách tính rời trận, mất kết nối ngắn, bot tiếp quản, đấu lại liên tục và trận kết thúc bất thường. Dùng log máy chủ để xem các trường hợp gây tranh cãi.

### Thông Thạo Nhân Vật

- Mỗi nhân vật có 2–3 loại thành tích bám theo cơ chế thực sự của bộ kỹ năng, chẳng hạn **né tiền thuê thành công**, **dùng kỹ năng rồi giữ được tinh cầu**, hoặc **hỗ trợ đồng đội sống qua lượt** khi 2v2 có hành động tương ứng.
- Màn kết quả hiển thị một hành động vừa được ghi nhận, số tiến độ và mốc tiếp theo. Mốc thưởng có thể là emote, danh hiệu theo nhân vật hoặc hiệu ứng giới thiệu lúc vào phòng.
- Kiểm tra các nhiệm vụ có khuyến khích phá cách chơi của đồng đội không. Ví dụ, dùng kỹ năng vô ích nhiều lần sẽ không được tính bằng một lần dùng có tác dụng.

**Xong bản đầu khi:** Người chơi hiểu vì sao điểm hạng và thông thạo thay đổi. Cùng một sự kiện trả về sau reconnect không làm tăng tiến độ hai lần.

## 8. Sổ Hành Trình 4 tuần

**Chủ đề thử nghiệm: Bão Tuyết Băng Thành.** Tận dụng bản đồ tuyết, Cánh Băng Lam và bài thử thách đi qua cụm ô thuê cao để các hoạt động trong tháng có chung câu chuyện.

| Tuần | Hoạt động nổi bật | Nhiệm vụ gợi ý |
| --- | --- | --- |
| 1 | **Mở cổng Băng Thành** | Hoàn thành hai ván hoặc giải **Tấm vé qua Băng Thành**. |
| 2 | **Tuần lễ Tarot** | Dùng Tarot giúp giảm khoản phải trả hoặc cứu được một lượt nguy hiểm, theo sự kiện game ghi nhận. |
| 3 | **Cúp Bạn Bè** | Hoàn thành một ván cùng bạn. Có nhiệm vụ solo tương đương để người chơi tự chọn. |
| 4 | **Chốt sổ Băng Thành** | Chơi lại một thế cờ nổi bật, cải thiện kỷ lục hoặc hoàn thành các nhiệm vụ tuần còn mở. |

- Có nhánh miễn phí với vài mốc ngoại hình và nhánh trả phí với vệt di chuyển, khung động, emote hoặc biến thể màu. Công bố bảng thưởng và đường tiến độ trước khi mua.
- Nhiệm vụ tuần có thể làm bù trong thời gian còn lại của mùa. Khi vào muộn hoặc mua nhánh trả phí sau vài tuần, người chơi được xem những mốc đã đủ điều kiện nhận.
- Hiện tăng tiến độ ở màn kết quả. Thử thay nhiệm vụ đăng nhập mỗi ngày bằng các mục tiêu một hoặc hai ván có thể đạt tự nhiên.
- Làm một mùa có lượng nội dung vừa sức đội vận hành. Tận dụng lại mẫu thế cờ, khoảnh khắc cuối trận và Cúp Bạn Bè. Mỗi tuần thêm một thay đổi nhỏ có thể nhìn thấy.

**Xong bản đầu khi:** Có thể mở và đóng mùa bằng cấu hình, hiển thị mốc đúng theo giờ Việt Nam, giữ nguyên phần thưởng đã nhận khi người chơi kết nối lại, và kiểm tra được tổng thời gian cần để đạt mốc cuối.

## 9. Triển khai từng đợt và quyết định đầu tư tiếp

| Dữ liệu | Cách đọc | Quyết định sau khi đo |
| --- | --- | --- |
| **Từ mở game đến lượt đầu** | Xem riêng thời gian tải tài nguyên, chờ ghép và chờ người chơi sẵn sàng. | Ưu tiên đoạn mất nhiều thời gian nhất. Đo cả trên điện thoại cấu hình thấp. |
| **Hoàn thành ván đầu và chơi ván hai** | Tính theo nhóm tài khoản mới trong cùng một đợt, tách người chơi với bot ra khỏi PvP. | Nếu bỏ sớm, xem bước gây vướng. Nếu chơi hết mà ít đánh tiếp, xem độ dài ván, mức độ rõ của quyết định và nút Đấu lại. |
| **Quay lại ngày 1 và ngày 7** | Tỷ lệ tài khoản mới chơi lại ở ngày tương ứng, cùng một quy ước ngày theo giờ Việt Nam. Đọc theo nguồn người chơi và phiên bản. | So với số liệu nền của chính game trước khi tăng ngân sách quảng bá. |
| **Bạn bè tham gia** | Theo dõi từ gửi mã đến vào phòng, đủ người, bắt đầu và hoàn thành. | Chỉ mở thêm hàng chờ 2v2 thường trực khi có đủ nhóm ở nhiều khung giờ. |
| **Xem, mua và dùng ngoại hình** | Xem tỷ lệ ở từng bước và tỷ lệ trang bị sau mua. Theo dõi khiếu nại giao dịch, hoàn tiền và các lỗi công nhận sở hữu. | Mở rộng bộ sưu tập và Sổ Hành Trình nếu người chơi tiếp tục dùng đồ đã mua trong các ván sau. |

**Cách đầu tư:** Chia tiền và thời gian thành các đợt có mục tiêu cụ thể. Đợt đầu chi cho nhịp chơi, ghép trận, kết nối lại và đọc kết quả. Đợt kế tiếp chi cho nội dung hàng ngày và công cụ cấu hình sự kiện. Dành ngân sách mỹ thuật lớn hơn khi một bộ bán thử chứng minh có người muốn mua và sử dụng. Nếu cần trình bày với người góp vốn, dùng video ván thật, biểu đồ quay lại theo nhóm người chơi và số liệu mua lẫn sử dụng ngoại hình.

## 10. Các điểm bắt đầu trong dự án

| Feature | Nơi đọc trước khi làm |
| --- | --- |
| Luật ván, kết thúc, bot và kết nối lại | [turnSettlementEngine.js](../src/server/game/turnSettlementEngine.js), [botTurnRunner.js](../src/server/game/botTurnRunner.js), [BoardSocketController.js](../src/scenes/board/BoardSocketController.js) |
| Phòng, mời bạn và Cúp cuối tuần | [RoomScene.js](../src/scenes/RoomScene.js), [lobbyRoom.socket.js](../src/server/socket/lobbyRoom.socket.js), [room.service.js](../src/server/services/room.service.js) |
| Khoảnh khắc và kết quả | [matchResultOverlay.js](../src/utils/matchResultOverlay.js), [BoardMapAndDice.js](../src/scenes/board/BoardMapAndDice.js) |
| Xếp hạng và mùa | [ranking.service.js](../src/server/services/ranking.service.js), [RatingScene.js](../src/scenes/RatingScene.js), [tarotEngine.js](../src/server/game/tarotEngine.js) |
| Ngoại hình và mua hàng | [ShopScene.js](../src/scenes/ShopScene.js), [BagScene.js](../src/scenes/BagScene.js), [shop.routes.js](../src/server/routes/shop.routes.js), [wingAnimation.js](../src/utils/wingAnimation.js) |

### Checklist mở đợt 1

- [ ] Ghi lại thời gian vào ván, thời lượng và tỷ lệ hoàn thành của game hiện tại để có số liệu nền.
- [ ] Chốt luật thử cho Đấu Nhanh 1v1 và dựng một cấu hình riêng.
- [ ] Thêm **Chơi ngay** ở sảnh, số lượt còn lại trong trận và **Đấu lại** ở màn kết quả.
- [ ] Mời một nhóm nhỏ gồm người mới và người chơi cũ. Cho họ tự chơi, rồi ghi lại chỗ họ dừng hoặc hỏi.
- [ ] Chọn 1–2 vấn đề ảnh hưởng nhiều nhất, sửa và đo lại trước khi mở đợt tiếp theo.
- [ ] Chuẩn bị ba thế cờ mẫu để mở thử sau đợt 1.

### Tham khảo thiết kế

- [Sổ Sứ Mệnh Liên Quân](https://lienquan.garena.vn/tag/so-su-menh/) để tham khảo cách chia nhiệm vụ ngày, tuần và tiến độ mùa.
- [Nhiệm vụ và tiến độ sau ván của Free Fire](https://ff.garena.com/en-pk/article/915/) và [Guild Wars](https://ff.garena.com/en-pk/article/1274/) để tham khảo cách kết nối mục tiêu cá nhân với lịch chơi theo nhóm.
