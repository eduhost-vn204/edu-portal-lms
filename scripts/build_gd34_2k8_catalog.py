# -*- coding: utf-8 -*-
"""
Build static catalog data/gd34_2k8_catalog.json from khoa_2k8.xlsx
and export UTF-8-SIG CSV backup for Google Sheets Admin sync.
"""
import csv
import json
from pathlib import Path
import openpyxl

XLSX_PATH = Path(
    r"C:\Users\Xuan Truong\.gemini\antigravity\brain\9b77d857-35cd-4e69-8948-41c0983c9f85\scratch\khoa_2k8.xlsx"
)
REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = REPO_ROOT / "data" / "gd34_2k8_catalog.json"
OUT_CSV = (
    REPO_ROOT.parent
    / "campaign-meet-475k"
    / "gd34_2k8_for_sheets.csv"
)

COURSE_GD3 = "CHUYÊN ĐỀ TỔNG ÔN GĐ3 - Vật Lý 12"
COURSE_GD4 = "CHUYÊN ĐỀ LUYỆN ĐỀ GĐ4 - Vật Lý 12"


def clean_str(val):
    if val is None:
        return ""
    return " ".join(str(val).replace("\r", " ").replace("\n", " ").split()).strip()


def cell_text_and_link(ws, r, c):
    cell = ws.cell(r, c)
    txt = clean_str(cell.value)
    hl = cell.hyperlink.target.strip() if cell.hyperlink and cell.hyperlink.target else ""
    return txt, hl


def fmt_date(raw):
    s = clean_str(raw)
    if not s:
        return "11/12/2026"
    if len(s) >= 10 and s[4] == "-" and s[7] == "-":
        y, m, d = s[:10].split("-")
        return f"{d}/{m}/{y}"
    return s


def build():
    wb = openpyxl.load_workbook(XLSX_PATH, data_only=False)
    ws = wb["Luyện đề+ tổng ôn"]

    gd3_items = []
    gd4_items = []

    for r in range(2, ws.max_row + 1):
        stt_txt, _ = cell_text_and_link(ws, r, 1)
        st_txt, _ = cell_text_and_link(ws, r, 2)
        ng_txt, _ = cell_text_and_link(ws, r, 3)
        nd_txt, _ = cell_text_and_link(ws, r, 4)
        cd_txt, _ = cell_text_and_link(ws, r, 5)
        tl_txt, _ = cell_text_and_link(ws, r, 6)
        c7_txt, c7_hl = cell_text_and_link(ws, r, 7)
        c8_txt, c8_hl = cell_text_and_link(ws, r, 8)
        c9_txt, c9_hl = cell_text_and_link(ws, r, 9)
        gc_txt, _ = cell_text_and_link(ws, r, 10)

        if not (stt_txt or nd_txt or cd_txt or c7_hl or c8_hl or c9_hl):
            continue
        # Bỏ các dòng trống cuối bảng (STT >= 53 không có dữ liệu)
        if not (nd_txt or cd_txt or c7_hl or c8_hl or c9_hl):
            continue

        ngay_dang = fmt_date(ng_txt)
        desc_parts = []
        if gc_txt and gc_txt != ",":
            desc_parts.append(gc_txt)

        # Phân loại chính xác vào GĐ3 (R02..R11) hoặc GĐ4 (R12..R53)
        if 2 <= r <= 11:
            if 2 <= r <= 5:
                chuong = "Chương 1: Tổng Ôn Lý Thuyết 4 Chương"
                ten_bai = f"Buổi {r - 1}. {cd_txt}"
                pdf_lt = c7_hl
                pdf_bt = ""
                pdf_giai = ""
                video = c8_hl
                video_giai = c9_hl if (r == 4 and c9_hl) else ""
                if r == 4 and c9_hl:
                    desc_parts.insert(0, "Video Phần 1 nằm ở khung bài giảng, Video Phần 2 nằm ở mục Video Chữa Bài bên dưới.")
            elif 6 <= r <= 9:
                chuong = "Chương 2: Kho Tài Liệu Trọng Tâm 7+ → 9+"
                title_core = f"{nd_txt} — {cd_txt}" if (nd_txt and cd_txt and cd_txt.lower() not in nd_txt.lower()) else (cd_txt or nd_txt)
                ten_bai = f"Tài liệu {r - 5}. {title_core}"
                pdf_lt = c7_hl
                pdf_bt = ""
                pdf_giai = c9_hl
                video = ""
                video_giai = ""
                if "/folders/" in c7_hl:
                    desc_parts.insert(0, f"Thư mục Google Drive trọn bộ tài liệu: {c7_hl}")
            else:
                chuong = "Chương 3: Thực Chiến 333 Câu Lý Thuyết"
                ten_bai = f"Thực chiến {r - 9}. {nd_txt} — {cd_txt}"
                pdf_lt = ""
                pdf_bt = c7_hl
                pdf_giai = ""
                video = c8_hl
                video_giai = ""

            idx_3 = len(gd3_items) + 1
            gd3_items.append({
                "KhoaHoc": COURSE_GD3,
                "Chuong": chuong,
                "TenBai": ten_bai,
                "Video": video,
                "MoTaBai": " | ".join(desc_parts) if desc_parts else f"{nd_txt or cd_txt} ({st_txt})".strip(),
                "NgayDang": ngay_dang,
                "PDF": pdf_bt,
                "VideoGiai": video_giai,
                "BaiTap": "",
                "PDFLyThuyet": pdf_lt,
                "ThoiGianLamBai": 0,
                "ThuTuBai": idx_3,
                "PDFLuyenTap": pdf_giai,
                "MaBai": f"GD3_2K8_{idx_3:02d}",
                "TrangThai": "published",
                "BaiNenTang": "",
            })
            continue

        # GĐ4: R12..R53
        tl_low = tl_txt.lower()
        if r in (16, 23, 24):
            chuong = "Chương 1: Chữa Đề Các Trường – Sở"
            raw_title = cd_txt or nd_txt
            if r == 23:
                raw_title = "Sở Gia Lai"
            elif r == 24:
                raw_title = "Sở Vĩnh Long"
            ten_bai = f"Đề Trường–Sở: {raw_title}"
            pdf_bt = c7_hl
            pdf_giai = c9_hl
            video = c8_hl
        elif r in (12, 13, 14, 15, 17, 18, 19, 20):
            chuong = "Chương 2: Luyện Đề Tủ 9+ (8 Đề Trọng Tâm)"
            ten_bai = cd_txt or nd_txt
            pdf_bt = c7_hl
            pdf_giai = c9_hl
            video = c8_hl
        elif tl_low == "thi thử" or r in (22, 26, 27):
            chuong = "Chương 3: Luyện Đề Thi Thử Chuẩn Bộ (15 Đề + Chữa Mẫu 7+)"
            ten_bai = cd_txt or nd_txt
            if tl_low == "thi thử":
                # CẨN TRỌNG: Ở dòng Thi Thử, c7 là link Azota, c8 (text 'Pdf') là PDF Đề, c9 (text 'Pdf') là PDF Chữa!
                if c7_hl:
                    desc_parts.insert(0, f"Link thi thử bấm giờ: {c7_hl}")
                pdf_bt = c8_hl if c8_txt.lower() == "pdf" else ""
                pdf_giai = c9_hl
                video = "" if c8_txt.lower() == "pdf" else c8_hl
            else:
                pdf_bt = c7_hl
                pdf_giai = c9_hl
                video = c8_hl
        else:
            chuong = "Chương 4: Bộ 12 Đề Tủ Về Đích & Tổng Kết"
            ten_bai = cd_txt or nd_txt
            pdf_bt = c7_hl
            pdf_giai = c9_hl
            video = c8_hl

        gd4_items.append({
            "KhoaHoc": COURSE_GD4,
            "Chuong": chuong,
            "TenBai": ten_bai,
            "Video": video,
            "MoTaBai": " | ".join(desc_parts) if desc_parts else f"{st_txt} · {tl_txt}".strip(" ·"),
            "NgayDang": ngay_dang,
            "PDF": pdf_bt,
            "VideoGiai": "",
            "BaiTap": "",
            "PDFLyThuyet": "",
            "ThoiGianLamBai": 0,
            "ThuTuBai": 0,
            "PDFLuyenTap": pdf_giai,
            "MaBai": "",
            "TrangThai": "published",
            "BaiNenTang": "",
        })

    # Sắp xếp GĐ4 theo đúng thứ tự Chương 1 -> Chương 4 để sidebar sạch đẹp
    chap_order = {
        "Chương 1: Chữa Đề Các Trường – Sở": 1,
        "Chương 2: Luyện Đề Tủ 9+ (8 Đề Trọng Tâm)": 2,
        "Chương 3: Luyện Đề Thi Thử Chuẩn Bộ (15 Đề + Chữa Mẫu 7+)": 3,
        "Chương 4: Bộ 12 Đề Tủ Về Đích & Tổng Kết": 4,
    }
    gd4_items.sort(key=lambda x: chap_order.get(x["Chuong"], 99))
    for i, item in enumerate(gd4_items, 1):
        item["ThuTuBai"] = i
        item["MaBai"] = f"GD4_2K8_{i:02d}"

    all_items = gd3_items + gd4_items

    # Verification assertions
    assert len(gd3_items) == 10, f"Expected 10 GD3 items, got {len(gd3_items)}"
    assert len(gd4_items) == 42, f"Expected 42 GD4 items, got {len(gd4_items)}"
    for item in all_items:
        has_any = any([
            item["Video"],
            item["PDF"],
            item["PDFLyThuyet"],
            item["PDFLuyenTap"],
            "http" in item["MoTaBai"],
        ])
        assert has_any, f"Empty item: {item}"
        if item["Video"]:
            assert "azota.vn" not in item["Video"].lower(), f"Azota link in Video: {item}"
            # Đảm bảo các dòng Thi Thử không đặt nhầm PDF đề vào Video
            if "Chương 3:" in item["Chuong"] and item["TenBai"].startswith("Đề thi số"):
                raise AssertionError(f"PDF link leaked into Video for {item['TenBai']}: {item['Video']}")

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(all_items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    OUT_CSV.parent.mkdir(parents=True, exist_ok=True)
    headers = [
        "KhoaHoc", "Chuong", "TenBai", "Video", "MoTaBai", "NgayDang",
        "PDF", "VideoGiai", "BaiTap", "PDFLyThuyet", "ThoiGianLamBai",
        "ThuTuBai", "PDFLuyenTap", "MaBai", "TrangThai", "BaiNenTang",
    ]
    with OUT_CSV.open("w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=headers)
        writer.writeheader()
        writer.writerows(all_items)

    print(f"OK: Generated {len(gd3_items)} GD3 + {len(gd4_items)} GD4 = {len(all_items)} items")
    print(f"JSON: {OUT_JSON}")
    print(f"CSV:  {OUT_CSV}")


if __name__ == "__main__":
    build()
