# Stage 1: Build React aplikaciju
FROM node:18-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Optional Sentry config, baked into the bundle at build time (empty = disabled)
ARG REACT_APP_SENTRY_DSN=
ARG REACT_APP_SENTRY_ENVIRONMENT=production
ENV REACT_APP_SENTRY_DSN=$REACT_APP_SENTRY_DSN \
    REACT_APP_SENTRY_ENVIRONMENT=$REACT_APP_SENTRY_ENVIRONMENT
RUN npm run build

# Stage 2: Nginx servira statičke fajlove
FROM nginx:alpine

# Ukloni default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Kopiraj naš nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Kopiraj build output
COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
