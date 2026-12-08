FROM node:24-alpine AS web
WORKDIR /w
COPY web/package.json web/package-lock.json ./
RUN npm ci --ignore-scripts --no-fund --no-audit
COPY web .
RUN npm run build

FROM node:24-alpine
# the server has no dependencies, so npm is not needed at runtime
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx /opt/yarn* && apk upgrade --no-cache
WORKDIR /app
COPY server.mjs ./
COPY --from=web /w/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
