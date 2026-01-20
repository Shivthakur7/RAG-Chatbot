import os
from typing import List, Optional
from langchain_chroma import Chroma
from langchain_cohere import CohereEmbeddings
from langchain_core.documents import Document
from app.core.config import settings

# Persistence directory for ChromaDB
CHROMA_PATH = settings.CHROMA_DB_DIR

def get_embeddings():
    """
    Returns the embedding model.
    Using Cohere Embeddings (API)
    """
    if not settings.COHERE_API_KEY:
        raise ValueError("COHERE_API_KEY not found in environment variables")
        
    return CohereEmbeddings(model=settings.EMBEDDING_MODEL, cohere_api_key=settings.COHERE_API_KEY)

def get_vector_store(create: bool = False):
    """
    Returns the Chroma vector store. 
    If create is True, it will try to create/load it.
    """
    embedding_function = get_embeddings()
    
    if create:
         # Initialize Chroma with persistence
        vector_store = Chroma(
            persist_directory=CHROMA_PATH,
            embedding_function=embedding_function,
            collection_name="personal_knowledge"
        )
        return vector_store
    else:
        # Just load existing
        return Chroma(
            persist_directory=CHROMA_PATH,
            embedding_function=embedding_function,
            collection_name="personal_knowledge"
        )

def add_documents_to_store(documents: List[Document]):
    """
    Adds a list of documents to the vector store.
    """
    if not documents:
        return
    
    vector_store = get_vector_store(create=True)
    vector_store.add_documents(documents=documents)
    # Chroma 0.4+ persists automatically usually, but good to be safe if older APIs used
    # vector_store.persist() 

def query_vector_store(query: str, k: int = 5) -> List[Document]:
    """
    Searches the vector store for the query.
    """
    vector_store = get_vector_store(create=False)
    results = vector_store.similarity_search(query, k=k)
    return results
