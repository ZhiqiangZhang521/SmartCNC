import os, json, base64
from fastapi import FastAPI
from fastapi.responses import HTMLResponse, FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from agent import process_message_sync

app = FastAPI(title="SmartCNC Agent Platform")

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frontend_dir = os.path.join(base_dir, "frontend")
export_dir = os.path.join(base_dir, "SmartCNC-files")
os.makedirs(export_dir, exist_ok=True)

class ChatRequest(BaseModel):
    message: str
    phase: str = "requirement"
    history: List[Dict[str, str]] = []
    context: Dict[str, Any] = {}
    model: str = "deepseek-chat"

class SaveReportRequest(BaseModel):
    filename: str
    content: str
    encoding: str = "utf-8"  # "utf-8" for text, "base64" for binary

@app.get("/", response_class=HTMLResponse)
async def read_index():
    with open(os.path.join(frontend_dir, "index.html"), 'r', encoding='utf-8') as f:
        return f.read()

@app.get("/styles.css")
async def serve_css():
    return FileResponse(os.path.join(frontend_dir, "styles.css"), media_type="text/css")

@app.get("/app.js")
async def serve_js():
    return FileResponse(os.path.join(frontend_dir, "app.js"), media_type="application/javascript")

# 挂载 assets 文件夹供前端访问图片资源
app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dir, "assets")), name="assets")

@app.post("/chat")
async def chat_endpoint(req: ChatRequest):
    """同步调用 Agent，返回完整 JSON 结果"""
    result = await process_message_sync(req.message, req.phase, req.history, req.context, req.model)
    return JSONResponse(content=result)

@app.post("/save-report")
async def save_report(req: SaveReportRequest):
    """保存报告文件到 SmartCNC-files 目录"""
    safe_name = req.filename.replace("/", "_").replace("\\", "_")
    filepath = os.path.join(export_dir, safe_name)
    try:
        if req.encoding == "base64":
            with open(filepath, "wb") as f:
                f.write(base64.b64decode(req.content))
        else:
            with open(filepath, "w", encoding="utf-8") as f:
                f.write(req.content)
        print(f"[Export] 已保存: {filepath}")
        return JSONResponse(content={"success": True, "path": filepath, "filename": safe_name})
    except Exception as e:
        print(f"[Export] 保存失败: {e}")
        return JSONResponse(content={"success": False, "error": str(e)}, status_code=500)

@app.get("/list-files")
async def list_files():
    """列出 SmartCNC-files 目录下的所有文件"""
    files = []
    for f in os.listdir(export_dir):
        fp = os.path.join(export_dir, f)
        if os.path.isfile(fp):
            files.append({"name": f, "size": os.path.getsize(fp), "time": os.path.getmtime(fp)})
    files.sort(key=lambda x: x["time"], reverse=True)
    return JSONResponse(content=files)

# 静态服务：让已保存的报告可通过浏览器直接打开
app.mount("/files", StaticFiles(directory=export_dir), name="exported-files")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
