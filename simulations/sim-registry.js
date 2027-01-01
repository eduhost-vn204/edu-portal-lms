/**
 * BỘ ĐIỀU PHỐI VÀ ĐĂNG KÝ MÔ PHỎNG 3D VẬT LÝ — VẬT LÝ XUÂN TRƯỜNG
 * Quản lý tập trung 26 mô hình 3D chuyên sâu của Khóa Chuyên đề Lý thuyết GĐ1 (B1–B6, B9–B15, B21–B28, B31–B35).
 * Lưu ý quy tắc sư phạm: Các bài Tổng ôn (B7, B8, B16, B17, B29, B30, B36, B37) KHÔNG gắn mô hình.
 * Tự động Lazy Loading Three.js, OrbitControls, GSAP, sim-core-3d.js & Memory Lifecycle.
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SimRegistry = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const REGISTRY_MAP = {
    // ══════════════════════════════════════════════════════════
    // CHƯƠNG 1 – VẬT LÝ NHIỆT (6 bài học B1–B6; B7–B8 Tổng ôn tắt)
    // ══════════════════════════════════════════════════════════
    "B1036d251af19": {
      id: "b1_cautrucchat",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "B1036d251af19",
      lessonNum: 1,
      shortTitle: "Cấu trúc chất & Động học phân tử",
      category: "Cấu tạo",
      tags: ["cấu trúc chất", "3 thể", "rắn lỏng khí", "brown", "động học phân tử"],
      title: "MÔ HÌNH 3D: CẤU TRÚC CHẤT & MÔ HÌNH ĐỘNG HỌC PHÂN TỬ",
      scriptUrl: "simulations/sim-b01-thuyet-dhpt.js",
      className: "SimB01ThuyetDHPT",
      mode: "structure",
      formulaTag: "Mô hình Động học phân tử & Cấu trúc 3 thể:",
      conceptText: "1) Các chất được cấu tạo từ các phân tử riêng rẽ; 2) Các phân tử chuyển động hỗn loạn không ngừng; chuyển động này càng nhanh thì nhiệt độ càng cao; 3) Giữa các phân tử có lực tương tác (hút và đẩy).",
      deltaPText: "Chuyển động nhiệt hỗn loạn & Lực liên kết",
      initialForce: "🧊 Thể Rắn (Dao động quanh VTCB)",
      hudStat1: "Nhiệt độ T = 300 K",
      hudStat2: "Trạng thái: Thể Rắn",
      description: "Mô hình 3D Cấu trúc 3 thể Rắn - Lỏng - Khí, lực liên kết phân tử và thí nghiệm chuyển động Brown."
    },
    "B04e20f0ec67d": {
      id: "b2_chuyenthe",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "B04e20f0ec67d",
      lessonNum: 2,
      shortTitle: "Lực liên kết & Sự chuyển thể",
      category: "Hiện tượng",
      tags: ["lực tương tác", "chuyển thể", "nóng chảy", "bay hơi", "thăng hoa"],
      title: "MÔ HÌNH 3D: LỰC TƯƠNG TÁC PHÂN TỬ & SỰ CHUYỂN THỂ",
      scriptUrl: "simulations/sim-b02-chuyenthe.js",
      className: "SimB02ChuyenThe",
      formulaTag: "Lực tương tác & Chuyển thể:",
      formulaCore: "r < r_0: F_{\\text{đẩy}} > F_{\\text{hút}} \\quad ; \\quad r > r_0: F_{\\text{hút}} > F_{\\text{đẩy}}",
      deltaPText: "Khoảng cách r quyết định lực liên kết & Nước chuyển thể (-50°C -> 150°C)",
      initialForce: "📏 r = r₀ (VTCB bền: Hợp lực F = 0)",
      hudStat1: "T = -20°C",
      hudStat2: "Rắn · Lỏng · Khí",
      btnSlowLabel: "Cấp nhiệt",
      btnTempLabel: "Tỏa nhiệt",
      btnHeroLabel: "Dừng lại",
      description: "Khảo sát lực đẩy/hút phân tử theo khoảng cách r và 6 quá trình chuyển thể của nước từ -50°C đến 150°C."
    },
    "Bfb85fde44802": {
      id: "b3_nhietdo_thangdo",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "Bfb85fde44802",
      lessonNum: 3,
      shortTitle: "Nhiệt độ & Thang đo Kelvin - Celsius",
      category: "Đo lường",
      tags: ["nhiệt độ", "kelvin", "celsius", "nhiệt kế", "0 K", "độ không tuyệt đối"],
      title: "MÔ HÌNH 3D: NHIỆT ĐỘ – THANG ĐO KELVIN, CELSIUS & NHIỆT KẾ",
      scriptUrl: "simulations/sim-b03-nhietdo.js",
      className: "SimB03NhietDo",
      formulaTag: "Quy đổi thang nhiệt độ:",
      formulaCore: "T(\\text{K}) = t(^\\circ\\text{C}) + 273{,}15",
      deltaPText: "Chuyển động nhiệt vi mô (0 K) · So sánh 3 thang đo · Sự nở vì nhiệt",
      initialForce: "❄️ 0 K (Độ không tuyệt đối)",
      hudStat1: "T = 300 K (26,85°C)",
      hudStat2: "Thang đo & Nhiệt kế",
      description: "Bản chất nhiệt độ & độ không tuyệt đối 0 K, đối chiếu 3 thang đo Celsius – Kelvin – Fahrenheit và nhiệt kế chất lỏng."
    },
    "Bfc4552a2a3b2": {
      id: "b4_nhietdungrieng",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "Bfc4552a2a3b2",
      lessonNum: 4,
      shortTitle: "Nhiệt dung riêng, Nóng chảy & Hóa hơi riêng",
      category: "Định luật",
      tags: ["nhiệt dung riêng", "nóng chảy riêng", "hóa hơi riêng", "Q=mcΔT", "cân bằng nhiệt"],
      title: "MÔ HÌNH 3D: NHIỆT DUNG RIÊNG – NÓNG CHẢY RIÊNG – HOÁ HƠI RIÊNG",
      scriptUrl: "simulations/sim-b04-nhietdung.js",
      className: "SimB04NhietDung",
      formulaTag: "Nhiệt lượng & Chuyển pha:",
      formulaCore: "Q = m c \\Delta T \\quad ; \\quad Q = \\lambda m \\quad ; \\quad Q = L m",
      deltaPText: "Q = mcΔT (Nhiệt dung) · Q = λm (Nóng chảy) · Q = Lm (Hoá hơi)",
      initialForce: "⚖️ So sánh c (Nước vs Dầu)",
      hudStat1: "Nước 25°C | Dầu 25°C",
      hudStat2: "Nhiệt dung riêng c",
      description: "So sánh nhiệt dung riêng Nước vs Dầu, bản chất vi mô của nhiệt nóng chảy riêng λ và nhiệt hoá hơi riêng L."
    },
    "Be5b72ccf1261": {
      id: "b5_noinang_ndlh1",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "Be5b72ccf1261",
      lessonNum: 5,
      shortTitle: "Nội năng & Định luật I Nhiệt động lực học",
      category: "Định luật",
      tags: ["nội năng", "định luật 1", "định luật I", "nhiệt động lực học", "ΔU = A + Q", "công", "truyền nhiệt"],
      title: "MÔ HÌNH 3D: NỘI NĂNG & ĐỊNH LUẬT I NHIỆT ĐỘNG LỰC HỌC",
      scriptUrl: "simulations/sim-b05-noinang.js",
      className: "SimB05NoiNang",
      formulaTag: "Định luật I Nhiệt động lực học:",
      formulaCore: "\\Delta U = A + Q \\quad (Q > 0: \\text{nhận nhiệt};\\; A > 0: \\text{nhận công})",
      deltaPText: "Độ biến thiên nội năng: ΔU = A + Q (Quy ước dấu)",
      initialForce: "⚛️ U = f(T, V)",
      hudStat1: "T = 300 K | V chuẩn",
      hudStat2: "Khí thực (Eđ + Et)",
      description: "Bản chất nội năng U = f(T, V), hai cách làm biến đổi nội năng (Công A vs Nhiệt Q) và 4 kịch bản quy ước dấu ΔU = A + Q."
    },
    "B0d8e14bf80dd": {
      id: "b6_dongconhiet",
      enabled: true,
      chapter: 1,
      chapterName: "Chương 1 – Vật lý nhiệt",
      lessonKey: "B0d8e14bf80dd",
      lessonNum: 6,
      shortTitle: "Động cơ nhiệt & Đồ thị nhiệt",
      category: "Ứng dụng",
      tags: ["động cơ nhiệt", "hiệu suất", "4 kỳ", "đồ thị nhiệt"],
      title: "MÔ HÌNH 3D: ĐỘNG CƠ NHIỆT – ĐỒ THỊ NHIỆT",
      scriptUrl: "simulations/sim-b06-dongconhiet.js",
      className: "SimB06DongCoNhiet",
      formulaTag: "Hiệu suất động cơ nhiệt:",
      formulaCore: "H = \\frac{|A'|}{Q_1} = \\frac{Q_1 - Q_2}{Q_1} < 1",
      deltaPText: "A = Q₁ - Q₂ · Động cơ 4 kỳ · Đồ thị nhiệt T(t)",
      initialForce: "⚙️ Động cơ nhiệt & Bánh đà",
      hudStat1: "T₁ = 600K | T₂ = 300K",
      hudStat2: "Hiệu suất H = 40%",
      description: "Nguyên lý động cơ nhiệt, mặt cắt động cơ đốt trong 4 kỳ và phân tích đồ thị nhiệt độ T(t)."
    },
    "Ba7a539a4d488": { id: "b7_tongon_nhiet1", enabled: false, lessonNum: 7, title: "B7. Tổng ôn Chương 1 (P1)" },
    "B3b3bebe2a801": { id: "b8_tongon_nhiet2", enabled: false, lessonNum: 8, title: "B8. Tổng ôn Chương 1 (P2)" },

    // ══════════════════════════════════════════════════════════
    // CHƯƠNG 2 – KHÍ LÍ TƯỞNG (7 bài học B9–B15; B16–B17 Tổng ôn tắt)
    // ══════════════════════════════════════════════════════════
    "B5d320f0a8875": {
      id: "b9_mhdhpt_chatkhi",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "B5d320f0a8875",
      lessonNum: 9,
      shortTitle: "Mô hình ĐHPT chất khí & Khí lí tưởng",
      category: "Cấu tạo",
      tags: ["khí lí tưởng", "động học phân tử", "va chạm đàn hồi", "khí thực"],
      title: "MÔ HÌNH 3D: MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ",
      scriptUrl: "simulations/sim-b09-mhdhpt-khi.js",
      className: "SimB09MhdhptKhi",
      formulaTag: "Giả thuyết Khí lí tưởng:",
      formulaCore: "\\overline{v} \\propto \\sqrt{T} \\quad ; \\quad \\text{Va chạm hoàn toàn đàn hồi}",
      deltaPText: "Chuyển động hỗn loạn & Va chạm đàn hồi",
      initialForce: "T = 300 K",
      hudStat1: "Khí lí tưởng vs Khí thực",
      hudStat2: "3 Cảnh 3D",
      description: "Trực quan hóa chuyển động hỗn loạn của phân tử khí, va chạm đàn hồi sinh áp suất và so sánh khí lí tưởng với khí thực."
    },
    "B557b8fccbc72": {
      id: "b10_pt_trangthai",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "B557b8fccbc72",
      lessonNum: 10,
      shortTitle: "Phương trình trạng thái khí lí tưởng",
      category: "Định luật",
      tags: ["phương trình trạng thái", "pV/T", "p1V1/T1", "đồ thị pV"],
      title: "MÔ HÌNH 3D: PHƯƠNG TRÌNH TRẠNG THÁI KHÍ LÍ TƯỞNG",
      scriptUrl: "simulations/sim-b10-pt-trangthai.js",
      className: "SimB10PtTrangThai",
      formulaTag: "Phương trình trạng thái:",
      formulaCore: "\\frac{p_1 V_1}{T_1} = \\frac{p_2 V_2}{T_2} = \\text{hằng số}",
      deltaPText: "Liên hệ đồng thời 3 thông số (p, V, T)",
      initialForce: "p = 1.00 atm",
      hudStat1: "V = 24.6 L · T = 300 K",
      hudStat2: "pV/T = 0,082 atm·L/K",
      description: "Thay đổi đồng thời thể tích V và nhiệt độ T trên xilanh 3D để kiểm chứng bất biến pV/T và vẽ điểm trạng thái trên đồ thị (p, V)."
    },
    "B4ca24b64572f": {
      id: "b11_boyle",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "B4ca24b64572f",
      lessonNum: 11,
      shortTitle: "Định luật Boyle (Quá trình đẳng nhiệt)",
      category: "Định luật",
      tags: ["boyle", "đẳng nhiệt", "pV = const", "hyperbol", "bọt khí"],
      title: "MÔ HÌNH 3D: ĐỊNH LUẬT BOYLE – QUÁ TRÌNH ĐẲNG NHIỆT",
      scriptUrl: "simulations/sim-b11-boyle.js",
      className: "SimB11Boyle",
      formulaTag: "Định luật Boyle (T = const):",
      formulaCore: "p V = \\text{hằng số} \\iff p_1 V_1 = p_2 V_2",
      deltaPText: "Nén/dãn đẳng nhiệt & Đường Hyperbol",
      initialForce: "p = 1.00 atm · V = 3.0 L",
      hudStat1: "T = 300 K (Ổn nhiệt)",
      hudStat2: "Đẳng nhiệt",
      description: "Nén/dãn piston trong bể ổn nhiệt T = const, vẽ đường đẳng nhiệt Hyperbol T1 < T2 và mô phỏng bọt khí nổi từ đáy hồ."
    },
    "Bfbfa62b6cbf1": {
      id: "b12_charles",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "Bfbfa62b6cbf1",
      lessonNum: 12,
      shortTitle: "Định luật Charles (Quá trình đẳng áp)",
      category: "Định luật",
      tags: ["charles", "đẳng áp", "V/T = const", "-273", "khinh khí cầu"],
      title: "MÔ HÌNH 3D: ĐỊNH LUẬT CHARLES – QUÁ TRÌNH ĐẲNG ÁP",
      scriptUrl: "simulations/sim-b12-charles.js",
      className: "SimB12Charles",
      formulaTag: "Định luật Charles (p = const):",
      formulaCore: "\\frac{V}{T} = \\text{hằng số} \\iff \\frac{V_1}{T_1} = \\frac{V_2}{T_2}",
      deltaPText: "Đẳng áp · Điểm 0 tuyệt đối -273,15°C · Khinh khí cầu",
      initialForce: "p = const (Quả nặng)",
      hudStat1: "T = 300 K",
      hudStat2: "V/T = const",
      description: "Piston mang quả nặng đẳng áp tự nâng/hạ theo nhiệt độ T, đồ thị cắt -273,15°C và mô hình khinh khí cầu."
    },
    "B24bbd84d8ea9": {
      id: "b13_gaylussac",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "B24bbd84d8ea9",
      lessonNum: 13,
      shortTitle: "Định luật Gay-Lussac (Quá trình đẳng tích)",
      category: "Định luật",
      tags: ["gay-lussac", "đẳng tích", "p/T = const", "nồi áp suất"],
      title: "MÔ HÌNH 3D: ĐỊNH LUẬT GAY-LUSSAC – QUÁ TRÌNH ĐẲNG TÍCH",
      scriptUrl: "simulations/sim-b13-gaylussac.js",
      className: "SimB13GayLussac",
      formulaTag: "Định luật Gay-Lussac (V = const):",
      formulaCore: "\\frac{p}{T} = \\text{hằng số} \\iff \\frac{p_1}{T_1} = \\frac{p_2}{T_2}",
      deltaPText: "Bình kín chốt cứng · Áp kế realtime · Nồi áp suất",
      initialForce: "V = const (Chốt cứng)",
      hudStat1: "T = 300 K",
      hudStat2: "p/T = const",
      description: "Đun nóng bình kín thể tích không đổi quan sát kim áp kế tăng tuyến tính theo T, đồ thị p(T) hai đường V1 < V2 và van nồi áp suất."
    },
    "B4f80e5e236f5": {
      id: "b14_clapeyron",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "B4f80e5e236f5",
      lessonNum: 14,
      shortTitle: "Phương trình Clapeyron – Mendeleev",
      category: "Định luật",
      tags: ["clapeyron", "mendeleev", "pV = nRT", "mol", "khối lượng mol"],
      title: "MÔ HÌNH 3D: PHƯƠNG TRÌNH CLAPEYRON – MENDELEEV",
      scriptUrl: "simulations/sim-b14-clapeyron.js",
      className: "SimB14Clapeyron",
      formulaTag: "Phương trình Clapeyron – Mendeleev:",
      formulaCore: "p V = n R T = \\frac{m}{M} R T",
      deltaPText: "Thay đổi số mol n & so sánh H₂, He, O₂, CO₂",
      initialForce: "n = 1.0 mol",
      hudStat1: "T = 300 K",
      hudStat2: "R = 0,082 atm·L/(mol·K)",
      description: "Bơm thêm/xả bớt số mol khí n, so sánh tốc độ chuyển động nhiệt của các khí nhẹ/nặng (H₂, He, O₂, CO₂) và tính nhanh pV = (m/M)RT."
    },
    "Bf5228f7e1791": {
      id: "b15_apsuat_mhdhpt",
      enabled: true,
      chapter: 2,
      chapterName: "Chương 2 – Khí lí tưởng",
      lessonKey: "Bf5228f7e1791",
      lessonNum: 15,
      shortTitle: "Áp suất theo mô hình ĐHPT & Động năng phân tử",
      category: "Định luật",
      tags: ["áp suất khí", "động năng phân tử", "độ biến thiên động lượng", "kT"],
      title: "MÔ HÌNH 3D: VA CHẠM PHÂN TỬ & ÁP SUẤT KHÍ",
      scriptUrl: "simulations/sim-b15-apsuat.js",
      className: "SimB15ApSuat",
      formulaTag: "Bản chất Áp suất vi mô & Động năng:",
      formulaCore: "p = \\frac{1}{3}\\mu m_0 \\overline{v^2} = \\frac{2}{3}\\mu \\overline{W_d} \\quad ; \\quad \\overline{W_d} = \\frac{3}{2} k T",
      deltaPText: "Δp = 2m₀vₓ (Đàn hồi)",
      initialForce: "F ≈ 2.4 × 10⁻²¹ N",
      hudStat1: "T = 300 K",
      hudStat2: "0 va chạm",
      btnSlowLabel: "Xem chậm",
      btnTempLabel: "Nhiệt T (600K)",
      btnHeroLabel: "1 Hạt tiêu điểm",
      description: "Phân tử va chạm đàn hồi vào thành bình, truyền độ biến thiên động lượng Δp = 2m₀vₓ sinh ra lực nén F và áp suất p = F/S."
    },
    "Bba8284ab6aae": { id: "b16_tongon_khi1", enabled: false, lessonNum: 16, title: "B16. Tổng ôn Chương 2 (P1)" },
    "B3b28f5827d14": { id: "b17_tongon_khi2", enabled: false, lessonNum: 17, title: "B17. Tổng ôn Chương 2 (P2)" },

    // ══════════════════════════════════════════════════════════
    // CHƯƠNG 3 – TỪ TRƯỜNG (8 bài học B18–B25; B26–B27 Tổng ôn tắt)
    // ══════════════════════════════════════════════════════════
    "Bce1e3725b0e5": {
      id: "b21_tutruong",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "Bce1e3725b0e5",
      lessonNum: 18,
      shortTitle: "Từ trường, Đường sức từ & Quy tắc nắm tay phải",
      category: "Quy tắc bàn tay",
      tags: ["từ trường", "đường sức từ", "la bàn", "nắm bàn tay phải", "solenoid", "ống dây"],
      title: "MÔ HÌNH 3D: TỪ TRƯỜNG – ĐƯỜNG SỨC TỪ & QUY TẮC NẮM TAY PHẢI",
      scriptUrl: "simulations/sim-b21-tu-truong.js",
      className: "SimB21TuTruong",
      formulaTag: "Đường sức từ & Quy tắc nắm bàn tay phải:",
      formulaCore: "B_{\\text{thẳng}} = 2\\cdot 10^{-7}\\frac{I}{r} \\quad ; \\quad B_{\\text{ống}} = 4\\pi\\cdot 10^{-7} n I",
      deltaPText: "La bàn 3D · Quy tắc nắm tay phải · Ống dây Solenoid",
      initialForce: "Ra Bắc (N) – Vào Nam (S)",
      hudStat1: "Từ trường 3D",
      hudStat2: "Nắm bàn tay phải",
      description: "Nam châm thẳng kèm kim la bàn định hướng, bàn tay phải 3D nắm quanh dòng điện thẳng dài và cực N-S của ống dây Solenoid."
    },
    "Bc71adbcb4dce": {
      id: "b22_luctu",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "Bc71adbcb4dce",
      lessonNum: 19,
      shortTitle: "Lực từ & Quy tắc bàn tay trái",
      category: "Quy tắc bàn tay",
      tags: ["bàn tay trái", "quy tắc bàn tay trái", "lực từ", "cảm ứng từ", "F = BILsinα", "lorentz"],
      title: "MÔ HÌNH 3D: CẢM ỨNG TỪ – LỰC TỪ & QUY TẮC BÀN TAY TRÁI",
      scriptUrl: "simulations/sim-b22-luc-tu.js",
      className: "SimB22LucTu",
      formulaTag: "Lực từ & Quy tắc bàn tay trái:",
      formulaCore: "F = B I L \\sin\\alpha \\quad ; \\quad f_L = |q| v B \\sin\\alpha",
      deltaPText: "Bàn tay trái 3D · Đảo chiều I/B · Lực Lorentz",
      initialForce: "F = B·I·L·sinα",
      hudStat1: "Quy tắc bàn tay trái",
      hudStat2: "Xoay 360°",
      description: "Bàn tay trái 3D tương tác (đảo chiều I, đảo cực nam châm thấy B, I, F xoay chuẩn xác), thí nghiệm F = BILsinα và quỹ đạo xoắn ốc Lorentz."
    },
    "B03a8c3d57055": {
      id: "b23_tuthong",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "B03a8c3d57055",
      lessonNum: 20,
      shortTitle: "Từ thông Φ = N·B·S·cosα",
      category: "Định luật",
      tags: ["từ thông", "pháp tuyến", "cos alpha", "NBS cos"],
      title: "MÔ HÌNH 3D: TỪ THÔNG & GÓC HỢP BỞI PHÁP TUYẾN VỚI TỪ TRƯỜNG",
      scriptUrl: "simulations/sim-b23-tu-thong.js",
      className: "SimB23TuThong",
      formulaTag: "Công thức Từ thông:",
      formulaCore: "\\Phi = N B S \\cos\\alpha \\quad (\\alpha = (\\vec{n}, \\vec{B}))",
      deltaPText: "Thay đổi góc α, số vòng N, cảm ứng từ B",
      initialForce: "Φ = N·B·S·cosα",
      hudStat1: "Vectơ pháp tuyến n⃗",
      hudStat2: "Đồ thị Φ(α)",
      description: "Xoay khung dây trong từ trường đều để quan sát góc α = (n⃗, B⃗), số đường sức xuyên qua mặt khung và đồ thị Φ(α) realtime."
    },
    "Be44c36de0605": {
      id: "b24_camung_lenz",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "Be44c36de0605",
      lessonNum: 21,
      shortTitle: "Cảm ứng điện từ, Định luật Lenz & Bàn tay phải",
      category: "Quy tắc bàn tay",
      tags: ["cảm ứng điện từ", "định luật lenz", "bàn tay phải", "quy tắc bàn tay phải", "chiều dòng cảm ứng"],
      title: "MÔ HÌNH 3D: CẢM ỨNG ĐIỆN TỪ – ĐỊNH LUẬT LENZ & BÀN TAY PHẢI",
      scriptUrl: "simulations/sim-b24-cam-ung-lenz.js",
      className: "SimB24CamUngLenz",
      formulaTag: "Định luật Lenz & Quy tắc bàn tay phải:",
      formulaCore: "\\text{Dòng } i_c \\text{ có } \\vec{B}_c \\text{ chống lại sự biến thiên từ thông } \\Delta\\Phi",
      deltaPText: "Ống dây điện kế · Bàn tay phải 3D · 4 Kịch bản Lenz",
      initialForce: "Lenz & Bàn tay phải",
      hudStat1: "Từ trường cảm ứng Bc",
      hudStat2: "4 kịch bản kinh điển",
      description: "Đưa nam châm lại gần/ra xa ống dây xem kim điện kế, bàn tay phải 3D xác định Ic trên thanh dẫn chuyển động và 4 trường hợp Định luật Lenz."
    },
    "B470c1c579961": {
      id: "b25_faraday",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "B470c1c579961",
      lessonNum: 22,
      shortTitle: "Suất điện động cảm ứng – Định luật Faraday",
      category: "Định luật",
      tags: ["faraday", "suất điện động cảm ứng", "Blv", "ΔΦ/Δt"],
      title: "MÔ HÌNH 3D: SUẤT ĐIỆN ĐỘNG CẢM ỨNG – ĐỊNH LUẬT FARADAY",
      scriptUrl: "simulations/sim-b25-faraday.js",
      className: "SimB25Faraday",
      formulaTag: "Định luật Faraday:",
      formulaCore: "e_c = -N\\frac{\\Delta\\Phi}{\\Delta t} \\quad ; \\quad |e_c| = B l v \\sin\\theta",
      deltaPText: "Tốc độ biến thiên · Thanh dẫn trượt · Đồ thị Φ(t) & e_c(t)",
      initialForce: "|ec| = N·|ΔΦ/Δt|",
      hudStat1: "Độ sáng đèn ~ |ec|",
      hudStat2: "Đồ thị Φ(t), ec(t)",
      description: "So sánh đưa nam châm nhanh/chậm, thanh dẫn trượt trên 2 thanh ray (|ec| = Blv) và đồ thị vuông pha Φ(t) – ec(t)."
    },
    "B7ec10a73d785": {
      id: "b26_mayphat_ac",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "B7ec10a73d785",
      lessonNum: 23,
      shortTitle: "Dòng điện xoay chiều & Máy phát điện",
      category: "Ứng dụng",
      tags: ["dòng điện xoay chiều", "máy phát điện", "hình sin", "f = np", "vành khuyên"],
      title: "MÔ HÌNH 3D: DÒNG ĐIỆN XOAY CHIỀU – MÁY PHÁT ĐIỆN XOAY CHIỀU",
      scriptUrl: "simulations/sim-b26-may-phat-ac.js",
      className: "SimB26MayPhatAC",
      formulaTag: "Suất điện động xoay chiều & Tần số:",
      formulaCore: "e = E_0 \\cos(\\omega t + \\varphi) \\quad ; \\quad f = n \\cdot p",
      deltaPText: "Khung dây quay · Đồ thị hình sin · Tần số f = n·p",
      initialForce: "e(t) = E₀cos(ωt)",
      hudStat1: "Máy phát 1 pha 3D",
      hudStat2: "Đồ thị hình sin",
      description: "Quan sát khung dây quay đều trong từ trường đều tạo suất điện động hình sin, 2 vành khuyên và ảnh hưởng của tốc độ n, số cặp cực p."
    },
    "Bbce17157c399": {
      id: "b27_ungdung_cu",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "Bbce17157c399",
      lessonNum: 24,
      shortTitle: "Ứng dụng cảm ứng điện từ (Biến áp, Bếp từ, Ghi-ta)",
      category: "Ứng dụng",
      tags: ["máy biến áp", "bếp từ", "foucault", "ghi-ta điện", "tăng áp", "hạ áp"],
      title: "MÔ HÌNH 3D: ỨNG DỤNG CẢM ỨNG ĐIỆN TỪ (BIẾN ÁP · BẾP TỪ · GHI-TA)",
      scriptUrl: "simulations/sim-b27-ung-dung-cu.js",
      className: "SimB27UngDungCU",
      formulaTag: "Công thức Máy biến áp lí tưởng:",
      formulaCore: "\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}",
      deltaPText: "Máy biến áp · Dòng Foucault bếp từ · Pick-up ghi-ta điện",
      initialForce: "U₂/U₁ = N₂/N₁",
      hudStat1: "3 Ứng dụng thực tế",
      hudStat2: "Foucault & Biến áp",
      description: "Khảo sát nguyên lý máy biến áp tăng/hạ áp, dòng điện xoáy Foucault nung đáy nồi bếp từ và cuộn pick-up đàn ghi-ta điện."
    },
    "B7255c3f634b6": {
      id: "b28_song_dt",
      enabled: true,
      chapter: 3,
      chapterName: "Chương 3 – Từ trường",
      lessonKey: "B7255c3f634b6",
      lessonNum: 25,
      shortTitle: "Điện từ trường & Sóng điện từ",
      category: "Hiện tượng",
      tags: ["sóng điện từ", "điện từ trường", "tam diện thuận", "thang sóng", "anten"],
      title: "MÔ HÌNH 3D: ĐIỆN TỪ TRƯỜNG & SÓNG ĐIỆN TỪ LAN TRUYỀN",
      scriptUrl: "simulations/sim-b28-song-dt.js",
      className: "SimB28SongDT",
      formulaTag: "Đặc điểm Sóng điện từ:",
      formulaCore: "\\vec{E} \\perp \\vec{B} \\perp \\vec{v} \\quad ; \\quad \\lambda = c T = \\frac{c}{f}",
      deltaPText: "Sóng ngang đồng pha E & B · Thang sóng · Anten phát-thu",
      initialForce: "E ⊥ B ⊥ v (Cùng pha)",
      hudStat1: "c ≈ 3×10⁸ m/s",
      hudStat2: "Thang sóng điện từ",
      description: "Sóng ngang E và B dao động cùng pha trên hai mặt phẳng vuông góc, thang sóng điện từ từ sóng vô tuyến tới tia Gamma và anten phát-thu."
    },
    "Bd4a26cafa552": { id: "b29_tongon_tu1", enabled: false, lessonNum: 26, title: "B26. Tổng ôn Chương 3 (P1)" },
    "B8a886e33c834": { id: "b30_tongon_tu2", enabled: false, lessonNum: 27, title: "B27. Tổng ôn Chương 3 (P2)" },

    // ══════════════════════════════════════════════════════════
    // CHƯƠNG 4 – VẬT LÍ HẠT NHÂN (5 bài học B28–B32; B33–B34 Tổng ôn tắt)
    // ══════════════════════════════════════════════════════════
    "B394ede55a127": {
      id: "b31_cautao_hn",
      enabled: true,
      chapter: 4,
      chapterName: "Chương 4 – Vật lí hạt nhân",
      lessonKey: "B394ede55a127",
      lessonNum: 28,
      shortTitle: "Cấu tạo hạt nhân & Thí nghiệm Rutherford",
      category: "Cấu tạo",
      tags: ["hạt nhân", "proton", "neutron", "đồng vị", "rutherford", "bán kính hạt nhân"],
      title: "MÔ HÌNH 3D: CẤU TẠO HẠT NHÂN NGUYÊN TỬ",
      scriptUrl: "simulations/sim-b31-cau-tao-hn.js",
      className: "SimB31CauTaoHN",
      formulaTag: "Kí hiệu hạt nhân & Bán kính:",
      formulaCore: "{}^{A}_{Z}X \\quad (N = A - Z) \\quad ; \\quad R = 1{,}2\\cdot 10^{-15} A^{1/3}\\text{ m}",
      deltaPText: "Proton & Neutron · Đồng vị · Tán xạ Rutherford",
      initialForce: "R = r₀·A^(1/3)",
      hudStat1: "Z Proton · N Neutron",
      hudStat2: "Tán xạ lá vàng",
      description: "Cấu trúc 3D hạt nhân (H, D, T, He, C, O), thí nghiệm tán xạ hạt α khám phá hạt nhân của Rutherford và quy luật bán kính hạt nhân."
    },
    "B600c414815cd": {
      id: "b32_nllk_hn",
      enabled: true,
      chapter: 4,
      chapterName: "Chương 4 – Vật lí hạt nhân",
      lessonKey: "B600c414815cd",
      lessonNum: 29,
      shortTitle: "Độ hụt khối & Năng lượng liên kết",
      category: "Định luật",
      tags: ["độ hụt khối", "năng lượng liên kết", "liên kết riêng", "bền vững", "Fe-56"],
      title: "MÔ HÌNH 3D: ĐỘ HỤT KHỐI & NĂNG LƯỢNG LIÊN KẾT HẠT NHÂN",
      scriptUrl: "simulations/sim-b32-nl-lien-ket.js",
      className: "SimB32NlLienKet",
      formulaTag: "Độ hụt khối & Năng lượng liên kết:",
      formulaCore: "\\Delta m = Z m_p + (A-Z)m_n - m_X \\quad ; \\quad W_{\\text{lkr}} = \\frac{\\Delta m c^2}{A}",
      deltaPText: "Cân độ hụt khối · Tỏa năng lượng · Đồ thị W_lkr(A)",
      initialForce: "Δm > 0",
      hudStat1: "W_lk = Δm·c²",
      hudStat2: "Đỉnh bền vững Fe-56",
      description: "Cân đĩa minh họa độ hụt khối Δm > 0, cơ chế giải phóng W_lk khi nucleon kết hợp và đồ thị năng lượng liên kết riêng theo số khối A."
    },
    "B762a4f776cf9": {
      id: "b33_phanung_hn",
      enabled: true,
      chapter: 4,
      chapterName: "Chương 4 – Vật lí hạt nhân",
      lessonKey: "B762a4f776cf9",
      lessonNum: 30,
      shortTitle: "Phản ứng hạt nhân (Phân hạch & Nhiệt hạch)",
      category: "Hiện tượng",
      tags: ["phản ứng hạt nhân", "phân hạch", "nhiệt hạch", "dây chuyền", "bảo toàn"],
      title: "MÔ HÌNH 3D: PHẢN ỨNG HẠT NHÂN (PHÂN HẠCH & NHIỆT HẠCH)",
      scriptUrl: "simulations/sim-b33-phan-ung-hn.js",
      className: "SimB33PhanUngHN",
      formulaTag: "Phân hạch, Nhiệt hạch & Bảo toàn:",
      formulaCore: "\\sum A_{\\text{trước}} = \\sum A_{\\text{sau}} \\quad ; \\quad \\sum Z_{\\text{trước}} = \\sum Z_{\\text{sau}}",
      deltaPText: "Phân hạch U-235 · Nhiệt hạch D + T · 4 Định luật bảo toàn",
      initialForce: "k = 1 (Lò phản ứng)",
      hudStat1: "Phân hạch & Nhiệt hạch",
      hudStat2: "Thanh điều khiển",
      description: "Mô phỏng phản ứng phân hạch dây chuyền ²³⁵U với thanh điều khiển (k < 1, k = 1, k > 1), phản ứng nhiệt hạch D + T và 4 định luật bảo toàn."
    },
    "Bdc35c4bbe803": {
      id: "b34_phongxa",
      enabled: true,
      chapter: 4,
      chapterName: "Chương 4 – Vật lí hạt nhân",
      lessonKey: "Bdc35c4bbe803",
      lessonNum: 31,
      shortTitle: "Hiện tượng phóng xạ (α, β⁻, β⁺, γ)",
      category: "Hiện tượng",
      tags: ["phóng xạ", "alpha", "beta", "gamma", "điện trường", "đâm xuyên"],
      title: "MÔ HÌNH 3D: HIỆN TƯỢNG PHÓNG XẠ (CHÙM TIA α, β, γ)",
      scriptUrl: "simulations/sim-b34-phong-xa.js",
      className: "SimB34PhongXa",
      formulaTag: "Các tia phóng xạ & Đâm xuyên:",
      formulaCore: "\\alpha\\,({}^{4}_{2}\\text{He}) \\quad ; \\quad \\beta^{\\mp}\\,({}^{0}_{\\mp 1}e) \\quad ; \\quad \\gamma\\,(\\text{photon})",
      deltaPText: "Độ lệch trong điện trường · Màn chắn Giấy - Nhôm - Chì",
      initialForce: "α, β⁻, γ",
      hudStat1: "Lệch trong điện trường",
      hudStat2: "Đâm xuyên 3 màn chắn",
      description: "Quan sát 3 chùm tia phóng xạ α, β⁻, γ bị lệch khác nhau trong điện trường, khả năng đâm xuyên qua giấy–nhôm–chì và phương trình phân rã."
    },
    "Bf0c2006a6c22": {
      id: "b35_dothi_px",
      enabled: true,
      chapter: 4,
      chapterName: "Chương 4 – Vật lí hạt nhân",
      lessonKey: "Bf0c2006a6c22",
      lessonNum: 32,
      shortTitle: "Đồ thị phóng xạ & Y học hạt nhân",
      category: "Định luật",
      tags: ["đồ thị phóng xạ", "chu kì bán rã", "bán rã", "y học hạt nhân", "xạ trị", "PET"],
      title: "MÔ HÌNH 3D: ĐỊNH LUẬT BÁN RÃ & Y HỌC HẠT NHÂN",
      scriptUrl: "simulations/sim-b35-do-thi-px.js",
      className: "SimB35DoThiPX",
      formulaTag: "Định luật phân rã phóng xạ:",
      formulaCore: "N(t) = N_0 \\cdot 2^{-t/T} \\quad ; \\quad H(t) = \\lambda N(t) = H_0 \\cdot 2^{-t/T}",
      deltaPText: "64 Hạt nhân phân rã ¹⁴C → ¹⁴N · Xạ trị LINAC/Gamma Knife · Chụp PET",
      initialForce: "N = N₀·2^(-t/T)",
      hudStat1: "Chu kì bán rã T",
      hudStat2: "Xạ trị & Chụp PET",
      description: "Theo dõi khối 64 hạt nhân ¹⁴C (xanh) phân rã thành ¹⁴N (vàng) đồng bộ với đồ thị hàm mũ 2^(-t/T) và mô phỏng xạ trị LINAC, Dao Gamma Knife, chụp PET trong y học hạt nhân."
    },
    "B7edbba769501": { id: "b36_tongon_hn1", enabled: false, lessonNum: 33, title: "B33. Tổng ôn Chương 4 (P1)" },
    "B736a9a9f39b2": { id: "b37_tongon_hn2", enabled: false, lessonNum: 34, title: "B34. Tổng ôn Chương 4 (P2)" }
  };

  function findConfig(keyOrName, lessonData) {
    if (!keyOrName && !lessonData) return null;

    const lNameRaw = (lessonData && lessonData.name ? lessonData.name : String(keyOrName || ''));
    const lNameLower = lNameRaw.toLowerCase();

    // 1. Khớp trực tiếp theo mã MaBai
    if (keyOrName && REGISTRY_MAP[keyOrName]) {
      const hit = REGISTRY_MAP[keyOrName];
      return hit.enabled ? hit : null;
    }
    if (lessonData && lessonData.key && REGISTRY_MAP[lessonData.key]) {
      const hit = REGISTRY_MAP[lessonData.key];
      return hit.enabled ? hit : null;
    }
    if (lessonData && lessonData.id && REGISTRY_MAP[lessonData.id]) {
      const hit = REGISTRY_MAP[lessonData.id];
      return hit.enabled ? hit : null;
    }

    // 2. Quy tắc bắt buộc: Các bài Tổng ôn hoặc khóa ngoài GĐ1 (GĐ2 Google Meet, GĐ3, GĐ4, Lấy gốc) không gắn mô hình bài học GĐ1
    const rawId = String((lessonData && (lessonData.mabai || lessonData.key || lessonData.id)) || keyOrName || '').toUpperCase();
    const cNameLower = String((lessonData && (lessonData.course || lessonData.KhoaHoc || '')) || '').toLowerCase();
    if (
      rawId.startsWith('BMEET') ||
      cNameLower.includes('google meet') ||
      cNameLower.includes('gđ2') ||
      cNameLower.includes('gđ3') ||
      cNameLower.includes('gđ4') ||
      lNameLower.includes('tổng ôn') ||
      lNameLower.includes('tong on') ||
      lNameLower.includes('ngày ') ||
      /^\s*buổi\s+\d+/i.test(lNameRaw) ||
      lNameLower.includes('tặng kèm')
    ) {
      return null;
    }

    // 3. Tìm theo ID mô hình (dùng cho URL hash trên mo-hinh.html)
    const rawKey = String(keyOrName || '').trim();
    for (const k in REGISTRY_MAP) {
      if (REGISTRY_MAP[k].id === rawKey) {
        return REGISTRY_MAP[k].enabled ? REGISTRY_MAP[k] : null;
      }
    }

    // 4. Tìm theo số bài (ví dụ "B22.", "Bài 22")
    for (const k in REGISTRY_MAP) {
      const item = REGISTRY_MAP[k];
      if (item.enabled && item.lessonNum) {
        const regex = new RegExp(`(^|\\b|b)0?${item.lessonNum}(\\.|\\b|\\s)`, 'i');
        if (regex.test(lNameLower)) {
          return item;
        }
      }
    }

    return null;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.getAttribute('data-loaded') === 'true') return resolve();
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', (e) => reject(e));
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => {
        s.setAttribute('data-loaded', 'true');
        resolve();
      };
      s.onerror = (e) => reject(e);
      document.head.appendChild(s);
    });
  }

  let libsLoadingPromise = null;
  function ensureLibraries() {
    if (libsLoadingPromise) return libsLoadingPromise;

    const tasks = [];
    if (typeof THREE === 'undefined') {
      tasks.push(loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"));
    }

    libsLoadingPromise = Promise.all(tasks).then(() => {
      const subTasks = [];
      if (typeof THREE !== 'undefined' && typeof THREE.OrbitControls === 'undefined') {
        subTasks.push(loadScript("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js"));
      }
      if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader === 'undefined') {
        subTasks.push(loadScript("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"));
      }
      if (typeof gsap === 'undefined') {
        subTasks.push(loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"));
      }
      if (typeof window.VLXTSimBase3D === 'undefined') {
        subTasks.push(loadScript("simulations/sim-core-3d.js?v=20261203c"));
      }
      return Promise.all(subTasks);
    }).then(() => {
      if (typeof THREE !== 'undefined' && typeof THREE.GLTFLoader !== 'undefined' && !window.__VLXT_HAND_GLTF) {
        const loader = new THREE.GLTFLoader();
        const loadGlb = (url) => new Promise((resolve) => {
          loader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
        });
        return Promise.all([
          loadGlb("simulations/models/hand-left.glb?v=20261203c"),
          loadGlb("simulations/models/hand-right.glb?v=20261203c")
        ]).then(([leftScene, rightScene]) => {
          if (leftScene || rightScene) {
            window.__VLXT_HAND_GLTF = { left: leftScene, right: rightScene };
          }
        });
      }
    });

    return libsLoadingPromise;
  }

  let currentInstance = null;
  let currentModalInstance = null;

  return {
    hasSimulation: function (keyOrName, lessonData) {
      const config = findConfig(keyOrName, lessonData);
      return Boolean(config && config.enabled === true);
    },

    getConfig: function (keyOrName, lessonData) {
      const config = findConfig(keyOrName, lessonData);
      return (config && config.enabled === true) ? config : null;
    },

    getCatalog: function () {
      return Object.values(REGISTRY_MAP)
        .filter(item => item && item.enabled === true)
        .sort((a, b) => (a.lessonNum || 0) - (b.lessonNum || 0));
    },

    loadAndMount: async function (containerEl, config, options = {}) {
      if (!containerEl || !config) return null;

      this.unmount();
      await ensureLibraries();

      if (config.scriptUrl) {
        const verUrl = config.scriptUrl.includes('?') ? config.scriptUrl : `${config.scriptUrl}?v=20261203c`;
        await loadScript(verUrl);
      }

      const SimClass = window[config.className];
      if (typeof SimClass !== 'function') {
        console.error("Không tìm thấy class mô phỏng:", config.className);
        return null;
      }

      const mergedOptions = Object.assign({ mode: config.mode }, options);
      currentInstance = new SimClass(containerEl, mergedOptions);
      return currentInstance;
    },

    getCurrentInstance: function () {
      return currentInstance;
    },

    unmount: function () {
      if (currentInstance) {
        try {
          currentInstance.destroy();
        } catch (e) {
          console.warn("Lỗi khi hủy instance 3D:", e);
        }
        currentInstance = null;
      }
      if (currentModalInstance) {
        try {
          currentModalInstance.destroy();
        } catch (e) {
          console.warn("Lỗi khi hủy modal 3D:", e);
        }
        currentModalInstance = null;
      }
    },

    openModal: async function (config) {
      const modalOverlay = document.getElementById('sim-modal-overlay');
      const modalCanvasWrap = document.getElementById('sim-modal-canvas');
      if (!modalOverlay || !modalCanvasWrap) return;

      modalOverlay.classList.add('active');
      modalCanvasWrap.innerHTML = '';

      await ensureLibraries();
      if (config.scriptUrl) {
        const verUrl = config.scriptUrl.includes('?') ? config.scriptUrl : `${config.scriptUrl}?v=20261203c`;
        await loadScript(verUrl);
      }

      const SimClass = window[config.className];
      if (typeof SimClass === 'function') {
        currentModalInstance = new SimClass(modalCanvasWrap, {
          isModal: true,
          mode: config.mode,
          onCollision: (count, isHero) => {
            const countEl = document.getElementById('sim-modal-hud-count');
            const forceEl = document.getElementById('sim-modal-hud-force');
            if (countEl) countEl.textContent = count;
            if (forceEl && isHero) {
              forceEl.textContent = `F = ${(1.8 + Math.random() * 1.2).toFixed(1)} × 10⁻²¹ N`;
            }
          }
        });
      }
    },

    closeModal: function () {
      const modalOverlay = document.getElementById('sim-modal-overlay');
      if (modalOverlay) modalOverlay.classList.remove('active');
      if (currentModalInstance) {
        currentModalInstance.destroy();
        currentModalInstance = null;
      }
    },

    getModalInstance: function () {
      return currentModalInstance;
    }
  };
});
