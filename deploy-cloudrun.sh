#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${1:-kpj-gudang-2026}"
REGION="${2:-asia-southeast1}"
SERVICE_NAME="kartunstudio-backend"

if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "ERROR: Set GEMINI_API_KEY terlebih dahulu:"
  echo "  export GEMINI_API_KEY=\"your-api-key\""
  exit 1
fi

echo "==> Deploying ${SERVICE_NAME} ke Google Cloud Run (${PROJECT_ID} / ${REGION})..."
gcloud run deploy "${SERVICE_NAME}" \
  --source ./backend \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --timeout 600 \
  --concurrency 4 \
  --set-env-vars "APP_ENV=production,GEMINI_API_KEY=${GEMINI_API_KEY},GEMINI_TEXT_MODEL=gemini-helium,GEMINI_TTS_MODEL=gemini-3.8-flash-tts,GEMINI_VIDEO_MODEL=gemini-omni-1.2-flash"

echo ""
echo "==> Selesai! Untuk menghubungkan langsung ke https://kartunstudio-projectnew.web.app:"
echo "    cp firebase.cloudrun.json firebase.json"
echo "    npx -y firebase-tools@latest deploy --only hosting --project ${PROJECT_ID}"
