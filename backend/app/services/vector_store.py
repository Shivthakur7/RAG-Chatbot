import os
import time
from typing import List, Optional
from langchain_pinecone import PineconeVectorStore
from langchain_cohere import CohereEmbeddings
from langchain_core.documents import Document
from pinecone import Pinecone, ServerlessSpec
from app.core.config import settings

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
    Returns the Pinecone vector store.
    """
    if not settings.PINECONE_API_KEY:
        raise ValueError("PINECONE_API_KEY not found in environment variables")

    # Initialize Pinecone Client
    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    
    index_name = settings.PINECONE_INDEX_NAME

    # Create index if not exists (only if 'create' flag is sort of implied, or check existence)
    # Note: Pinecone free tier allows 1 index.
    existing_indexes = [i.name for i in pc.list_indexes()]
    
    if index_name not in existing_indexes:
        if create:
           # Create Serverless Index (AWS/us-east-1 is standard for Free Tier)
           pc.create_index(
               name=index_name,
               dimension=1024, # Cohere embed-english-v3.0 is 1024
               metric="cosine",
               spec=ServerlessSpec(cloud="aws", region="us-east-1")
           )
           # Wait for index to be ready
           while not pc.describe_index(index_name).status['ready']:
               time.sleep(1)
        else:
            # If not create and not found, technically we should error or return empty, 
            # but usually we want it to exist.
            pass

    embedding_function = get_embeddings()
    
    return PineconeVectorStore(
        index_name=index_name,
        embedding=embedding_function,
        pinecone_api_key=settings.PINECONE_API_KEY
    )

def add_documents_to_store(documents: List[Document]):
    """
    Adds a list of documents to the vector store.
    """
    if not documents:
        return
    
    # We pass create=True to ensure index exists
    vector_store = get_vector_store(create=True)
    vector_store.add_documents(documents=documents)

def query_vector_store(query: str, k: int = 5) -> List[Document]:
    """
    Searches the vector store for the query.
    """
    vector_store = get_vector_store(create=False)
    results = vector_store.similarity_search(query, k=k)
    return results
