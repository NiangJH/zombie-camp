#!/bin/bash
set -euo pipefail

# TapTap 小游戏打包脚本
# 用法: bash pack.sh
# 输出: zombie-camp-v1.0.0.zip (可直接上传到 TapTap 开发者后台)

VERSION="1.0.0"
OUT="zombie-camp-v${VERSION}.zip"
FILES=(game.js game.json project.config.json js images)

# 清理旧包
rm -f "$OUT"

# 打包：只包含 TapTap 运行所需的文件（不含浏览器调试文件）
if command -v zip >/dev/null 2>&1; then
  zip -r "$OUT" "${FILES[@]}" -x "*.DS_Store"
elif command -v python3 >/dev/null 2>&1; then
  python3 -m zipfile -c "$OUT" "${FILES[@]}"
else
  echo "❌ 打包失败：需要 zip 或 python3" >&2
  exit 1
fi

SIZE=$(du -h "$OUT" | cut -f1)
echo "✅ 打包完成: $OUT ($SIZE)"
echo "📦 可直接上传到 TapTap 开发者后台"
