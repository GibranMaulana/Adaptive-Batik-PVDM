"""FastAPI application for the Adaptive Batik PVDM demo."""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fastapi import FastAPI, File, Form, HTTPException, UploadFile  # noqa: E402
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


app = FastAPI(title="Adaptive Batik PVDM Demo API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    return HealthResponse(status="ok", phase="phase-1-demo", branch="feat/demo")


@app.get("/api/samples", response_model=SampleCatalogResponse)
def get_samples() -> SampleCatalogResponse:
    samples = list_samples()
    return SampleCatalogResponse(count=len(samples), samples=samples)


@app.get("/api/samples/{motif}/{filename}")
def get_sample_image(motif: str, filename: str) -> FileResponse:
    try:
        path = sample_path(motif, filename)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return FileResponse(path, media_type="image/png", filename=filename)


@app.post("/api/embed", response_model=EmbedResponse)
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


@app.post("/api/embed/stream")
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


@app.post("/api/inspect", response_model=InspectResponse)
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


@app.post("/api/extract", response_model=ExtractResponse)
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
