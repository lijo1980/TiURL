FROM node:24-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
COPY . .
RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/worker ./worker
COPY --from=build --chown=node:node /app/lib/email.mjs ./lib/email.mjs
COPY --from=build --chown=node:node /app/lib/monitoring.mjs ./lib/monitoring.mjs
COPY --from=dependencies --chown=node:node /app/node_modules/nodemailer ./node_modules/nodemailer

USER node
EXPOSE 3000
CMD ["node", "server.js"]
