# Grok Studio 실사 웹앱 — 의존성 없는 Node 서버
FROM node:20-alpine
# 제품 영상 편집(컷 자르기·이어 붙이기·GIF)에 ffmpeg 사용
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY . .
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
