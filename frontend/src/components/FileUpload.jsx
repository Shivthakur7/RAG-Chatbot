import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, File, Loader2, Trash2 } from 'lucide-react';

const FileUpload = () => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [message, setMessage] = useState('');
    const [documents, setDocuments] = useState([]);
    const [loadingDocs, setLoadingDocs] = useState(true);

    const fetchDocuments = async () => {
        try {
            const response = await axios.get('http://localhost:8000/api/documents');
            setDocuments(response.data);
        } catch (error) {
            console.error("Failed to fetch documents", error);
        } finally {
            setLoadingDocs(false);
        }
    };

    useEffect(() => {
        fetchDocuments();
    }, []);

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setMessage('');
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setMessage('');

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post('http://localhost:8000/api/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            setMessage(`Success: ${response.data.message}`);
            setFile(null);
            fetchDocuments(); // Refresh list
        } catch (error) {
            setMessage('Upload failed: ' + (error.response?.data?.detail || error.message));
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (docId) => {
        if (!window.confirm("Are you sure you want to delete this document?")) return;
        try {
            await axios.delete(`http://localhost:8000/api/documents/${docId}`);
            setDocuments(documents.filter(d => d.id !== docId));
        } catch (error) {
            alert("Failed to delete document");
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <Upload className="w-5 h-5 text-indigo-600" />
                    Upload Documents
                </h2>

                <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-indigo-400 transition-colors bg-slate-50">
                    <input
                        type="file"
                        onChange={handleFileChange}
                        className="hidden"
                        id="file-upload"
                        accept=".pdf,.docx,.txt"
                    />
                    <label
                        htmlFor="file-upload"
                        className="cursor-pointer flex flex-col items-center gap-2"
                    >
                        <File className="w-8 h-8 text-slate-400" />
                        <span className="text-sm text-slate-600">
                            {file ? file.name : "Click to upload PDF, DOCX, or TXT"}
                        </span>
                    </label>
                </div>

                {message && (
                    <div className={`mt-4 text-sm p-3 rounded-lg ${message.includes('Success')
                            ? 'bg-green-50 text-green-700 border border-green-100'
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                        {message}
                    </div>
                )}

                <button
                    onClick={handleUpload}
                    disabled={!file || uploading}
                    className="mt-4 w-full bg-indigo-600 text-white py-2 px-4 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 font-medium"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Processing...
                        </>
                    ) : (
                        'Upload & Process'
                    )}
                </button>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Your Documents</h2>
                {loadingDocs ? (
                    <div className="text-center text-slate-500 py-4"><Loader2 className="w-5 h-5 animate-spin mx-auto" /></div>
                ) : documents.length === 0 ? (
                    <p className="text-center text-slate-500 text-sm py-4">No documents uploaded yet.</p>
                ) : (
                    <ul className="space-y-2">
                        {documents.map((doc) => (
                            <li key={doc.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm">
                                <div className="flex items-center gap-2 overflow-hidden">
                                    <File className="w-4 h-4 text-slate-400 flex-shrink-0" />
                                    <span className="truncate text-slate-700" title={doc.filename}>{doc.filename}</span>
                                </div>
                                <button
                                    onClick={() => handleDelete(doc.id)}
                                    className="text-slate-400 hover:text-red-600 transition-colors p-1"
                                    title="Delete"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div >
    );
};

export default FileUpload;
