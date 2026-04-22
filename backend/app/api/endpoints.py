import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from app.services.ingestion import process_file
from app.services.vector_store import add_documents_to_store
from app.services.rag import ask_question
from app.core.database import get_db
from app.api.auth import get_current_user
from app.models import User, Document, ChatMessage

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

class ChatRequest(BaseModel):
    query: str

class ChatResponse(BaseModel):
    answer: str
    sources: List[str] = []

from datetime import datetime

class DocumentResponse(BaseModel):
    id: int
    filename: str
    upload_date: datetime

class ChatMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    timestamp: datetime

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...), 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        file_path = os.path.join(UPLOAD_DIR, file.filename)
        
        # Save file to disk
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Process and ingest
        chunks = process_file(file_path, user_id=current_user.id)
        add_documents_to_store(chunks)
        
        # Save metadata to DB
        new_doc = Document(filename=file.filename, user_id=current_user.id)
        db.add(new_doc)
        db.commit()
        
        return {"message": f"Successfully uploaded and processed {file.filename}", "chunks": len(chunks)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # Save user query to DB
        user_msg = ChatMessage(role="user", content=request.query, user_id=current_user.id)
        db.add(user_msg)
        db.commit() # Commit to get ID and ensure persistence
        
        # Get answer from RAG
        answer = ask_question(request.query, user_id=current_user.id)
        
        # Save assistant response to DB
        bot_msg = ChatMessage(role="assistant", content=answer, user_id=current_user.id)
        db.add(bot_msg)
        db.commit()
        
        return ChatResponse(answer=answer, sources=[])
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/documents", response_model=List[DocumentResponse])
async def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Document).filter(Document.user_id == current_user.id).all()

@router.delete("/documents/{doc_id}")
async def delete_document(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    doc = db.query(Document).filter(Document.id == doc_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Optional: Delete actual file from disk
    file_path = os.path.join(UPLOAD_DIR, doc.filename)
    if os.path.exists(file_path):
        os.remove(file_path)
        
    # Optional: Remove from valid vector store (Complex, requires keeping track of IDs in Chroma)
    
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted"}

@router.get("/chat", response_model=List[ChatMessageResponse])
async def get_chat_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).order_by(ChatMessage.timestamp.asc()).all()

@router.delete("/chat")
async def clear_chat_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db.query(ChatMessage).filter(ChatMessage.user_id == current_user.id).delete()
    db.commit()
    return {"message": "Chat history cleared"}
