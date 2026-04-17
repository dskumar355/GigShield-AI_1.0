FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Build/load ML artifacts during image build for faster cold start.
RUN python -c "from app.ml.train_models import ensure_models; ensure_models()"

EXPOSE 5000

CMD ["python", "run.py"]
