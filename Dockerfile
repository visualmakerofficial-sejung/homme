# VISUAL MAKER STUDIO — 의존성 없는 Node 서버
FROM node:20-alpine
# 제품 영상 편집(자르기·전환·자막·소리·GIF)에 ffmpeg 사용
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY . .
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
