FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
COPY backend/requirements.txt ./requirements.txt
RUN python -m pip install --upgrade pip setuptools \
    && pip install --no-cache-dir -r requirements.txt
COPY backend/app ./app
COPY ml/pattern_model.joblib /ml/pattern_model.joblib
COPY ml/hybrid_threshold.json /ml/hybrid_threshold.json
RUN useradd --create-home --uid 10001 appuser \
    && chown -R appuser:appuser /app /ml
USER appuser
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=2)"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
