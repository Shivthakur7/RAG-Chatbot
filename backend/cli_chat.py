import os
import sys

# Add the backend directory to sys.path so we can import app modules
sys.path.append(os.path.join(os.path.dirname(__file__)))

from app.services.ingestion import process_file
from app.services.vector_store import add_documents_to_store, query_vector_store
from app.services.rag import ask_question, search_documents
from app.core.config import settings

def main():
    print("Welcome to Personal AI Knowledge Assistant CLI")
    print("============================================")
    
    while True:
        print("\nOptions:")
        print("1. Ingest a document")
        print("2. Ask a question")
        print("3. Exit")
        
        choice = input("Enter choice (1/2/3): ").strip()
        
        if choice == "1":
            print("Enter full path to the file (PDF, DOCX, TXT):")
            # For simplicity, let user paste path without quotes if possible, 
            # but python input reads line.
            file_path = input("Path: ").strip().strip('"').strip("'")
            
            if os.path.exists(file_path):
                print(f"Processing {file_path}...")
                try:
                    chunks = process_file(file_path)
                    print(f"Split into {len(chunks)} chunks.")
                    add_documents_to_store(chunks)
                    print("Successfully added to vector store.")
                except Exception as e:
                    print(f"Error processing file: {e}")
            else:
                print("File not found.")
                
        elif choice == "2":
            if not settings.OPENAI_API_KEY:
                print("Error: OPENAI_API_KEY not set in backend/.env")
                print("Retrieval only mode...")
                query = input("\nEnter your query: ")
                results = search_documents(query)
                for i, res in enumerate(results):
                    print(f"\n--- Result {i+1} ---")
                    print(res['content'][:200] + "...")
                    print(f"Source: {res['source']}")
                continue

            query = input("\nEnter your question: ")
            print("Thinking...")
            try:
                answer = ask_question(query)
                print("\nAnswer:")
                print(answer)
            except Exception as e:
                print(f"Error asking question: {e}")
                
        elif choice == "3":
            print("Goodbye!")
            break
        else:
            print("Invalid choice.")

if __name__ == "__main__":
    main()
