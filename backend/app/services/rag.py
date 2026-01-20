from typing import List, Dict, Any
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnablePassthrough
from app.services.vector_store import get_vector_store
from app.core.config import settings

def format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)

def get_rag_chain(user_id: int):
    """
    Creates and returns the RAG chain with user-specific filtering.
    """
    if not settings.GROQ_API_KEY:
        raise ValueError("GROQ_API_KEY is not set. Please set it in the backend/.env file.")

    llm = ChatGroq(model_name="llama-3.3-70b-versatile", temperature=0, api_key=settings.GROQ_API_KEY)
    
    vector_store = get_vector_store(create=False)
    # Apply filter for the specific user_id
    retriever = vector_store.as_retriever(
        search_kwargs={
            "k": 5,
            "filter": {"user_id": user_id}
        }
    )

    template = """Answer the question based only on the following context:
    
    {context}
    
    Question: {question}
    
    If the answer is not in the context, say "I don't have enough information in the provided documents to answer that."
    """
    
    prompt = ChatPromptTemplate.from_template(template)
    
    chain = (
        {"context": retriever | format_docs, "question": RunnablePassthrough()}
        | prompt
        | llm
        | StrOutputParser()
    )
    
    return chain

def ask_question(question: str, user_id: int) -> str:
    """
    High-level function to ask a question to the RAG system.
    """
    chain = get_rag_chain(user_id)
    return chain.invoke(question)

def search_documents(query: str, k: int = 5) -> List[Dict[str, Any]]:
    """
    Just retrieves relevant documents without LLM answer.
    """
    vector_store = get_vector_store(create=False)
    docs = vector_store.similarity_search(query, k=k)
    return [{"content": doc.page_content, "source": doc.metadata.get("source", "unknown")} for doc in docs]
