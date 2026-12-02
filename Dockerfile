FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build
RUN npx tsc -p server/tsconfig.json
EXPOSE 4000
CMD ["node", "dist-server/index.js"]
