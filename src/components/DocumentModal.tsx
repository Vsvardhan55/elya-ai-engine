import React, { useState, useRef } from 'react';
import { FileText, Upload, Trash2, Check, Sparkles, BookOpen } from 'lucide-react';
import { DocumentItem } from '../types';
import { api } from '../services/api';
import { CosmicButton, CosmicModal } from './cosmic';

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: DocumentItem[];
  onDocumentUploaded: (doc: DocumentItem) => void;
  onDocumentDeleted: (id: string) => void;
  onAttachDocument: (doc: DocumentItem) => void;
  attachedDocId?: string | null;
}

export const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB
const SUPPORTED_EXT_RE = /\.(pdf|txt|md|markdown|csv|json|ts|js|py|html)$/i;

export function validateDocumentFile(file: File): string | null {
  if (file.size > MAX_DOC_BYTES) {
    return `"${file.name}" is larger than 5 MB. Please choose a file under 5 MB.`;
  }
  const hasSupportedExt = SUPPORTED_EXT_RE.test(file.name);
  const hasSupportedMime =
    file.type.startsWith('text/') ||
    file.type === 'application/pdf' ||
    file.type === 'application/json';
  if (!hasSupportedExt && !hasSupportedMime) {
    return `Unsupported file type. Supported formats: PDF, TXT, Markdown, CSV, JSON, and code files.`;
  }
  return null;
}

export async function extractDocumentText(file: File): Promise<string> {
  const validationError = validateDocumentFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  if (
    file.type.includes('text') ||
    file.name.endsWith('.md') ||
    file.name.endsWith('.markdown') ||
    file.name.endsWith('.json') ||
    file.name.endsWith('.ts') ||
    file.name.endsWith('.js') ||
    file.name.endsWith('.py') ||
    file.name.endsWith('.csv') ||
    file.name.endsWith('.html')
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
    <CosmicModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      title="Attach a Document"
      subtitle="PDF, TXT, Markdown, CSV, JSON, or code files up to 5 MB."
      icon={
        <div className="p-2 rounded-xl bg-[#22D3EE]/18 border border-[#22D3EE]/40 text-[#22D3EE]">
          <FileText className="w-4 h-4" />
        </div>
      }
    >
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {uploadError && (
          <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/45 text-rose-200 text-xs font-medium">
            {uploadError}
          </div>
        )}

        {/* Cosmic Dropzone */}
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
              ? 'border-[#22D3EE] bg-[#1D1845]/90 shadow-[0_0_24px_rgba(34,211,238,0.22)]'
              : 'border-[rgba(139,92,246,0.34)] hover:border-[#22D3EE]/65 bg-[#0B1026]/80'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.markdown,.json,.csv,.py,.ts,.js,.html"
            onChange={e => {
              if (e.target.files && e.target.files[0]) {
                handleFileUpload(e.target.files[0]);
              }
            }}
            className="hidden"
          />
          <div className="w-11 h-11 rounded-2xl bg-[#17142D] border border-[rgba(139,92,246,0.35)] flex items-center justify-center mb-2.5 text-[#22D3EE] shadow-md">
            <Upload className="w-5 h-5" />
          </div>
          <p className="text-sm font-bold text-[#F8FAFC]">
            {isUploading ? 'Reading file...' : 'Click or drop a file here'}
          </p>
          <p className="text-xs text-[#A5B4CC] mt-1">
            Supports PDF, TXT, Markdown, JSON, CSV, and code files (max 5 MB)
          </p>
        </div>

        {/* Saved Documents */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-extrabold text-[#A5B4CC]">
            Saved Documents ({documents.length})
          </h3>

          {documents.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#A5B4CC] border border-[rgba(139,92,246,0.22)] rounded-2xl bg-[#0B1026]/65">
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
                        ? 'bg-[#1D1845] border-[#22D3EE]'
                        : 'bg-[#0B1026]/85 hover:bg-[#1A163B] border-[rgba(139,92,246,0.24)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-xl bg-[#17142D] border border-[rgba(139,92,246,0.28)] text-[#22D3EE] shrink-0">
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#F8FAFC] truncate">{doc.name}</p>
                        <div className="flex items-center gap-2 text-[11px] text-[#A5B4CC] mt-0.5 tabular-nums">
                          <span>{Math.ceil(doc.fileSize / 1024)} KB</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <CosmicButton
                        type="button"
                        variant={isAttached ? 'secondary' : 'primary'}
                        size="xs"
                        onClick={e => {
                          e.stopPropagation();
                          onAttachDocument(doc);
                          onClose();
                        }}
                      >
                        {isAttached ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Attached</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Attach</span>
                          </>
                        )}
                      </CosmicButton>

                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onDocumentDeleted(doc.id);
                          if (selectedDoc?.id === doc.id) setSelectedDoc(null);
                        }}
                        className="p-1.5 rounded-xl text-[#A5B4CC] hover:text-rose-400 hover:bg-[#17142D] transition-colors cursor-pointer"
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
          <div className="space-y-2 border-t border-[rgba(139,92,246,0.22)] pt-4">
            <div className="flex items-center justify-between text-xs text-[#A5B4CC]">
              <span className="font-bold text-[#F8FAFC]">{selectedDoc.name}</span>
              <span className="tabular-nums">{selectedDoc.textContent.length} characters</span>
            </div>
            <div className="p-3 rounded-xl bg-[#070716] border border-[rgba(139,92,246,0.24)] text-xs font-mono text-[#F8FAFC] max-h-40 overflow-y-auto whitespace-pre-wrap leading-relaxed select-text">
              {selectedDoc.textContent.slice(0, 2500)}
              {selectedDoc.textContent.length > 2500 && '\n\n... [Preview truncated]'}
            </div>
          </div>
        )}
      </div>
    </CosmicModal>
  );
};
