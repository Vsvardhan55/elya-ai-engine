import React, { useState, useRef } from 'react';
import { FileText, Upload, Trash2, X, Check, Sparkles, BookOpen } from 'lucide-react';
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

export async function extractDocumentText(file: File): Promise<string> {
  if (
    file.type.includes('text') ||
    file.name.endsWith('.md') ||
    file.name.endsWith('.json') ||
    file.name.endsWith('.ts') ||
    file.name.endsWith('.js') ||
    file.name.endsWith('.py') ||
    file.name.endsWith('.csv')
  ) {
    return file.text();
  }
  if (file.type.includes('pdf') || file.name.endsWith('.pdf')) {
    const raw = await file.text().catch(() => '');
    const extracted = raw.replace(/[^\x20-\x7E\n]/g, ' ').replace(/\s+/g, ' ').trim();
    return extracted.length > 50
      ? extracted
      : `Uploaded PDF document: ${file.name} (${Math.ceil(file.size / 1024)} KB).`;
  }
  return file.text().catch(() => `Uploaded file: ${file.name}`);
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
      const textContent = await extractDocumentText(file);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#40334F]/40 dark:bg-black/75 backdrop-blur-md animate-fadeIn select-none">
      <div className="relative w-full max-w-2xl bg-surface border border-edge rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-edge">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#B9DDF5]/45 dark:bg-[#B9DDF5]/20 text-ink">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-ink">Attach a Document</h2>
              <p className="text-xs text-ink-muted">
                Upload a TXT, Markdown, PDF, CSV, or code file to chat with ELYA about it.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close document picker"
            className="p-1.5 rounded-xl text-ink-muted hover:text-ink hover:bg-hover transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {uploadError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-200 text-xs">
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
            className={`border-2 border-dashed rounded-2xl p-7 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-cta bg-elevated'
                : 'border-edge hover:border-cta/60 bg-elevated/60'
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
            <div className="w-11 h-11 rounded-2xl bg-surface border border-edge flex items-center justify-center mb-2.5 text-cta shadow-xs">
              <Upload className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-ink">
              {isUploading ? 'Reading file...' : 'Click or drop a file here'}
            </p>
            <p className="text-xs text-ink-muted mt-1">
              Supports PDF, TXT, Markdown, JSON, CSV, and code files
            </p>
          </div>

          {/* Saved Documents */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold text-ink-muted">
              Saved Documents ({documents.length})
            </h3>

            {documents.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted border border-edge rounded-2xl bg-elevated/40">
                No documents uploaded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {documents.map(doc => {
                  const isAttached = attachedDocId === doc.id;
                  const isSelected = selectedDoc?.id === doc.id;

                  return (
                    <div
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc)}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-elevated border-cta'
                          : 'bg-elevated/60 hover:bg-hover border-edge'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-xl bg-surface border border-edge text-cta shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{doc.name}</p>
                          <div className="flex items-center gap-2 text-[11px] text-ink-muted mt-0.5 tabular-nums">
                            <span>{Math.ceil(doc.fileSize / 1024)} KB</span>
                            <span aria-hidden="true">·</span>
                            <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            onAttachDocument(doc);
                            onClose();
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isAttached
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-400/50 text-emerald-800 dark:text-emerald-300'
                              : 'bg-cta hover:bg-cta-hover text-white'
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
                              <span>Attach</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            onDocumentDeleted(doc.id);
                            if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                          }}
                          className="p-1.5 rounded-xl text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 hover:bg-surface transition-colors cursor-pointer"
                          title="Delete document"
                          aria-label="Delete document"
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
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span className="font-bold text-ink">{selectedDoc.name}</span>
                <span className="tabular-nums">{selectedDoc.textContent.length} characters</span>
              </div>
              <div className="p-3 rounded-xl bg-canvas border border-edge text-xs font-mono text-ink max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed select-text">
                {selectedDoc.textContent.slice(0, 2500)}
                {selectedDoc.textContent.length > 2500 && '\n\n... [Preview truncated]'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
