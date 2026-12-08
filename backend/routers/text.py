import logging
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field
from typing import Dict, Any
from services.text_service import TextService
from limiter import limiter

logger = logging.getLogger("textura.text")
router = APIRouter(prefix="/text", tags=["text"])


class TransformRequest(BaseModel):
    input: str = Field(..., max_length=500_000)
    options: Dict[str, Any] = Field(default_factory=dict)


@router.post("/regex")
@limiter.limit("60/minute")
def regex_endpoint(request: Request, payload: TransformRequest):
    input_str = payload.input
    options = payload.options

    pattern = options.get("pattern", "")
    replace_pattern = options.get("replacePattern", "")
    flags = options.get("flags", "")
    mode = options.get("mode", "test")
    global_match = options.get("global", True)

    if (
        not isinstance(pattern, str)
        or not isinstance(replace_pattern, str)
        or not isinstance(flags, str)
        or not isinstance(global_match, bool)
    ):
        raise HTTPException(status_code=400, detail="Invalid regex option types.")
    if mode not in ("test", "replace"):
        raise HTTPException(status_code=400, detail="Invalid regex mode. Expected 'test' or 'replace'.")

    try:
        res = TextService.test_regex(
            input_str, pattern, replace_pattern, flags, mode, global_match=global_match
        )
        return {
            "output": res["output"],
            "meta": {
                "matches": res["matches"],
                "mode": mode,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        logger.exception("Unexpected error in regex endpoint")
        raise HTTPException(status_code=500, detail="Internal server error.")
