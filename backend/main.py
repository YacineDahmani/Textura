import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from limiter import limiter
from routers import text, encode, hash, parser

load_dotenv()

app = FastAPI(
    title="Textura API",
    description="Developer-first text workbench backend service for encoding, hashing, and regex mapping.",
    version="1.0.0"
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


def _parse_allowed_origins(raw: str) -> list[str]:
    origins = []
    for item in raw.split(","):
        origin = item.strip().rstrip("/")
        if not origin or origin == "*":
            continue
        if origin.startswith(("http://", "https://")):
            origins.append(origin)
    return origins or ["http://localhost:5173"]


allowed_origins = _parse_allowed_origins(
    os.getenv("ALLOWED_ORIGIN", "http://localhost:5173")
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    return response

# Register Router Modules
app.include_router(text.router, prefix="/api")
app.include_router(encode.router, prefix="/api")
app.include_router(hash.router, prefix="/api")
app.include_router(parser.router, prefix="/api")

@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}
