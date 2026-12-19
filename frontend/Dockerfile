FROM node:20-alpine AS build
WORKDIR /app
RUN apk add --no-cache py3-pip \
    && python3 -m pip install --upgrade pip setuptools --break-system-packages
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
