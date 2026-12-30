FROM python:3.11-slim

WORKDIR /app

COPY server.py ./
COPY public/ ./public/

ENV HOST=0.0.0.0
ENV PORT=8080
ENV DB_PATH=/app/data/fairview.db

RUN mkdir -p /app/data

EXPOSE 8080

CMD ["python3", "server.py"]
