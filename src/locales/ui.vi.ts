// UI_Text_Keys, VI. Lời lấy từ kịch bản VI (docs/story/case-01-dem-xe-so.vi.md)
// ở những chỗ kịch bản có viết (mục 4 nhận vụ với thay đổi C-8, mục 6 OBJ_01);
// phần còn lại do tác giả viết (R25.7). Id của key nằm ở src/ui/uiKeys.ts;
// src/ui/locale.test.ts giữ ba nơi này khớp nhau.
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
};
