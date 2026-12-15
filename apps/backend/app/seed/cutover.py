# ruff: noqa: E501
from __future__ import annotations

import json
from copy import deepcopy
from pathlib import Path
from typing import Any

CUTOVER_VERSION = "fe-cutover-2026-07"

_VISIBLE_CONTENT: dict[str, dict[str, Any]] = {
    "classic": {
        "eyebrow": "QR Senova Classic / Giữ",
        "title": "Giữ một khoảng lặng mỗi ngày.",
        "lede": "Classic là điểm bắt đầu của Senova: một phần trà hương sen gọn, dễ pha và đủ chậm để hương sen tiếp tục hiện diện trong đời sống thường ngày.",
        "story": {
            "title": "Câu chuyện phía sau",
            "paragraphs": [
                "Giữ một giá trị không có nghĩa là giữ nguyên mọi hình thức cũ. Classic tạo một điểm tiếp cận đơn giản để người dùng bắt đầu nhận biết hương sen, vị trà và khoảng lặng của việc thưởng thức.",
                "Một phần trà, một chiếc cốc và vài phút được dành riêng đã đủ để biến việc pha trà thành một nhịp nghỉ có chủ đích.",
            ],
        },
        "guidance": {
            "title": "Cách bắt đầu",
            "intro": "Dành cho một tách trà hằng ngày, không cần chuẩn bị cầu kỳ.",
            "steps": [
                {
                    "label": "01",
                    "title": "Mở một phần trà",
                    "text": "Lấy một phần trà đã định lượng, giữ thao tác gọn và sạch trước khi pha.",
                },
                {
                    "label": "02",
                    "title": "Pha bằng nước nóng",
                    "text": "Dùng khoảng 180 ml nước nóng và làm theo hướng dẫn in trên bao bì của đúng phiên bản sản phẩm.",
                },
                {
                    "label": "03",
                    "title": "Chờ hương sen mở",
                    "text": "Chờ 4-5 phút để hương và vị dần ổn định trước khi thưởng thức.",
                },
                {
                    "label": "04",
                    "title": "Giữ một khoảng chậm",
                    "text": "Thưởng thức trong một khoảng nghỉ ít bị gián đoạn, rồi ghi lại cảm nhận nếu có thể.",
                },
            ],
        },
        "reflectionPrompt": "Hôm nay, bạn muốn dành tách trà này cho chính mình hay mời một người khác ngồi lại?",
    },
    "petal-pack": {
        "eyebrow": "QR Senova Petal Pack / Liên Trà Hoà Thức",
        "title": "Mở một cánh sen, bắt đầu một khoảng lặng.",
        "lede": "Quét mã QR ngay khi mở hộp để bước vào Liên Trà Hoà Thức cùng phần trà xanh Lâm Đồng đặt giữa lòng búp sen An Giang sấy khô nguyên bông.",
        "story": {
            "title": "Tinh thần Liên Trà Hoà Thức",
            "paragraphs": [
                "Liên Trà Hoà Thức không mô phỏng một nghi lễ lịch sử cụ thể. Đây là nghi thức thưởng trà đương đại gồm sáu thức do Senova thiết kế theo tinh thần sen trà giao hoà.",
                "Từ lúc quét QR mở hộp đến phút tĩnh đợi nghe chuyện và thưởng vị, văn hóa được cảm nhận trọn vẹn qua hình dáng, hương trà, thao tác và kết nối số.",
            ],
        },
        "guidance": {
            "title": "Tĩnh Quan — Khai Liên — Tức Hương — Giao Hoà — Tĩnh Đợi — Thưởng Vị",
            "intro": "Lục thức tuần tự giúp mỗi cử chỉ mở cánh, rót nước và lắng nghe chuyện Việt diễn ra chậm rãi, rõ ràng.",
            "steps": [
                {
                    "label": "Thức 01 · Tĩnh Quan",
                    "title": "Ngắm dáng sen, chạm nét mộc",
                    "text": "Lấy búp sen sấy khô nguyên bông khỏi lớp bao. Quan sát sắc cánh tự nhiên và giữ nhẹ ở phần đáy, không bóp cánh.",
                },
                {
                    "label": "Thức 02 · Khai Liên",
                    "title": "Tách nhẹ cánh ngoài, đánh thức sen",
                    "text": "Mở nhẹ một khoảng thở giữa các cánh ngoài để tầng hương hé lộ. Không tháo rời cánh sen và không lấy túi trà ra khỏi lòng búp.",
                },
                {
                    "label": "Thức 03 · Tức Hương",
                    "title": "Chậm một nhịp thở, đón hương đầu",
                    "text": "Đưa búp sen lại gần, lắng nhẹ hơi thở và ghi nhận làn hương sen An Giang quyện trà xanh Lâm Đồng trước khi chạm nước.",
                },
                {
                    "label": "Thức 04 · Giao Hoà",
                    "title": "Rót chậm để sen và trà giao hoà",
                    "text": "Đặt nguyên búp vào ly, giữ dây túi lọc bên ngoài và rót chậm 220 ml nước khoảng 85°C quanh búp.",
                },
                {
                    "label": "Thức 05 · Tĩnh Đợi",
                    "title": "Để cánh sen nở cùng chuyện Việt ngân nga",
                    "text": "Ủ tĩnh 3 phút, quan sát cánh sen dần mở trong làn nước ấm và lắng nghe câu chuyện văn hoá của lô trà.",
                },
                {
                    "label": "Thức 06 · Thưởng Vị",
                    "title": "Sen trà viên mãn, lưu giữ dư âm",
                    "text": "Thưởng sắc nước vàng thanh cùng hậu vị ngọt êm, lưu lại thức bạn nhớ nhất, xem hồ sơ truy xuất lô và gửi phản hồi.",
                },
            ],
        },
        "reflectionPrompt": "Trong sáu thức của Liên Trà Hoà Thức, khoảnh khắc nào đọng lại sâu nhất trong bạn?",
    },
    "gift-set": {
        "eyebrow": "QR Senova Gift Set / Trao",
        "title": "Một món quà có câu chuyện.",
        "lede": "Gift Set kết hợp trà hương sen, Petal Pack, hướng dẫn pha và thẻ câu chuyện trong một hành trình trao tặng thống nhất.",
        "story": {
            "title": "Giữ - Mở - Trao",
            "paragraphs": [
                "Bạn nhận được Senova Gift Set không chỉ như một hộp trà, mà như một lời mời dành thời gian cho hương sen, cho chính mình và cho người đã chuẩn bị món quà.",
                "Điều được trao đi không chỉ là sản phẩm, mà còn là thời gian chuẩn bị, sự lựa chọn có chủ đích và một lời trân trọng.",
            ],
        },
        "guidance": {
            "title": "Bắt đầu từ đâu?",
            "intro": "Mỗi thành phần trong Gift Set đảm nhiệm một vai trò trong hành trình nhận quà.",
            "steps": [
                {
                    "label": "01",
                    "title": "Đọc lời nhắn",
                    "text": "Bắt đầu bằng thông điệp đi cùng bộ quà để nhận biết dụng ý của người trao.",
                },
                {
                    "label": "02",
                    "title": "Chọn trải nghiệm",
                    "text": "Chọn Classic khi bạn muốn một tách trà gọn và quen thuộc; chọn Petal Pack khi muốn bắt đầu bằng thao tác mở cánh.",
                },
                {
                    "label": "03",
                    "title": "Pha theo hướng dẫn",
                    "text": "Dùng hướng dẫn in trên bao bì hoặc thẻ đi kèm để pha đúng phần trà bạn chọn.",
                },
                {
                    "label": "04",
                    "title": "Tiếp tục câu chuyện",
                    "text": "Sau khi thưởng thức, bạn có thể gửi phản hồi hoặc kể lại ý nghĩa món quà cho một người khác.",
                },
            ],
        },
        "reflectionPrompt": "Món quà này phù hợp nhất với dịp trao tặng nào, và điều gì làm người nhận nhớ đến nó?",
    },
}


def build_cutover_contents(seed_dir: Path) -> list[dict[str, Any]]:
    original = json.loads((seed_dir / "qr_experience_content.json").read_text(encoding="utf-8"))
    by_product = {
        item["productSlug"]: item
        for item in original
        if item.get("version") == "v1" and item.get("locale", "vi") == "vi"
    }
    result: list[dict[str, Any]] = []
    for product, visible in _VISIBLE_CONTENT.items():
        content = deepcopy(by_product[product])
        content.update(deepcopy(visible))
        content["version"] = CUTOVER_VERSION
        result.append(content)
    return result


def build_cutover_override(seed_dir: Path) -> dict[str, Any]:
    overrides = json.loads((seed_dir / "qr_batch_overrides.json").read_text(encoding="utf-8"))
    source = next(item for item in overrides if item["batchCode"] == "PP-2601-A" and item["contentVersion"] == "v1")
    result = deepcopy(source)
    result["contentVersion"] = CUTOVER_VERSION
    return result
