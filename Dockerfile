FROM node:22-alpine

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    MEMORY_DIR=/data

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY src ./src
RUN mkdir -p /data && chown -R node:node /app /data

USER node
EXPOSE 8787
CMD ["npm", "start"]
