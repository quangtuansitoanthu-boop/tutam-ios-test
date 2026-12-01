# Ăn Chay Thanh Tịnh

Cập nhật ngày 12/11/2026. Mục tiêu giai đoạn 1 là 100 món. Hiện có JSON 50 món, kiểu dữ liệu, file migration và repository. Màn hình, thuật toán và đồng bộ đang ở giai đoạn kế hoạch.

## Giai đoạn 1 — Dùng ngoại tuyến

Giao diện kế thừa chế độ sáng/tối của app. Sau bộ chọn số người, hiện nguyên liệu trước các thẻ bữa. Trong công thức, hiện nguyên liệu trước cách nấu. Mọi lượng trong danh sách và trong từng bước tham chiếu cùng dữ liệu khẩu phần. Thời gian nấu và các chỉ dẫn không theo số người giữ theo công thức, trừ khi nguồn có hướng dẫn riêng.

- Trong **Đồng Hành Tu Tập**, sau **Tiếp tục công phu** khi thẻ này xuất hiện, mở **Ăn Chay Thanh Tịnh** tại /tu-tap/an-chay.
- **Hôm nay** mở mặc định, hiển thị nguyên liệu tổng hợp và ba bữa gợi ý. Checklist đi chợ chỉ nằm trong tab Lịch tuần & Đi chợ. Dùng lịch âm hiện có để hiện nhãn Mùng Một hoặc Ngày Rằm.
- **Lịch tuần & Đi chợ** cho xem bảy ngày, chọn phạm vi ngày/tuần và đánh dấu nguyên liệu đã mua. Lịch bảy ngày theo bản đã tải từ máy chủ. Checklist ghi rõ đang tính cho ngày đã chọn hay cả tuần. Khi đổi khẩu phần hoặc thực đơn, giữ dấu đã mua cho mục có định lượng không đổi và bỏ dấu ở mục có định lượng thay đổi.
- **Menu món** có tìm kiếm tiếng Việt có dấu hoặc không dấu và lọc theo sáu nhóm dưới đây. Công thức mở trong dialog dùng lại hành vi Back/Escape và trả focus của app.
- Khẩu phần mặc định 2 người, từ 1 đến 12. Các công thức, thực đơn, bộ chọn và checklist dùng được với khách và tài khoản. Lưu khẩu phần, lựa chọn thực đơn và checklist cục bộ theo thiết bị. Giao diện cần i18n Việt/Anh, nội dung công thức tiếng Việt ở giai đoạn này.
- Cả web, Android và iOS tải thực đơn từ máy chủ. Sau lần tải thành công, dữ liệu nằm trên thiết bị và dùng được khi mất mạng. Từ 18:00 Chủ nhật giờ Việt Nam, app đang mở tự tải lịch tuần sau. Thiết bị mở app sau thời điểm này sẽ kiểm tra khi trở lại. Tải thành công diễn ra im lặng. Khi lỗi, hiện “Không cập nhật được dữ liệu từ máy chủ. Vui lòng kết nối mạng.”
- Mỗi tuần tải thành công dùng một HTTP GET và một lượt đọc R2, với 0 D1, 0 SQL và 0 dòng D1 đọc/ghi. Dữ liệu đã lưu, tra món và checklist dùng 0 request dữ liệu. Thiết bị mới mở tối Chủ nhật có thể cần tải cả tuần hiện tại và tuần sau.

## Chuẩn nội dung

- Chốt ID, nhóm, khẩu phần gốc và vai trò món chính/món kèm. Tách nguyên liệu, lượng, đơn vị và ghi chú; giữ gia vị tùy khẩu vị ở dạng định tính. Chỉ cộng lượng tương thích và giữ riêng lượng không quy đổi được.
- Lưu nguồn và cách đối chiếu theo món. Kiểm tra nguyên liệu trong từng bước, tên gọi khác của ngũ vị tân và thành phần của gia vị chế biến. Tiêu chuẩn thuần chay và loại ngũ vị tân áp dụng cho toàn danh mục.
- Mỗi bữa có món đủ vai trò. Máy chủ xác định ba món mỗi ngày theo lịch Việt Nam bằng ID ổn định. Thiết bị dùng lịch đã tải theo tuần. Ghi số dinh dưỡng theo một phần và cách tính. Hiển thị “thực đơn gợi ý”. Để lại các ngưỡng cũ ngoài tiêu chí phát hành tới khi xác minh dữ liệu và cách tính.

## Danh mục 50 món ban đầu

Danh mục đối chiếu với JSON hiện có. Tên và mô tả dưới đây là bản nháp biên tập, cần duyệt từng món trước khi hiển thị.

### 1. Nhóm Món Luộc, Hấp Dân Dã & Bổ Dưỡng (7 món)
1. **Rau muống luộc chấm tương bần gừng non (dish_41):** Nước luộc vắt chanh làm canh thanh mát giải nhiệt.
2. **Khoai lang mật hấp mè rang (dish_42):** Bổ tỳ vị, nhuận tràng, ngọt bùi tự nhiên.
3. **Khoai sọ hấp chấm muối vừng mè đen (dish_43):** Bở tơi dẻo quánh, giàu canxi, chấm muối vừng thơm nức.
4. **Bắp nếp luộc lá dứa hạt sen (dish_44):** Thơm ngát hương lá dứa, thanh nhiệt mát thận.
5. **Đậu bắp luộc chấm chao ớt gừng (dish_45):** Giòn ngọt, bảo vệ niêm mạc dạ dày và bôi trơn khớp xương.
6. **Bầu luộc chấm kho quẹt chay nấm hương (dish_27):** Bầu ngọt mát chấm kho quẹt tiêu sọ.
7. **Đậu hũ hấp lá sen gừng tươi (dish_25):** Thanh lọc cơ thể, hương sen dịu ngọt.

### 2. Nhóm Bún, Phở, Mì, Hủ tiếu (9 món)
8. **Bún riêu cua chay đậu hũ cà chua (dish_33):** Sữa đậu nành kết tủa me chua tạo riêu béo mịn.
9. **Bún bò Huế chay (dish_16):** Nước dùng lê táo, chả quế chay, nấm đùi gà, sả cây đập dập.
10. **Bún chả giò chay rau sống chua ngọt (dish_34):** Chả giò nấm khoai môn giòn rụm, đậu phộng rang.
11. **Bún xào chay tam sắc (dish_02):** Nấm rơm, bắp cải, cà rốt xào dầu mè ngò rí.
12. **Phở chay nấm hương hồi quế (dish_09):** Nước dùng hồi quế hoa hồi thảo quả, nấm hương tươi.
13. **Phở trộn chua ngọt nấm áp chảo (dish_35):** Nấm đùi gà áp chảo sốt tương gừng, ngò gai giòn mát.
14. **Hủ tiếu chay rau củ thanh ngọt (dish_03):** Nước dùng củ cải mướp hương ngọt tự nhiên.
15. **Miến xào nấm đông cô ngò rí (dish_06):** Miến dong xào nấm đông cô, cà rốt, tiêu thơm.
16. **Nui xào rau củ sốt cà chua tươi (dish_10):** Nui mềm, sốt cà chua tươi đậm đà.

### 3. Nhóm Cơm, Xôi & Món Kho/Xào Hao Cơm (14 món)
17. **Cơm tấm sườn non chay chả hấp (dish_31):** Gạo tấm thơm, sườn chiên sả, chả hấp đậu hũ mộc nhĩ.
18. **Cơm gạo lứt rong biển hạt sen (dish_32):** Gạo lứt đỏ ninh mềm bùi, rong biển mè đen.
19. **Cơm chiên hoàng bào hạt sen hạt điều (dish_14):** Cơm nghệ vàng ươm, hạt sen bở mềm.
20. **Xôi hạt sen dừa nạo (dish_08):** Nếp cái hoa vàng hạt sen thơm dẻo, rắc mè rang.
21. **Đậu hũ chiên sả ớt giòn rụm (dish_49):** Vàng giòn, sả thơm nức mũi, hao cơm bậc nhất.
22. **Đậu hũ sốt cà chua nấm rơm (dish_11):** Sốt cà chua sánh đỏ, ngò rí tiêu thơm.
23. **Nấm bào ngư kho tiêu sả gừng (dish_13):** Kho quéo đậm đà, cay ấm nồng nàn.
24. **Cà tím nướng sốt tương mè sả (dish_17):** Cà tím xém cạnh thơm ngọt bùi.
25. **Đậu hũ kho nấm đông cô hạt sen (dish_18):** Kho nước dừa tươi thấm vị ngọt lành.
26. **Khổ qua kho nước dừa tiêu xanh (dish_20):** Khổ qua kho mềm nước dừa xiêm, tiêu xanh cay dịu.
27. **Mít non kho tương hột cốt dừa (dish_21):** Mít non bùi bùi quyện tương hột Bến Tre.
28. **Rau củ kho quẹt chay cơm cháy giòn rụm (dish_39):** Nấm hạt lựu kho tiêu xanh chấm rau củ cơm cháy.
29. **Bầu xào gừng tươi rắc tiêu thơm (dish_46):** Bầu non xào gừng sợi trong veo ngọt nước.
30. **Mướp hương xào nấm rơm ngò gai (dish_47):** Hương thơm nức mũi, ngọt lành thanh mát.

### 4. Nhóm Bánh mì & Món Bữa Sáng (4 món)
31. **Bánh mì nấm sốt mè đen (dish_04):** Giòn rụm, sốt mè đen béo bùi, đồ chua dưa leo.
32. **Bánh mì bì chay thính gạo dưa chua (dish_36):** Bì thính gạo rang vàng thơm, bún tàu đậu hũ.
33. **Bánh mì xíu mại nấm sốt cà ri thơm (dish_37):** Xíu mại đậu hũ nấm hương đun sốt cà ri đỏ sánh.
34. **Bánh ướt cuộn nấm chả lụa chay (dish_07):** Bánh ướt cuốn nấm mèo xào chả lụa chay.

### 5. Nhóm Cháo & Súp Dưỡng Sinh (6 món)
35. **Cháo đậu xanh hạt sen (dish_01):** Ninh nhừ gạo tẻ đậu xanh, hạt sen tươi an thần.
36. **Súp bắp đậu hũ non hạt sen (dish_05):** Hạt bắp ngọt, đậu hũ hạt lựu sánh mượt.
37. **Cháo yến mạch củ mài nấm rơm (dish_29):** Bổ tỳ vị, nhẹ bụng, ấm người.
38. **Cháo nấm tràm hạt kê bổ huyết (dish_38):** Hạt kê vàng bổ dưỡng, gừng sợi ấm bụng.
39. **Canh bí đỏ đậu phộng cốt dừa (dish_19):** Bí đỏ dẻo ngọt, đậu phộng béo bùi.
40. **Cà ri rau củ nước cốt dừa chấm bánh mì (dish_40):** Khoai lang khoai môn hầm nước cốt dừa thơm lừng.

### 6. Nhóm Canh Thanh Đạm Giải Nhiệt (10 món)
41. **Canh mồng tơi nấu mướp hương thanh mát (dish_48):** Canh quốc dân mùa hè, nhuận tràng mát gan.
42. **Canh bí đao nấu gừng non thanh nhiệt (dish_50):** Bí xanh nấu gừng tiêu độc giải nhiệt.
43. **Canh chua chay dọc mùng đậu hũ (dish_12):** Nước dùng me chua dứa ngọt, dọc mùng giòn xốp.
44. **Canh rau ngót nấu nấm rơm (dish_15):** Rau ngót vườn ngọt lịm tự nhiên.
45. **Canh rong biển đậu hũ non hạt sen (dish_22):** Rong biển nấu hạt sen, đậu hũ non thanh mát.
46. **Canh củ sen hầm táo đỏ nấm hương (dish_23):** Củ sen giòn ngọt, vị ngọt nhẹ từ táo đỏ.
47. **Canh cải bẹ xanh nấu gừng non (dish_26):** Cải bẹ giòn cay nhẹ, gừng ấm tỳ vị.
48. **Gỏi ngó sen tai nấm tuyết chua ngọt (dish_24):** Ngó sen giòn sần sật, nấm tuyết chua ngọt.
49. **Salad đậu gà sốt mè rang (dish_28):** Đậu gà bở mềm rưới sốt mè rang béo ngậy.
50. **Nấm đùi gà áp chảo sốt tương gừng (dish_30):** Khía vảy rồng áp chảo sốt tương gừng thơm ngát.

---


## 50 món bổ sung dự kiến

Các tên dưới đây là danh sách biên tập. Khi hoàn thiện từng món, đối chiếu bài công thức cụ thể và ghi nguồn cùng các điều chỉnh để phù hợp tiêu chuẩn thuần chay, không ngũ vị tân. Điểm bắt đầu để tra nguồn gồm [Món Ngon Mỗi Ngày](https://monngonmoingay.com/an-chay/) và [Điện Máy Xanh](https://www.dienmayxanh.com/vao-bep/50-mon-canh-chay-de-lam-thanh-dam-du-duong-chat-cho-bua-com-23656).

### Luộc và hấp

51. Chả đậu hũ hấp nấm mèo
52. Nấm đùi gà hấp cải xanh
53. Nấm đùi gà hấp tía tô
54. Đông cô hấp nhân đậu hũ
55. Đậu hũ nhồi nấm bào ngư hấp
56. Rong biển cuộn đậu hũ hấp
57. Cải bẹ xanh cuốn củ hủ dừa
58. Cà tím hấp sốt tương gừng

### Bún, phở và mì

59. Bánh canh chay nấm rơm
60. Mì Quảng xào chay
61. Bún nước lèo chay
62. Mì nưa trộn rau củ
63. Hủ tiếu nam vang chay
64. Bún măng chay
65. Bún gạo xào đậu hũ
66. Mì xào nấm trà

### Cơm, xôi và món kho, xào

67. Cơm gạo lứt bí đỏ hấp
68. Cơm gạo lứt trộn rau củ
69. Xôi đậu xanh
70. Xôi lá dứa hạt sen nước cốt dừa
71. Khổ qua kho nấm
72. Đậu hũ kho gừng
73. Đậu hũ xào lăn
74. Tàu hũ ky rim nấm
75. Nấm mỡ khìa nước dừa
76. Bông cải xào nước tương
77. Nấm xào bí ngòi
78. Rau củ kho nước dừa

### Bánh mì và món bữa sáng

79. Bánh mì nấm áp chảo
80. Bánh mì chả đậu hũ hấp
81. Bánh mì pa-tê đậu đỏ
82. Bánh bao chay nhân rau củ
83. Bánh giò chay nhân nấm
84. Bánh đúc nóng chay

### Cháo và súp

85. Cháo đậu xanh khoai tây
86. Cháo hạt sen bạch quả
87. Súp bát trân chay
88. Súp gạo lứt rong tóc tiên
89. Cháo bí đỏ đậu đỏ
90. Súp khoai tây nấm

### Canh và món kèm

91. Canh măng chua nấm đậu hũ
92. Canh chua bông so đũa chay
93. Canh khoai mỡ nấm đùi gà
94. Canh chân nấm táo đỏ
95. Canh bạch quả bí đỏ
96. Canh cải thảo đậu hũ non
97. Canh bầu nấu nấm
98. Gỏi xoài chay
99. Nộm hoa chuối đậu hũ
100. Gỏi đu đủ cà rốt chay

## Mẫu biên tập hướng dẫn nấu

Với cháo đậu xanh hạt sen, mô tả rõ cách vo gạo, sơ chế đậu và hạt sen, hạ lửa khi sôi, ninh tới khi hạt nở mềm rồi nêm muối hạt. Có thể thêm bước tùy chọn sau khi vo gạo. Để gạo ráo, rang trên chảo ở lửa nhỏ vừa và đảo đều tới khi hạt vàng nhạt rồi mới nấu. Đối chiếu riêng khẩu phần và lượng nước của món cháo trước khi chốt dữ liệu. [Bệnh viện Nguyễn Tri Phương, phần cháo đậu xanh hạt sen](https://bvnguyentriphuong.com.vn/dinh-duong/cach-nau-chao-dau-xanh-cho-be) · [Điện Máy Xanh, mẹo rang gạo](https://www.dienmayxanh.com/vao-bep/2-cach-nau-chao-trang-bang-noi-com-dien-va-bep-gas-ngon-don-09965).

## Giai đoạn 2 — Đồng bộ tài khoản và chuỗi ngày

Chốt hành vi ghi nhận ăn chay và quy tắc tính ngày trước khi thêm nút ghi nhận. Thiết kế API, đồng bộ offline, dữ liệu theo tài khoản và ngân sách D1 riêng. Xem chi tiết trong [kế hoạch triển khai](../superpowers/plans/2026-11-12-an-chay-thanh-tinh.md).



