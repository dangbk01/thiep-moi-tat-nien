/**
 * ============================================================================
 * CẤU HÌNH NỘI DUNG THIỆP MỜI TIỆC TẤT NIÊN
 * ============================================================================
 * Khi có thông tin chính thức, bạn chỉ cần chỉnh sửa các giá trị bên dưới
 * rồi lưu lại (nếu đã nối GitHub -> Vercel, web sẽ tự động cập nhật sau ~10s).
 *
 * Mẹo gửi thiệp cá nhân hóa:
 * Thêm "?to=Tên Khách Mời" vào cuối link web, ví dụ:
 * https://ten-web-cua-ban.vercel.app/?to=Anh%20Minh
 * ============================================================================
 */

window.INVITATION_CONFIG = {
  // 1. THÔNG TIN ĐƠN VỊ TỔ CHỨC
  organization: "CÔNG TY CỔ PHẦN PHỤC VỤ MẶT ĐẤT SÀI GÒN",
  organizationShort: "SAGS",
  groupName: "NHÓM ABC",
  groupDisplay: "Nhóm ABC",

  // 2. TIÊU ĐỀ & NỘI DUNG BÌA THIỆP (MÀN HÌNH MỞ ĐẦU)
  cover: {
    scriptTitle: "Thư Mời",
    eventTitle: "Tiệc Gặp Mặt Cuối Năm 2026",
    buttonText: "MỞ THIỆP MỜI",
    hintText: "Chạm để mở thiệp & bật hiệu ứng chào mừng",
  },

  // 3. NỘI DUNG THIỆP CHÍNH
  main: {
    badgeText: "YEAR END PARTY 2026",
    scriptHeading: "Trân Trọng Kính Mời",
    eventHeading: "TIỆC GẶP MẶT CUỐI NĂM",
    // {group} sẽ tự động thay bằng groupDisplay (in đậm)
    // {guest} sẽ tự động thay bằng tên khách từ link (?to=...) hoặc giá trị defaultGuest
    defaultGuest: "Quý Anh/Chị và các bạn",
    invitationBody:
      "Nhân dịp khép lại một năm 2026 đầy dấu ấn và đón chào năm mới 2027 rực rỡ, {group} trân trọng kính mời {guest} đến chung vui trong buổi tiệc ấm cúng, thân mật.",
    closingQuote: "Sự hiện diện của {guestShort} là niềm vinh hạnh của {group}!",
    defaultGuestShort: "Quý Anh/Chị",
    footerText: "© 2026 SAGS · NHÓM ABC · HẸN GẶP TẠI NHÀ HÀNG VƯỜN CAU II",
  },

  // 4. THỜI GIAN & ĐẾM NGƯỢC
  eventTime: {
    // Định dạng ISO kèm múi giờ Việt Nam (+07:00) dùng cho đồng hồ đếm ngược & Thêm vào lịch
    // Ví dụ: "2026-12-31T18:00:00+07:00"
    startIso: "2026-12-31T18:00:00+07:00",
    // Thời lượng ước tính (giờ) khi khách bấm "Thêm vào lịch"
    durationHours: 4,
    // Hiển thị trên thẻ Thời gian
    timeDisplay: "18:00",
    dateDisplay: "Thứ Năm, 31/12/2026",
    countdownLabel: "ĐẾM NGƯỢC ĐẾN GIỜ KHAI TIỆC",
    startedMessage: "Buổi tiệc đã chính thức bắt đầu! Hân hạnh đón tiếp!",
  },

  // 5. ĐỊA ĐIỂM & BẢN ĐỒ
  venue: {
    name: "Nhà hàng Vườn Cau II",
    address: "Đường Nguyễn Thái Sơn, Gò Vấp, TP.HCM",
    // Dán link Google Maps chính thức tại đây
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Nh%C3%A0+h%C3%A0ng+V%C6%B0%E1%BB%9Dn+Cau+II+Nguy%E1%BB%85n+Th%C3%A1i+S%C6%A1n+G%C3%B2+V%E1%BA%A5p+TP.HCM",
  },

  // 6. CÁC NÚT CHỨC NĂNG
  buttons: {
    rsvp: "XÁC NHẬN THAM DỰ\n(RSVP)",
    maps: "Xem bản đồ chỉ đường",
    calendar: "Thêm vào lịch",
    share: "Chia sẻ / Sao chép lời mời",
  },

  // 7. CẤU HÌNH FORM XÁC NHẬN THAM DỰ (RSVP)
  rsvp: {
    title: "Xác Nhận Tham Dự",
    subtitle: "Vui lòng điền thông tin để {group} chuẩn bị chu đáo nhất.",
    nameLabel: "HỌ VÀ TÊN",
    namePlaceholder: "Ví dụ: Nguyễn Văn A",
    statusLabel: "TRẠNG THÁI",
    statusOptions: [
      { value: "attending", label: "Sẽ tham dự" },
      { value: "maybe", label: "Chưa chắc chắn" },
      { value: "declined", label: "Rất tiếc không thể tham dự" },
    ],
    guestsLabel: "SỐ NGƯỜI THAM DỰ",
    noteLabel: "LỜI CHÚC / GHI CHÚ",
    notePlaceholder: "Gửi đôi lời chúc mừng năm mới đến {group}...",
    submitText: "GỬI XÁC NHẬN",
    successTitle: "Cảm ơn bạn đã xác nhận!",
    successMessage:
      "Thông tin của bạn đã được ghi nhận. Rất mong được đón tiếp bạn tại buổi tiệc!",
    /**
     * (TÙY CHỌN) URL nhận dữ liệu RSVP tự động (Google Apps Script / Formspree / Webhook).
     * Để trống "" nếu chỉ lưu xác nhận trên thiết bị & cho phép sao chép gửi Zalo/nhóm chat.
     * Khi điền URL, web sẽ gửi JSON POST: { name, status, statusLabel, guests, note, submittedAt }
     */
    endpointUrl: "",
  },

  // 8. NỘI DUNG KHI BẤM "CHIA SẺ / SAO CHÉP LỜI MỜI"
  share: {
    title: "Thư Mời Tiệc Gặp Mặt Cuối Năm 2026 - Nhóm ABC",
    text:
      "Trân trọng kính mời bạn tham dự Tiệc Gặp Mặt Cuối Năm 2026 cùng Nhóm ABC (SAGS)!\n" +
      "Thời gian: 18:00 - Thứ Năm, 31/12/2026\n" +
      "Địa điểm: Nhà hàng Vườn Cau II, Đường Nguyễn Thái Sơn, Gò Vấp, TP.HCM\n" +
      "Xem thiệp mời và xác nhận tham dự tại:",
  },

  // 9. HIỆU ỨNG & ÂM THANH CHÀO MỪNG
  effects: {
    enableParticles: true,
    enableWelcomeConfetti: true,
    enableWelcomeChime: true,
  },
};
