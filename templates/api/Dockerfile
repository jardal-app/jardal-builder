FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 4014
CMD ["node", "index.js"]
