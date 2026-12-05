# ==============================================================================
# DermAI Backend Dockerfile - Production Container (FastAPI + OpenCV + PyTorch CPU)
# ==============================================================================

FROM python:3.12-slim

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app

WORKDIR /app

# Install system dependencies required for OpenCV, image operations, curl, and TrueType PDF fonts
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    fonts-dejavu-core \
    libgl1 \
    libglib2.0-0 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency manifests and install CPU PyTorch/TorchVision + FastAPI requirements
COPY requirements.txt requirements-dl.txt ./
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu -r requirements-dl.txt \
    && pip install --no-cache-dir -r requirements.txt

# Copy application source code
COPY app ./app
COPY models ./models

# Create persistent storage mount points
RUN mkdir -p /app/app/data /app/app/data/uploads /app/models

# Expose backend API port
EXPOSE 8000

# Container healthcheck targeting the clinical health check endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://127.0.0.1:8000/api/v1/health || exit 1

# Single Uvicorn worker preserves thread-locked JSON storage consistency
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
