import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  X,
  FileCheck,
  Check,
  Sparkles,
  Search,
  BookOpen,
} from 'lucide-react';
import { DocumentItem } from '../types';
import { api } from '../services/api';

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onDocumentDeleted: (id: string) => void;
  onAttachDocument: (doc: DocumentItem) => void;
  attachedDocId?: string | null;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  isOpen,
  onClose,
  documents,
  onDocumentUploaded,
  onDocumentDeleted,
  onAttachDocument,
  attachedDocId,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    try {
      let textContent = '';

      if (file.type.includes('text') || file.name.endsWith('.md') || file.name.endsWith('.json') || file.name.endsWith('.ts') || file.name.endsWith('.js') || file.name.endsWith('.py')) {
        textContent = await file.text();
      } else if (file.type.includes('pdf') || file.name.endsWith('.pdf')) {
        // PDF parser: Extract text or read text stream
        const raw = await file.text().catch(() => '');
        // Clean basic ascii/strings from pdf stream
        const extracted = raw.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s+/g, ' ');
        textContent = extracted.length > 50 ? extracted : `Extracted PDF document: ${file.name}\nSize: ${file.size} bytes.\n[Grounded PDF Knowledge Document Chunk]`;
      } else {
        textContent = await file.text().catch(() => `Uploaded file: ${file.name}`);
      }

      const newDoc = await api.uploadDocument({
        name: file.name,
        textContent,
        mimeType: file.type || 'text/plain',
        fileSize: file.size,
      });

      onDocumentUploaded(newDoc);
      setSelectedDoc(newDoc);
    } catch (err) {
      console.error('File upload failed:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-3xl bg-neutral-950 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-neutral-850">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/60 border border-cyan-800/40 text-cyan-400">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-100">Document Intelligence Center</h2>
              <p className="text-xs text-neutral-400">
                Upload PDFs, Markdown, TXT, or Code files for grounded semantic analysis.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-850 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Dropzone */}
          <div
            onDragOver={e => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-cyan-400 bg-cyan-950/20'
                : 'border-neutral-800 hover:border-neutral-700 bg-neutral-900/40'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.json,.csv,.py,.ts,.js,.html"
              onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-xl bg-neutral-850 flex items-center justify-center mb-3 text-cyan-400 shadow-md">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-neutral-200">
              {isUploading ? 'Parsing document chunks...' : 'Click or drag files here to upload'}
            </p>
            <p className="text-xs text-neutral-500 mt-1">
              Supports PDF, TXT, Markdown (.md), JSON, and Source Code (.py, .ts, .js)
            </p>
          </div>

          {/* Document Library Table / Cards */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider font-mono">
              Knowledge Documents ({documents.length})
            </h3>

            {documents.length === 0 ? (
              <div className="p-8 text-center text-xs text-neutral-500 border border-neutral-850 rounded-xl">
                No documents uploaded yet. Upload a document to ask questions and extract insights.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5">
                {documents.map(doc => {
                  const isAttached = attachedDocId === doc.id;
                  const isSelected = selectedDoc?.id === doc.id;

                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc)}
                      className={`p-3.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-neutral-900 border-cyan-700/60 shadow-md'
                          : 'bg-neutral-900/60 hover:bg-neutral-850 border-neutral-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-neutral-800 text-cyan-400 shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-neutral-200 truncate">{doc.name}</p>
                          <div className="flex items-center gap-2 text-[10px] text-neutral-500 font-mono mt-0.5">
                            <span>{Math.ceil(doc.fileSize / 1024)} KB</span>
                            <span>·</span>
                            <span>{doc.chunksCount} chunks</span>
                            <span>·</span>
                            <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            onAttachDocument(doc);
                            onClose();
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isAttached
                              ? 'bg-emerald-950/60 border border-emerald-700/50 text-emerald-400 font-semibold'
                              : 'bg-cyan-950/60 hover:bg-cyan-900/70 border border-cyan-800/50 text-cyan-300'
                          }`}
                        >
                          {isAttached ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Attached</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Attach to Chat</span>
                            </>
                          )}
                        </button>

                        <button
                          onClick={e => {
                            e.stopPropagation();
                            onDocumentDeleted(doc.id);
                            if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                          }}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Delete document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Document Content Preview */}
          {selectedDoc && (
            <div className="space-y-2 border-t border-neutral-850 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-300 font-mono">
                  Preview: {selectedDoc.name}
                </span>
                <span className="text-[11px] text-neutral-500 font-mono">
                  {selectedDoc.textContent.length} characters
                </span>
              </div>
              <div className="p-3 rounded-xl bg-neutral-900/90 border border-neutral-800 text-xs font-mono text-neutral-300 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed select-text">
                {selectedDoc.textContent.slice(0, 3000)}
                {selectedDoc.textContent.length > 3000 && '\n\n... [Content truncated for preview]'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
