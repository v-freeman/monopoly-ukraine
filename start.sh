#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$DIR/.tools/node/bin:$PATH"
cd "$DIR"

echo "🇺🇦 Запуск «Монополія: Міста України» (Локальний режим + Онлайн-сервер кімнат)..."
echo "   Відкрийте на ПК: http://localhost:3000"
echo "   Для гри з друзями зі смартфонів: створіть Онлайн-кімнату і відскануйте QR-код!"
echo ""
npm run dev
