# Multi-stage Rust build for timmbr-forge from monorepo root Cargo workspace context:
#   docker build -f services/forge/Dockerfile -t timmbr-forge:local .

FROM rust:1.97.1-bookworm AS builder

WORKDIR /usr/src/timmbr

RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    libssl-dev \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Cache workspace dependency builds with dummy source
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
COPY services/forge/Cargo.toml ./services/forge/Cargo.toml
RUN mkdir -p services/forge/src && echo "fn main() {}" > services/forge/src/main.rs
RUN cargo build --release -p timmbr-forge
RUN rm -rf services/forge/src

# Copy real source code and migrations
COPY services/forge/src ./services/forge/src
COPY services/forge/migrations ./services/forge/migrations

# Rebuild actual application
RUN touch services/forge/src/main.rs && cargo build --release -p timmbr-forge --bin timmbr-forge

# Stage 2: Minimal runtime image
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libssl3 \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd -g 10001 timmbr && \
    useradd -u 10001 -g timmbr -m -s /bin/bash timmbr

WORKDIR /app

COPY --from=builder /usr/src/timmbr/target/release/timmbr-forge /usr/local/bin/timmbr-forge

USER timmbr

ENV HOST=0.0.0.0
ENV PORT=8001
ENV LOG_FORMAT=json

EXPOSE 8001

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8001/health/live || exit 1

ENTRYPOINT ["/usr/local/bin/timmbr-forge"]
