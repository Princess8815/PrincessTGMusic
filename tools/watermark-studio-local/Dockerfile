FROM debian:forky-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates audiowmark ffmpeg python3 python3-numpy && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server.py index.html app.js style.css ./
ENV PTG_BIND=0.0.0.0 PTG_KEY=/run/princesstg/watermark.key OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
RUN useradd --system --no-create-home checker
USER checker
ENTRYPOINT ["python3","/app/server.py"]
