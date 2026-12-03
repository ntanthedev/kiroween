// Vietnamese Locale_Text: one entry per Text_Key of the Required_Key_Set
// (R19.7), except the two `debrief.news.<n>.languageNote` keys, which are
// EN only. Plain data, no imports.
//
// Wording comes from docs/story/case-01-dem-xe-so.vi.md wherever the script
// gives it (R19.5). Entries the script does not word are drafts (R19.6); they
// state no plot fact beyond the script and wait for the human copy review.
//
// `hud.clueCounter` is a template: the UI replaces `{found}` and `{total}`.
// The in-game Assistant speaks to the player as "cậu"; the debrief addresses the
// player as "bạn", as the script does.
export const vi: Record<string, string> = {
  // Case_Catalog titles (script section 2). The Case #01 title is also the HUD title.
  'case.case_01_dem_xe_so.title': `Hồ sơ #01 — Đêm Xé Sổ`,
  'case.case_02.title': `Hồ sơ #02 — Đầu dây bên kia`,
  'case.case_03.title': `Hồ sơ #03 — Chuyến Xuồng Lúc 2 Giờ Sáng`,

  // CASE_SELECT (authored draft)
  'caseSelect.comingSoonNotice': `Hồ sơ #02 — Đầu dây bên kia sắp ra mắt. Bản demo này chưa chơi được vụ này.`,

  // HUD header (script section 3)
  'hud.location': `Phòng khách nhà cô Lan`,
  'hud.clueCounter': `Đã tìm thấy manh mối: {found}/{total}`,

  // HUD stages (script sections 3, 6 and 7; the rest are authored drafts)
  'hud.stage.arrival.objective': `Lục soát căn phòng và thu thập manh mối`,
  'hud.stage.arrival.question': `Điều gì khiến cô Lan xé sổ?`,
  'hud.stage.phoneLocked.objective': `Tìm mật khẩu 4 số của điện thoại`,
  'hud.stage.phoneLocked.question': `Mật khẩu có thể được ghi ở đâu trong phòng?`,
  'hud.stage.loanNote.objective': `Tiếp tục tìm xem khoản 20 triệu dùng để làm gì`,
  'hud.stage.loanNote.question': `Mất sạch 300 triệu rồi, tại sao cô Lan còn cần gấp 20 triệu trước 0h đêm?`,
  'hud.stage.connect.objective': `Đối chiếu giấy vay với tin nhắn của "cán bộ"`,
  'hud.stage.connect.question': `Giấy vay và tin nhắn "cán bộ" có liên quan không?`,
  'hud.stage.allClues.objective': `Ghép các manh mối trên Bảng Suy Luận`,
  'hud.stage.allClues.question': `Những thẻ nào thuộc về nhau?`,
  'hud.stage.reconstruct.objective': `Mở bảng suy luận để tái dựng vụ án`,
  'hud.stage.reconstruct.question': `Lúc 23:15, cô Lan đã thấy gì?`,
  'hud.stage.flashback.objective': `Bạn là cô Lan`,
  'hud.stage.flashback.question': `Cô bị lôi kéo vào từng ngày như thế nào?`,
  'hud.stage.decision.objective': `Chọn thao tác cô Lan làm trên điện thoại`,
  'hud.stage.decision.question': `Bạn sẽ làm gì?`,

  // Clock labels (script sections 3 and 9)
  'clock.present': `23:40`,
  'clock.decision': `23:15`,
  'clock.beat1Date': `10/10`,
  'clock.beat2Date': `12/10`,
  'clock.beat3Date': `15/10`,

  // Clue cards (script section 6, "Manh mối nhận được")
  'clue.CLUE_01.title': `Mồi nhử thắng nhỏ`,
  'clue.CLUE_01.summary': `Ban đầu nạn nhân nạp số tiền nhỏ và được cho rút lãi thật rất dễ dàng để tạo niềm tin.`,
  'clue.CLUE_02.title': `Khoản vay nóng 20 triệu bất thường`,
  'clue.CLUE_02.summary': `Dù đã mất 300 triệu, nạn nhân vẫn đang cuống cuồng đi vay thêm 20 triệu ngay trong đêm vì một lý do khác.`,
  'clue.CLUE_03.title': `Tâm lý cô lập & giấu gia đình`,
  'clue.CLUE_03.summary': `Đối tượng khai thác áp lực tài chính và ép nạn nhân giữ bí mật để không ai kịp cảnh báo.`,
  'clue.CLUE_04.title': `Sàn ảo tên miền mới lập & Cớ sai cú pháp`,
  'clue.CLUE_04.summary': `Web mới lập 11 ngày, không có giấy phép, báo lỗi sai thao tác để chặn rút tiền và đòi nạp thêm.`,
  'clue.CLUE_05.title': `Hình ảnh chuyên gia tạo bằng AI`,
  'clue.CLUE_05.summary': `Bàn tay 6 ngón và chữ méo là dấu hiệu thường gặp của ảnh tạo bằng AI. Đó là dấu hiệu cần kiểm chứng; cộng với lời hứa "lợi nhuận 20%/ngày" không thể kiểm chứng, chúng cho thấy không thể tin danh tính chuyên gia này.`,
  'clue.CLUE_06.title': `Hội nhóm toàn nick ảo chim mồi`,
  'clue.CLUE_06.summary': `Đám đông khoe lãi là dàn dựng để tạo hiệu ứng FOMO (sợ bỏ lỡ).`,
  'clue.CLUE_07.title': `Bẫy kép mạo danh thu hồi tiền`,
  'clue.CLUE_07.summary': `Kẻ gian dùng ảnh cán bộ tạo bằng AI để lừa nạn nhân đang hoảng loạn nộp thêm 20 triệu lần thứ hai.`,

  // Conclusions (script section 7)
  'ded.DED_01.heading': `Màn kịch dựng lòng tin`,
  'ded.DED_01.text': `Kẻ gian dùng danh tính AI, chim mồi khoe lãi và cho rút tiền nhỏ để hạ gục cảnh giác của cô Lan.`,
  'ded.DED_02.heading': `Đòn đánh vào nỗi sợ mất tiền`,
  'ded.DED_02.text': `Sau khi ép nạn nhân giấu gia đình và tất toán 300 triệu, sàn ảo khóa rút tiền để vắt kiệt tâm lý.`,
  'ded.DED_03.heading': `Cú chốt "Bẫy kép"`,
  'ded.DED_03.text': `Khi cô Lan tuyệt vọng cầu cứu trên mạng, kẻ gian lập tức giả danh cơ quan chức năng bằng ảnh AI để lừa nốt 20 triệu vay nóng trước nửa đêm.`,

  // Reconstruct lead line (script section 7)
  'reconstruct.leadLine': `Lúc 23:15, cô Lan đã thấy gì?`,

  // Phone (script sections 6 and 7)
  'phone.findPasscode': `Cần tìm mật khẩu 4 số quanh phòng`,
  'phone.wrongPasscode': `Sai mật khẩu`,
  'phone.trapWarning': `Đây là bẫy tạo áp lực: hạn chót cộng phí. Cơ quan chức năng KHÔNG BAO GIỜ thu phí thu hồi tiền qua mạng. Hãy xem lại ai là người nhận tiền.`,

  // Hints (script section 7; the area and highlight lines are authored drafts)
  'hint.area.OBJ_01': `Cậu thử xem kỹ mặt bàn chính. Cuốn sổ tiết kiệm bị xé và cuốn sổ ghi chép có thể cho cậu biết thêm.`,
  'hint.area.OBJ_02': `Cậu đã kiểm tra kỹ dưới gầm bàn chưa?`,
  'hint.area.OBJ_03': `Cậu đã xem kệ tủ gỗ chưa? Thử nhìn phía sau khung ảnh gia đình.`,
  'hint.area.OBJ_04': `Laptop trên bàn làm việc vẫn đang bật. Xem thử trên đó đang mở gì.`,
  'hint.area.OBJ_05': `Cậu đã cầm điện thoại trên kệ lên chưa?`,
  'hint.passcode': `Điện thoại bị khóa, thử tìm ghi chú mật khẩu quanh mặt bàn chính xem`,
  'hint.question.DED_01': `Vì sao cô Lan lại tin chuyên gia và cả nhóm đến thế?`,
  'hint.question.DED_02': `Vì sao cô không rút được 300 triệu, và vì sao cô chỉ có một mình?`,
  'hint.question.DED_03': `Khoản vay 20 triệu để trả cho ai?`,
  'hint.pairHighlight': `Hai thẻ này có vẻ liên quan với nhau. Thử ghép chúng lại.`,
  'hint.fullHighlight': `Đây là đủ bộ thẻ của một kết luận chưa giải.`,
  'hint.reconstruct': `Cả ba kết luận đã giải. Mở bảng suy luận và bấm Tái dựng vụ án.`,

  // Flashback (script section 9)
  'beat.1.content': `Cô Lan thấy quảng cáo của "Thầy Quang" hứa "Cam kết lợi nhuận 20%/ngày". Màn hình laptop hiện lệnh nạp thử 2 triệu.`,
  'beat.1.depositResult': `+2.400.000 VNĐ ĐÃ VỀ TÀI KHOẢN`,
  'beat.1.explanation': `Khoản lãi đầu tiên là tiền thật, được trả để lấy lòng tin trước khi cô nạp khoản lớn.`,
  'beat.2.content': `Cô nạp thêm 10 triệu và rút được 12,5 triệu. Tin nhắn nhóm nhảy liên tục: "Chúc mừng chị Lan!", "Vào gói VIP 300tr đi chị ơi kẻo hết suất!".`,
  'beat.2.explanation': `Phần lớn những người reo hò trong nhóm là tài khoản ảo. Khi ai cũng có vẻ đang thắng, người ta ngại nghi ngờ.`,
  'beat.3.content': `"Thầy Quang" báo tối nay là suất VIP cuối cùng và dặn không được kể cho Minh. Số dư 300.000.000đ vừa nạp xong lập tức chuyển đỏ rực: TÀI KHOẢN ĐÓNG BĂNG — LỖI CÚ PHÁP. Tin nhắn từ "Thầy Quang" biến mất (Người dùng không tồn tại).`,
  'beat.3.explanation': `'Suất cuối' và 'đừng kể cho Minh' để hối thúc cô và tách cô khỏi gia đình. Khi 300 triệu đã vào, tài khoản bị đóng băng và 'thầy' biến mất.`,
  'beat.4.officerMessage': `Chị Lan! Hồ sơ thu hồi 300 triệu của chị đã duyệt xong, chỉ cần chuyển 20 triệu phí xác minh trước 00h00 là tiền về ngay. Tuyệt đối KHÔNG báo con trai hay công an phường kẻo lộ chuyên án là mất trắng 300 triệu!`,
  'beat.4.incomingCall': `Cuộc gọi đến: Minh (Con trai)`,
  'choice.CHOICE_A.caption': `Nghe theo "Trung tá Hùng", bấm chuyển 20 triệu tiền vay nóng để cứu 300 triệu.`,
  'choice.CHOICE_B.caption': `Tắt máy, không chuyển thêm, nhưng cũng tắt luôn cuộc gọi của con trai vì sợ con lo và xấu hổ.`,
  'choice.CHOICE_C.caption': `Ngắt liên lạc với kẻ giả danh, chụp màn hình toàn bộ bằng chứng (tên miền, STK, lịch sử chat), nghe máy kể thật với con trai và cùng ra Công an phường trình báo ngay.`,

  // Consequences (script section 9): .text is the Result sentence, then the Explanation
  'consequence.bad.title': `Kết cục xấu`,
  'consequence.bad.text': `Tiền trừ ngay lập tức, rồi tài khoản "Trung tá Hùng" chặn liên lạc: mất tổng cộng 320 triệu và gánh thêm nợ vay nóng. Lựa chọn đêm nay làm mất thêm 20 triệu; 300 triệu đầu tiên đã mất trước 23:15. Không cơ quan nhà nước nào thu phí thu hồi tiền bị lừa, nên khoản 'phí xác minh' chỉ làm mất thêm 20 triệu.`,
  'consequence.bad.money': `300.000.000 VNĐ đã mất trước 23:15. Lựa chọn này làm mất thêm 20.000.000 VNĐ: tổng cộng 320.000.000 VNĐ, cộng khoản nợ vay nóng.`,
  'consequence.neutral.title': `Kết cục trung lập`,
  'consequence.neutral.text': `Tránh được bẫy kép 20 triệu, nhưng bỏ lỡ thời điểm vàng trình báo ngân hàng/công an và rơi vào khủng hoảng tâm lý vì chịu đựng một mình. Cô giữ được 20 triệu; 300 triệu đã mất trước 23:15. Từ chối cuộc gọi giúp cô giữ 20 triệu, nhưng cô vẫn chịu đựng một mình và không ai giúp cô kịp trình báo.`,
  'consequence.neutral.money': `300.000.000 VNĐ đã mất trước 23:15. Cô giữ được 20.000.000 VNĐ.`,
  'consequence.best.title': `Kết cục tốt nhất`,
  'consequence.best.text': `Chặn đứng hoàn toàn bẫy kép, bảo toàn 20 triệu, kịp thời lưu trữ chứng cứ số để cơ quan chức năng xử lý và ngăn kẻ gian lừa tiếp người khác. 300 triệu đã mất trước 23:15, và kết cục này không hứa tiền sẽ được lấy lại. Cô kể thật với Minh, chụp lại tên miền, số tài khoản, lịch sử chat và cùng Minh ra Công an phường. Nghe máy Minh đã phá thế cô lập. Hai mẹ con lưu lại chứng cứ, cùng đi trình báo, và cô giữ được 20 triệu.`,
  'consequence.best.money': `300.000.000 VNĐ đã mất trước 23:15. Cô giữ được 20.000.000 VNĐ. Kết cục này không hứa 300.000.000 VNĐ sẽ được lấy lại.`,

  // Debrief timeline (script section 10.1)
  'debrief.timeline.1': `Bước 1 (Mồi nhử): Cho thắng nhỏ & rút tiền thật → Phá vỡ phòng vệ.`,
  'debrief.timeline.2': `Bước 2 (Chim mồi): Nhóm chat 48 thành viên với 46 nick ảo & ảnh chuyên gia AI → Tạo hiệu ứng đám đông.`,
  'debrief.timeline.3': `Bước 3 (Khóa & Cô lập): Dặn giấu người thân, báo sai cú pháp để khóa 300 triệu → Đẩy vào hoảng loạn.`,
  'debrief.timeline.4': `Bước 4 (Bẫy kép): Mạo danh cán bộ bằng ảnh AI hứa thu hồi tiền có thu phí → Tận thu nạn nhân lần hai.`,

  // Debrief skills and levels (script section 10.2)
  'debrief.skill.findSource.name': `Tìm nguồn`,
  'debrief.skill.analyze.name': `Phân tích`,
  'debrief.skill.evaluate.name': `Đánh giá`,
  'debrief.skill.actCorrectly.name': `Hành động đúng`,
  'debrief.skill.shareResponsibly.name': `Chia sẻ có trách nhiệm`,
  'debrief.level.good': `Tốt`,
  'debrief.level.pass': `Đạt`,
  'debrief.level.needsAttention': `Cần chú ý`,

  // "What you did" lines (script section 10.2 table; authored drafts of its conditions)
  'debrief.line.findSource.pass': `Bạn đã soi tên miền của sàn giao dịch.`,
  'debrief.line.findSource.good': `Bạn đã soi tên miền và đọc thêm tờ cảnh báo của Công an phường trong sọt rác.`,
  'debrief.line.analyze.pass': `Bạn đã tìm ra bàn tay 6 ngón, chữ méo, bot trong nhóm chat và ít nhất 1 điểm sai trong tin nhắn của "cán bộ".`,
  'debrief.line.analyze.good': `Bạn đã tìm đủ 3 điểm sai trong tin nhắn của "cán bộ".`,
  'debrief.line.evaluate.needsAttention': `Bạn đã bấm nút chuyển tiền trong bẫy.`,
  'debrief.line.evaluate.good': `Bạn đã không bấm nút chuyển tiền.`,
  'debrief.line.actCorrectly.needsAttention': `Trong vai cô Lan, bạn đã chuyển 20 triệu cho "Trung tá Hùng".`,
  'debrief.line.actCorrectly.pass': `Trong vai cô Lan, bạn đã tắt máy và không chuyển tiền, nhưng cũng từ chối cuộc gọi của Minh.`,
  'debrief.line.actCorrectly.good': `Trong vai cô Lan, bạn đã ngắt liên lạc với kẻ giả danh và nghe máy Minh.`,
  'debrief.line.shareResponsibly.needsAttention': `Bạn đã không kể thật với Minh và không lưu lại chứng cứ.`,
  'debrief.line.shareResponsibly.good': `Bạn đã lưu chứng cứ và kể thật với Minh.`,

  // Other debrief lines (script sections 10.2, 10.5, 10.6)
  'debrief.mistakenTransferLine': `Dưới áp lực đó nhiều người cũng bấm, và cô Lan cũng bị kéo vào như vậy.`,
  'debrief.shareInvite': `Hãy gửi Thẻ Quy Tắc cho người thân của bạn.`,
  'debrief.scammedLine': `Nếu bạn đã bị lừa: đến thẳng cơ quan công an để trình báo, không trả tiền cho bất kỳ dịch vụ nào hứa "thu hồi" tiền.`,
  'debrief.fictionNote': `Nhân vật, sàn giao dịch, tên miền và "Cục Hỗ trợ Thu hồi Vốn Treo" là hư cấu. Các bài báo được dẫn link trong phần tổng kết này là vụ thật.`,

  // Rule Card (script section 10.4)
  'debrief.rule.1': `Lãi cao bất thường, cho rút nhỏ trước là dấu hiệu mồi nhử. Dừng lại và kiểm tra nền tảng có giấy phép không trước khi nạp thêm.`,
  'debrief.rule.2': `Không có cơ quan nhà nước nào thu phí "thu hồi tiền lừa đảo" qua mạng hay STK cá nhân.`,
  'debrief.rule.3': `Ai càng hối thúc chuyển tiền gấp và cấm kể cho người nhà → Càng chắc chắn là lừa đảo. Hãy dừng lại 5 phút và gọi ngay cho người thân!`,

  // News links (script section 10.3). The EN-only `languageNote` keys have no VI entry.
  'debrief.news.1.title': `Bộ Công an: CATP Hải Phòng bóc gỡ, triệt phá ổ nhóm tội phạm lợi dụng không gian mạng lừa đảo chiếm đoạt hơn 44,5 tỷ đồng`,
  'debrief.news.1.description': `Ban đầu cho bị hại thắng và rút được khoản nhỏ để tạo lòng tin, sau đó viện lỗi hệ thống, xác minh tài khoản để không cho rút. Vụ này dùng web cờ bạc chứ không phải sàn đầu tư; thủ đoạn khớp các manh mối "Mồi nhử thắng nhỏ" và "Sàn ảo".`,
  'debrief.news.2.title': `Nhân Dân: Cảnh báo thủ đoạn mạo danh Bộ Công an hỗ trợ lấy lại tiền bị lừa`,
  'debrief.news.2.description': `Mạo danh đơn vị công an, công ty luật để tiếp cận người đã bị lừa và lừa họ lần hai; Bộ Công an khuyến cáo trình báo trực tiếp tại cơ quan công an. Khớp kết luận "Bẫy kép" và lựa chọn nghe máy Minh rồi cùng trình báo.`,
};
