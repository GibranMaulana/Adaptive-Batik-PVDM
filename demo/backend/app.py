"""FastAPI application for the Adaptive Batik PVDM demo."""

from __future__ import annotations

import os
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fastapi import APIRouter, FastAPI, File, Form, HTTPException, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import FileResponse, StreamingResponse  # noqa: E402

from demo.backend.schemas import (  # noqa: E402
    EmbedRequest,
    EmbedResponse,
    ExtractResponse,
    HealthResponse,
    InspectRequest,
    InspectResponse,
    SampleCatalogResponse,
    SchemeName,
)
from demo.backend.service import (  # noqa: E402
    embed_all,
    embed_stream,
    extract_candidates,
    inspect_embed_block,
    list_samples,
    load_sample,
    load_uploaded_png,
    sample_path,
)

DEFAULT_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
DEFAULT_CORS_ORIGIN_REGEX = r"https://.*\.vercel\.app"


def _parse_cors_origins(raw: str | None) -> list[str]:
    source = DEFAULT_CORS_ORIGINS if raw is None else raw
    return [origin.strip().rstrip("/") for origin in source.split(",") if origin.strip()]


def _parse_cors_origin_regex(raw: str | None) -> str | None:
    if raw is None:
        return DEFAULT_CORS_ORIGIN_REGEX
    stripped = raw.strip()
    return stripped or None


router = APIRouter()


@router.get("/")
def get_root() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "Adaptive Batik PVDM Demo API",
        "docs": "/docs",
        "health": "/api/health",
    }


@router.get("/api/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    return HealthResponse(status="ok", phase="phase-1-demo", branch="feat/demo")


@router.get("/api/samples", response_model=SampleCatalogResponse)
def get_samples() -> SampleCatalogResponse:
    samples = list_samples()
    return SampleCatalogResponse(count=len(samples), samples=samples)


@router.get("/api/samples/{motif}/{filename}")
def get_sample_image(motif: str, filename: str) -> FileResponse:
    try:
        path = sample_path(motif, filename)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return FileResponse(path, media_type="image/png", filename=filename)


@router.post("/api/embed", response_model=EmbedResponse)
def embed(request: EmbedRequest) -> EmbedResponse:
    try:
        cover = load_sample(request.motif, request.filename)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    payload = request.message.encode("utf-8")
    return EmbedResponse(
        motif=request.motif,
        filename=request.filename,
        payload_bytes=len(payload),
        results=embed_all(
            cover,
            payload,
            motif=request.motif,
            filename=request.filename,
        ),
    )


@router.post("/api/embed/stream")
def embed_streaming(request: EmbedRequest) -> StreamingResponse:
    try:
        cover = load_sample(request.motif, request.filename)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    payload = request.message.encode("utf-8")
    return StreamingResponse(
        embed_stream(cover, payload, request.motif, request.filename),
        media_type="application/x-ndjson",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/api/inspect", response_model=InspectResponse)
def inspect_embed(request: InspectRequest) -> InspectResponse:
    payload = request.message.encode("utf-8")
    try:
        return inspect_embed_block(
            motif=request.motif,
            filename=request.filename,
            payload=payload,
            scheme=request.scheme,
            row=request.row,
            col=request.col,
            block_size=request.block_size,
            exact_pair=request.exact_pair,
        )
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/api/extract", response_model=ExtractResponse)
async def extract(
    file: UploadFile = File(...),
    scheme: SchemeName | None = Form(default=None),
) -> ExtractResponse:
    raw_png = await file.read()
    try:
        image = load_uploaded_png(raw_png)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    candidates, selected_scheme, ambiguous = extract_candidates(image, scheme)
    if scheme and selected_scheme is None:
        raise HTTPException(
            status_code=422,
            detail="The selected scheme could not extract a valid UTF-8 payload.",
        )
    if not scheme and selected_scheme is None and not ambiguous:
        raise HTTPException(
            status_code=422,
            detail="No scheme produced a valid length-framed UTF-8 payload.",
        )

    return ExtractResponse(
        selected_scheme=selected_scheme,
        auto_detected=scheme is None and selected_scheme is not None,
        ambiguous=ambiguous,
        candidates=candidates,
    )


def create_app() -> FastAPI:
    application = FastAPI(title="Adaptive Batik PVDM Demo API", version="1.0.0")

    cors_origins = _parse_cors_origins(os.getenv("CORS_ORIGINS"))
    cors_origin_regex = _parse_cors_origin_regex(os.getenv("CORS_ORIGIN_REGEX"))

    application.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins,
        allow_origin_regex=cors_origin_regex,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    application.include_router(router)
    return application


app = create_app()
