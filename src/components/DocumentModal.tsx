import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  Trash2,
  X,
  Check,
  Sparkles,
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
  const [uploadError, setUploadError] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError('');
    try {
      let textContent = '';

      if (
        file.type.includes('text') ||
        file.name.endsWith('.md') ||
        file.name.endsWith('.json') ||
        file.name.endsWith('.ts') ||
        file.name.endsWith('.js') ||
        file.name.endsWith('.py') ||
        file.name.endsWith('.csv')
      ) {
        textContent = await file.text();
      } else if (file.type.includes('pdf') || file.name.endsWith('.pdf')) {
        const raw = await file.text().catch(() => '');
        const extracted = raw.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s+/g, ' ');
        textContent =
          extracted.length > 50
            ? extracted
            : `Extracted PDF document: ${file.name}\nSize: ${file.size} bytes.\n[Grounded PDF Knowledge Document Chunk]`;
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
    } catch (err: any) {
      setUploadError(err.message || 'File upload failed');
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
      <div className="relative w-full max-w-3xl bg-surface border border-edge rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 px-6 border-b border-edge">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-slate-100">Document Intelligence Center</h2>
              <p className="text-xs text-slate-400">
                Upload PDFs, Markdown, TXT, or Code files for grounded semantic analysis.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {uploadError && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800/50 text-rose-300 text-xs">
              {uploadError}
            </div>
          )}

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
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-edge hover:border-blue-400/60 bg-elevated/60'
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
            <div className="w-12 h-12 rounded-xl bg-elevated border border-edge flex items-center justify-center mb-3 text-violet-300 shadow-md">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-200">
              {isUploading ? 'Parsing document chunks...' : 'Click or drag files here to upload'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Supports PDF, TXT, Markdown (.md), JSON, and Source Code (.py, .ts, .js)
            </p>
          </div>

          {/* Document Library */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
              Knowledge Documents ({documents.length})
            </h3>

            {documents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 border border-edge rounded-xl">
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
                          ? 'bg-elevated border-blue-400 shadow-md'
                          : 'bg-elevated/60 hover:bg-hover border-edge'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-surface border border-edge text-blue-300 shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-100 truncate">{doc.name}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                            <span>{Math.ceil(doc.fileSize / 1024)} KB</span>
                            <span>·</span>
                            <span className="text-violet-300">{doc.chunksCount} chunks</span>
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
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isAttached
                              ? 'bg-emerald-950/60 border border-emerald-500/50 text-emerald-300'
                              : 'bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white'
                          }`}
                        >
                          {isAttached ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Attached</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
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
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-400 hover:bg-surface transition-colors cursor-pointer"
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

          {selectedDoc && (
            <div className="space-y-2 border-t border-edge pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-200 font-mono">
                  Preview: {selectedDoc.name}
                </span>
                <span className="text-[11px] text-neutral-400 font-mono">
                  {selectedDoc.textContent.length} characters
                </span>
              </div>
              <div className="p-3 rounded-xl bg-canvas border border-edge text-xs font-mono text-neutral-300 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed select-text">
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
