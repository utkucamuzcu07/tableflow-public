FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV DB_PATH=/data/tableflow.sqlite

COPY package.json ./
COPY site/ ./site/

EXPOSE 3000
CMD ["node", "site/server.cjs"]
