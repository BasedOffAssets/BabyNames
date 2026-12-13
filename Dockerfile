# Playwright image ships Chromium; the version must match the playwright npm package.
FROM mcr.microsoft.com/playwright:v1.49.1-jammy
WORKDIR /app
ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
CMD ["node", "src/index.js"]
