"""Local development & verification server that mirrors production HTTP 200 / HTTP 404 behaviour."""

from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
import uvicorn

ROOT = Path(__file__).resolve().parent
app = FastAPI()

for folder in ("css", "js", "assets"):
    target = ROOT / folder
    if target.exists():
        app.mount(f"/{folder}", StaticFiles(directory=str(target)), name=folder)


@app.api_route("/", methods=["GET", "HEAD"], response_class=HTMLResponse)
async def homepage():
    return FileResponse(ROOT / "index.html", status_code=200, media_type="text/html")


@app.api_route("/index.html", methods=["GET", "HEAD"], response_class=HTMLResponse)
async def homepage_file():
    return FileResponse(ROOT / "index.html", status_code=200, media_type="text/html")


@app.api_route("/favicon.svg", methods=["GET", "HEAD"])
async def favicon_file():
    return FileResponse(ROOT / "favicon.svg", status_code=200, media_type="image/svg+xml")


@app.api_route("/{full_path:path}", methods=["GET", "HEAD"])
async def static_or_not_found(request: Request, full_path: str):
    """Serve existing static pages with HTTP 200; serve 404.html with genuine HTTP 404 otherwise."""
    clean = full_path.strip("/")
    if clean:
        candidate = (ROOT / clean).resolve()
        try:
            candidate.relative_to(ROOT)
        except ValueError:
            candidate = None
        if candidate is not None:
            if candidate.is_file() and candidate.suffix == ".html" and candidate.name != "404.html":
                return FileResponse(candidate, status_code=200, media_type="text/html")
            index_candidate = candidate / "index.html"
            if index_candidate.is_file():
                return FileResponse(index_candidate, status_code=200, media_type="text/html")

    return FileResponse(ROOT / "404.html", status_code=404, media_type="text/html")


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
