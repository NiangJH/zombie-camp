#!/bin/bash
# TapTap 小游戏打包脚本
# 用法: bash pack.sh
# 输出: zombie-camp-v1.0.0.zip (可直接上传到 TapTap 开发者后台)

VERSION="1.0.0"
OUT="zombie-camp-v${VERSION}.zip"

# 清理旧包
rm -f "$OUT"

# 打包：只包含 TapTap 运行所需的文件（不含浏览器调试文件）
zip -r "$OUT" \
  game.js \
  game.json \
  project.config.json \
  js/ \
  -x "*.DS_Store"

SIZE=$(du -h "$OUT" | cut -f1)
echo "✅ 打包完成: $OUT ($SIZE)"
echo "📦 可直接上传到 TapTap 开发者后台"
