# -*- coding: utf-8 -*-
"""把项目内嵌字体子集化并压成 woff2，减小导出 HTML 体积。

用法：python tools/build-fonts.py
输出：third_party/fonts/*.woff2（build.cjs 优先读取）

中文字面按 GB2312 一级字（3755 个常用汉字，第 16-55 区）出子集：字卡正文
写的是日常话，一级字覆盖得住；收全量 GB2312 会让三款字面一起多出约 5 MB。
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONTS = os.path.join(ROOT, "third_party", "fonts")

def chinese_charset() -> set:
    chars = set()
    for hi in range(0xB0, 0xD8):
        for lo in range(0xA1, 0xFF):
            try:
                ch = bytes([hi, lo]).decode("gb2312")
            except UnicodeDecodeError:
                continue
            chars.add(ch)
    return chars


COMMON = chinese_charset() | set(chr(c) for c in range(0x20, 0x7F))
# GB2312 第 1-9 区是全角标点/符号，一级字区间不带它们；信里“，”和“。”缺了就是硬伤。
def punctuation_charset() -> set:
    chars = set()
    for hi in range(0xA1, 0xAA):
        for lo in range(0xA1, 0xFF):
            try:
                chars.add(bytes([hi, lo]).decode("gb2312"))
            except UnicodeDecodeError:
                continue
    return chars


COMMON = chinese_charset() | punctuation_charset() | set(chr(c) for c in range(0x20, 0x7F))
COMMON |= set("　、。〈〉《》「」『』【】〔〕・ー—–…‘’“”·×÷±≈≠≤≥°′″€£¥©®™★☆❤♥✦❄❖☾")
EXTRA = set("冬日来信圣诞快乐想和你一起度过这个冬天愿你今年所遇皆温柔灯火可亲故人常在把话说包进张卡里拆开的时候刚好是给工坊雪镇夜月光森林林礼物小镇灯盏盏亮起有盏为而亮亲爱致敬落款日期标题正文送给名字照片上传替换场景预览动画制作贺卡翻开合上声音静音清屏返回编辑重播暂停保存赠送版可编辑副本图片树的样式导入导出使用说明文件许可收起添加最多张会在本机已")
CHINESE = COMMON | EXTRA


def build(src_name: str, dst_name: str, unicodes: set, label: str, flavor: str = "woff2") -> None:
    src = os.path.join(FONTS, src_name)
    dst = os.path.join(FONTS, dst_name)
    if not os.path.exists(src):
        print(f"[skip] {src} 不存在")
        return
    opts = subset.Options()
    opts.flavor = flavor
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.name_legacy = True
    opts.notdef_outline = True
    opts.recalc_bounds = True
    opts.drop_tables += ["DSIG"]
    font = subset.load_font(src, opts)
    subsetter = subset.Subsetter(options=opts)
    subsetter.populate(unicodes=sorted(ord(ch) for ch in unicodes))
    subsetter.subset(font)
    font.flavor = flavor
    font.save(dst)
    src_kb = os.path.getsize(src) / 1024
    dst_kb = os.path.getsize(dst) / 1024
    print(f"[ok] {label}: {src_name} {src_kb:.0f} KB -> {dst_name} {dst_kb:.0f} KB ({dst_kb/src_kb*100:.1f}%), {len(unicodes)} glyphs")


def main() -> int:
    latin = set(chr(c) for c in range(0x20, 0x7F)) | set("—–…‘’“”·•°′″©®™")
    build("LongCang-Regular.ttf", "LongCang-Regular.woff2", CHINESE, "中文手写体")
    build("Caveat-Variable.ttf", "Caveat-Variable.woff2", latin | set("，。！？、；："), "英文手写体")
    build("PinyonScript-Regular.ttf", "PinyonScript-Regular.woff2", latin, "标题花体")
    # 信纸字体的另外三款：硬朗手写楷、圆润手写、随手写。
    build("LXGWZhenKaiSlabGB-Regular.ttf", "LXGWZhenKaiSlabGB-Regular.woff2", CHINESE, "霞鹜臻楷 Slab")
    build("Xiaolai-Regular.ttf", "Xiaolai-Regular.woff2", CHINESE, "小赖字体")
    build("Yozai-Regular.ttf", "Yozai-Regular.woff2", CHINESE, "悠哉字体")
    return 0


if __name__ == "__main__":
    sys.exit(main())
