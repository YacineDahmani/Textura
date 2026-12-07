import logging
import os
from fastapi import APIRouter, UploadFile, File, HTTPException, Request
from services.parser_service import ParserService
from limiter import limiter

logger = logging.getLogger("textura.parser")
router = APIRouter(prefix="/parser", tags=["parser"])

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
READ_CHUNK_SIZE = 64 * 1024


async def _read_bounded(file: UploadFile, max_bytes: int) -> bytes:
    chunks = []
    total = 0
    while True:
        chunk = await file.read(READ_CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=413,
                detail="File exceeds maximum allowed size of 5MB.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


@router.post("/parse-file")
@limiter.limit("20/minute")
async def parse_file_endpoint(request: Request, file: UploadFile = File(...)):
    file_bytes = await _read_bounded(file, MAX_FILE_SIZE_BYTES)
    safe_filename = os.path.basename(file.filename or "upload.txt") or "upload.txt"

    try:
        extracted_text = ParserService.extract_text(file_bytes, safe_filename)
        return {
            "text": extracted_text,
            "filename": safe_filename,
            "size": len(file_bytes),
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except ImportError:
        logger.exception("Missing dependency while parsing file")
        raise HTTPException(
            status_code=503,
            detail="PDF parsing service is currently unavailable.",
        )
    except Exception:
        logger.exception("Unexpected error while parsing uploaded file")
        raise HTTPException(
            status_code=500,
            detail="An error occurred while parsing the file.",
        )
