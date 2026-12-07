import logging
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import Dict, Any
from services.hash_service import HashService
from limiter import limiter

logger = logging.getLogger("textura.hash")
router = APIRouter(prefix="/hash", tags=["hash"])


class TransformRequest(BaseModel):
    input: str = Field(..., max_length=500_000)
    options: Dict[str, Any] = Field(default_factory=dict)


@router.post("/generate")
@limiter.limit("30/minute")
def generate_hash_endpoint(request: Request, payload: TransformRequest):
    input_str = payload.input
    try:
        hashes = HashService.generate_all_hashes(input_str)
        return {"output": hashes, "meta": {}}
    except Exception:
        logger.exception("Unexpected error in hash endpoint")
        raise HTTPException(status_code=500, detail="Hash generation failed.")
