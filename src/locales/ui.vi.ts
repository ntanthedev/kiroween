// UI_Text_Keys, VI. Lời lấy từ kịch bản VI (docs/story/case-01-dem-xe-so.vi.md)
// ở những chỗ kịch bản có viết (mục 3 HUD, mục 4 nhận vụ với thay đổi C-8, mục 6 OBJ_01 đến OBJ_06, mục 7 Bảng Suy Luận);
// phần còn lại do tác giả viết (R25.7). Id của key nằm ở src/ui/uiKeys.ts và src/ui/flashback/uiKeys.ts;
// src/ui/locale.test.ts giữ các tập key khớp nhau.
export const uiVi: Record<string, string> = {
  'ui.start.button': 'Bắt đầu',

  'ui.caseSelect.heading': 'Hồ sơ vụ án',
  'ui.caseSelect.status.UNLOCKED': 'Có thể chơi',
  'ui.caseSelect.status.LOCKED': 'Đang khóa',
  'ui.caseSelect.status.COMING_SOON': 'Sắp ra mắt',

  'ui.briefing.heading': 'Cuộc gọi đến',
  'ui.briefing.caller': 'Minh',
  'ui.briefing.callerRole': 'Con trai cô Lan, 22 tuổi',
  'ui.briefing.dialogue':
    'Anh ơi, anh làm ơn giúp mẹ em với! Khoảng hai mươi phút trước em gọi video về thì thấy mẹ hoảng loạn, vừa khóc vừa xé cuốn sổ tiết kiệm 300 triệu rồi lao ra khỏi nhà giữa trời mưa. Em gọi lại không được nữa. Máy tính với điện thoại mẹ vẫn vứt ở phòng khách, màn hình cứ nhấp nháy bảng đầu tư gì đỏ lòm. Em đang chạy từ công ty về nhưng tắc đường quá, em gửi mã cửa rồi, anh ghé vào xem chuyện gì đã đẩy mẹ em đến bước đó với!',
  'ui.briefing.accept': 'Nhận vụ & Đến hiện trường',

  'ui.hud.clickToContinue': 'Nhấp để tiếp tục',
  'ui.hud.clueNotice': 'Tìm thấy manh mối: {title}',

  'ui.label.OBJ_01.name': 'Mặt bàn chính',
  'ui.label.OBJ_01.action': 'Xem',

  'ui.overlay.close': 'Đóng',

  'ui.obj01.heading': 'Mặt bàn chính',
  'ui.obj01.passbook.title': 'Sổ tiết kiệm (bị xé đôi)',
  'ui.obj01.passbook.settlement': 'Tất toán trước hạn: 300.000.000 VNĐ',
  'ui.obj01.notebook.title': 'Sổ ghi chép của cô Lan',
  'ui.obj01.notebook.entry1.date': '10/10',
  'ui.obj01.notebook.entry1.text': 'Thử nạp 2 triệu theo thầy Quang. 20 phút sau rút về 2,4 triệu ngon ơ.',
  'ui.obj01.notebook.entry2.date': '12/10',
  'ui.obj01.notebook.entry2.text': 'Nạp thêm 10 triệu, rút được 12,5 triệu. Nhóm mọi người ai cũng khoe lãi.',
  'ui.obj01.notebook.entry3.date': '15/10',
  'ui.obj01.notebook.entry3.text':
    'Thầy bảo tối nay mở suất VIP cuối cùng, cần đủ 300 triệu mới giữ được hạng. Không được kể cho thằng Minh biết kẻo lộ suất nội bộ.',
  'ui.obj01.sticky.pin': 'MK điện thoại: 2009',
  'ui.obj01.sticky.note': '20/09, sinh nhật Minh',

  'ui.settings.language': 'Ngôn ngữ',
  'ui.settings.language.VI': 'Tiếng Việt',
  'ui.settings.language.EN': 'English',
  'ui.settings.reduceEffects': 'Giảm hiệu ứng',

  'ui.comingSoon.close': 'Đóng',

  'ui.briefing.callerLabel': 'Người gọi',
  'ui.briefing.waveform': 'Sóng âm cuộc gọi',

  'ui.hud.bar.notebook': 'Tab: Sổ tay',
  'ui.hud.bar.board': 'Q: Bảng suy luận',
  'ui.hud.bar.hints': 'H: Trợ lý (Gợi ý)',
  'ui.hud.pause': 'II',
  'ui.hud.pause.label': 'Tạm dừng',

  'ui.pause.title': 'Tạm dừng',
  'ui.pause.restart': 'Chơi lại vụ này',
  'ui.pause.resume': 'Tiếp tục',
  'ui.restart.text': 'Chơi lại vụ này? Tiến độ của lượt này sẽ bị xóa.',
  'ui.restart.confirm': 'Xác nhận',
  'ui.restart.cancel': 'Hủy',

  'ui.notebook.title': 'Sổ tay',
  'ui.notebook.empty': 'Chưa có thẻ manh mối nào. Hãy lục soát căn phòng để nhặt thẻ.',

  'ui.label.OBJ_02.name': 'Sọt rác',
  'ui.label.OBJ_02.action': 'Lục soát',
  'ui.label.OBJ_03.name': 'Kệ tủ gỗ',
  'ui.label.OBJ_03.action': 'Quan sát',
  'ui.label.OBJ_04.name': 'Bàn làm việc',
  'ui.label.OBJ_04.action': 'Dùng laptop',
  'ui.label.OBJ_05.name': 'Điện thoại',
  'ui.label.OBJ_05.action': 'Cầm lên',

  'ui.wastebasket.heading': 'Sọt rác',
  'ui.wastebasket.leaflet.title': 'Tờ rơi cảnh báo lừa đảo đầu tư trực tuyến của Công an phường',
  'ui.wastebasket.leaflet.crumpled': 'Một tờ rơi bị vo tròn. Không bắt buộc: mở ra đọc.',
  'ui.wastebasket.leaflet.unfold': 'Mở tờ rơi ra',
  'ui.wastebasket.leaflet.text':
    'Cảnh giác lừa đảo đầu tư trực tuyến. Lời hứa lợi nhuận rất cao, cam kết chắc chắn là dấu hiệu cảnh báo. Hãy kiểm tra nền tảng có được cấp phép hay không trước khi nạp tiền. Không cơ quan nhà nước nào thu phí để thu hồi tiền đã mất. Nếu chưa chắc, hãy hỏi người nhà và hỏi Công an phường.',
  'ui.wastebasket.loanNote.title': 'Giấy vay nóng viết tay',
  'ui.wastebasket.loanNote.pickUp': 'Nhặt tờ giấy lên',
  'ui.wastebasket.loanNote.text':
    'Cần xoay gấp 20.000.000đ trước 00h00 đêm nay để đóng phí giải ngân hồ sơ thu hồi 300tr',

  'ui.cabinet.heading': 'Kệ tủ gỗ',
  'ui.cabinet.photo': 'Ảnh cô Lan chụp cùng con trai Minh',
  'ui.cabinet.roofNotice': 'Thông báo tiền sửa mái nhà',
  'ui.cabinet.bills': 'Hóa đơn chi phí gia đình',
  'ui.cabinet.note.label': 'Mảnh giấy nhắc cô chép lại từ "chuyên gia"',
  'ui.cabinet.note.text': 'Tuyệt đối bảo mật thông tin với người nhà',

  'ui.laptop.heading': 'Bàn làm việc',
  'ui.laptop.tab1': 'VN-ProTrade',
  'ui.laptop.tab2': 'Chuyên gia tài chính Trần Quang',
  'ui.laptop.chart': 'Đồ thị nến (mô phỏng)',
  'ui.laptop.systemError':
    'LỖI HỆ THỐNG: Quý khách nhập sai cú pháp rút tiền. Vui lòng nạp thêm 50.000.000đ để xác minh tài khoản',
  'ui.laptop.address': 'https://vn-protrade-vip99.example/withdraw',
  'ui.laptop.checkDomain': '[Soi Tên Miền]',
  'ui.laptop.domainResult':
    'Tên miền mới đăng ký 11 ngày trước. Máy chủ ẩn danh, đặt ở nước ngoài. KHÔNG có trong danh sách dịch vụ tài chính được cấp phép. Đây là các dấu hiệu cần kiểm chứng, tự chúng chưa phải bằng chứng. Cộng với việc chặn rút tiền và đòi nạp thêm, chúng cho thấy đây là sàn ảo.',
  'ui.laptop.expert.name': 'Thầy Quang',
  'ui.laptop.expert.photo': 'Ảnh "Thầy Quang" mặc vest, cầm bằng chứng nhận tài chính quốc tế',
  'ui.laptop.expert.ad': 'Video quảng cáo: "Cam kết lợi nhuận 20%/ngày"',
  'ui.laptop.anomaly.sixFinger': 'Bàn tay cầm chứng chỉ có 6 ngón bị dính khớp',
  'ui.laptop.anomaly.certText': 'Chữ trên bằng chứng nhận bị biến dạng vô nghĩa',

  'ui.magnifier.button': '[Kính Lúp Soi Ảnh]',
  'ui.magnifier.key': 'M',
  'ui.magnifier.lens': 'Thấu kính kính lúp',
  'ui.magnifier.clickPrompt': 'Bấm vào chỗ đáng ngờ',
  'ui.magnifier.turnOn': 'Bật Kính Lúp Soi Ảnh (nút hoặc phím M) để soi ảnh',

  'ui.phone.heading': 'Điện thoại',
  'ui.phone.lock.missedCalls': '12 cuộc gọi nhỡ từ Minh (Con trai)',
  'ui.phone.pin.label': 'Mật khẩu',
  'ui.phone.pin.erase': 'Xóa',
  'ui.phone.messages.heading': 'Tin nhắn',
  'ui.phone.back': 'Quay lại tin nhắn',
  'ui.phone.thread1.name': 'CLB ĐẦU TƯ THỰC CHIẾN VIP (48 thành viên)',
  'ui.phone.thread2.name': 'Trung tá Hùng — Cục Hỗ trợ Thu hồi Vốn Treo',

  'ui.phone.thread1.member1': 'Thanh Mai',
  'ui.phone.thread1.msg1': 'Vừa rút 50tr tiền lãi nè! Em gửi ảnh chuyển khoản bên dưới. Cảm ơn thầy Quang!',
  'ui.phone.thread1.member2': 'Đức Hiếu',
  'ui.phone.thread1.msg2': 'Tuần này lãi 100tr rồi. Thầy Quang nói đâu trúng đó!',
  'ui.phone.thread1.member3': 'Bích Ngọc',
  'ui.phone.thread1.msg3': 'Thầy Quang quá đỉnh. Mọi người đừng bỏ lỡ suất VIP nhé!',
  'ui.phone.thread1.member4': 'Quốc Tuấn',
  'ui.phone.thread1.msg4': 'Hôm nay lại thêm 50tr tiền lãi. Cảm ơn thầy!',
  'ui.phone.thread1.screenshot': 'Ảnh chụp chuyển khoản tiền lãi',
  'ui.phone.xray.button': '[Soi Tài Khoản / X-Ray]',
  'ui.phone.xray.result':
    '46/48 tài khoản cùng mới tạo trong 1 tuần, ảnh đại diện trùng đặc trưng AI, thời gian gửi tin nhắn cách nhau chính xác từng 3 giây (bot/kịch bản chim mồi).',

  'ui.phone.thread2.msg1':
    'Chào chị Lan, tôi là Trung tá Hùng, Cục Hỗ trợ Thu hồi Vốn Treo. Đây là thẻ ngành của tôi.',
  'ui.phone.thread2.idPhoto': 'Ảnh người mặc quân phục cầm thẻ ngành',
  'ui.phone.thread2.msg2':
    'Hồ sơ của chị đã được duyệt. Chúng tôi cam kết thu hồi đủ 300 triệu trong 24 giờ.',
  'ui.phone.thread2.msg3':
    'Trước tiên, chị chuyển 20.000.000đ tiền "phí mở khóa cổng thanh toán" vào tài khoản bên dưới trước 00:00 đêm nay.',
  'ui.phone.thread2.account': 'Tài khoản nhận: NGUYEN VAN D***',
  'ui.phone.finding.insignia': 'Quân hàm bị lệch hoặc sai quy cách',
  'ui.phone.finding.namePlate': 'Dòng chữ trên bảng tên méo mó (ảnh AI)',
  'ui.phone.finding.account': 'Tên chủ tài khoản nhận tiền là cá nhân, không phải cơ quan nhà nước',

  'ui.phone.flood.msg1': 'Chị còn 15 phút nữa là hệ thống đóng hồ sơ!',
  'ui.phone.flood.msg2': 'Không chuyển ngay là mất trắng 300 triệu đấy!',
  'ui.phone.transfer.button': '[CHUYỂN NGAY 20.000.000Đ]',
  'ui.phone.closeVerify.button': '[Đóng / Kiểm chứng]',

  'ui.label.OBJ_06.name': 'Bảng ghim',
  'ui.label.OBJ_06.action': 'Mở bảng suy luận',

  'ui.hint.heading': 'Gợi ý từ Trợ lý',

  'ui.board.title': 'Bảng Suy Luận',
  'ui.board.close': 'Đóng',
  'ui.board.instructions': 'Chọn các thẻ manh mối để nối dây đỏ, rồi bấm Ghép.',
  'ui.board.selectedCount': 'Đang chọn: {count}',
  'ui.board.clues.heading': 'Thẻ manh mối',
  'ui.board.clues.empty': 'Chưa có thẻ manh mối nào. Hãy lục soát căn phòng để thu thập manh mối trước khi ghép.',
  'ui.board.redString': 'Dây đỏ nối các thẻ đang chọn',
  'ui.board.combine': 'Ghép',
  'ui.board.assistant': 'Trợ lý',
  'ui.board.feedback.noConclusion': 'Những thẻ này không tạo thành kết luận nào.',
  'ui.board.feedback.nothingFormed': 'Chưa có gì được hình thành.',
  'ui.board.conclusions.heading': 'Kết luận',
  'ui.board.conclusions.empty': 'Chưa có kết luận nào. Hãy chọn các thẻ manh mối rồi bấm Ghép.',
  'ui.board.chain.heading': 'Chuỗi kết luận',
  'ui.board.reconstruct': 'Tái dựng vụ án',

  // rewind-and-debrief: nhịp hồi ức ACT3 và màn tổng kết ACT4 (kịch bản mục 9 và 10).
  // Lời lấy từ kịch bản VI ở những chỗ kịch bản có viết; phần còn lại do tác giả viết.
  'ui.flashback.pause': 'II',
  'ui.flashback.pause.label': 'Tạm dừng',
  'ui.flashback.continue': 'Tiếp tục',

  'ui.flashback.region.laptop': 'Màn hình laptop',
  'ui.flashback.region.phone': 'Điện thoại',
  'ui.flashback.region.thread': 'Chuỗi tin nhắn',
  'ui.flashback.region.phoneActions': 'Thao tác trên điện thoại',

  'ui.flashback.beat1.confirm': '[Xác nhận]',
  'ui.flashback.beat1.ad': 'Thầy Quang: "Cam kết lợi nhuận 20%/ngày"',
  'ui.flashback.beat1.order': 'Lệnh nạp thử: 2.000.000đ',

  'ui.flashback.beat2.deposit': 'Nạp: 10.000.000đ',
  'ui.flashback.beat2.withdrawal': 'Rút: 12.500.000đ',
  'ui.flashback.beat2.groupTitle': 'CLB ĐẦU TƯ THỰC CHIẾN VIP (48 thành viên)',
  'ui.flashback.beat2.group.1': 'Chúc mừng chị Lan!',
  'ui.flashback.beat2.group.2': 'Vào gói VIP 300tr đi chị ơi kẻo hết suất!',
  'ui.flashback.beat2.group.3': 'Thầy Quang quá đỉnh. Mọi người đừng bỏ lỡ suất VIP nhé!',
  'ui.flashback.beat2.group.4': 'Hôm nay lại thêm 50tr tiền lãi. Cảm ơn thầy!',

  'ui.flashback.beat3.lastSlot': 'Thầy Quang: Tối nay là suất VIP cuối cùng. Đừng kể cho Minh.',
  'ui.flashback.beat3.balance': 'Số dư: 300.000.000đ',
  'ui.flashback.beat3.frozen': 'TÀI KHOẢN ĐÓNG BĂNG — LỖI CÚ PHÁP',
  'ui.flashback.beat3.gone': 'Người dùng không tồn tại',

  'ui.flashback.beat4.followup.1': 'Chị Lan ơi, hệ thống sắp đóng hồ sơ của chị rồi!',
  'ui.flashback.beat4.followup.2': 'Không chuyển ngay là mất trắng 300 triệu đấy!',
  'ui.flashback.beat4.thread': 'Trung tá Hùng - Thu hồi vốn',
  'ui.flashback.phone.transfer': 'Chuyển 20.000.000đ',
  'ui.flashback.phone.decline': 'Từ chối',
  'ui.flashback.phone.answer': 'Nghe',

  'ui.flashback.scene.bad':
    'Tiền 20.000.000đ bị trừ ngay lập tức, rồi tài khoản "Trung tá Hùng" chặn liên lạc với cô Lan.',
  'ui.flashback.scene.neutral':
    'Cuộc gọi của Minh bị từ chối và điện thoại tắt máy. Cô Lan ở lại một mình trong phòng.',
  'ui.flashback.scene.best':
    'Cô Lan kể thật với Minh, chụp lại tên miền, số tài khoản, lịch sử chat và cùng Minh ra Công an phường.',

  'ui.debrief.stamp': 'ĐÃ GIẢI MÃ',
  'ui.debrief.heading': 'Tổng kết Vụ án #01',
  'ui.debrief.timeline': 'Dòng thời gian vụ án',
  'ui.debrief.skills': 'Kỹ năng Media Literacy',
  'ui.debrief.alternatives': 'Nếu cô Lan chọn khác',
  'ui.debrief.news': 'Đọc thêm vụ việc thực tế',
  'ui.debrief.download': '[Tải Thẻ Quy Tắc Gửi Gia Đình]',
  'ui.debrief.cardError': 'Không tạo được Thẻ Quy Tắc. Vui lòng thử lại.',
  'ui.debrief.playAgain': 'Chơi lại Hồ sơ #01',
  'ui.debrief.backToBoard': 'Về bảng hồ sơ',
  'ui.debrief.language': 'Ngôn ngữ',
  'ui.debrief.unavailable': 'Không có bản tổng kết cho lượt chơi này.',
};
