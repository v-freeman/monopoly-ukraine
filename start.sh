#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$DIR/.tools/node/bin:$PATH"
cd "$DIR"
echo "🇺🇦 Запуск «Монополія: Міста України» (http://localhost:3000)..."
npm run dev
