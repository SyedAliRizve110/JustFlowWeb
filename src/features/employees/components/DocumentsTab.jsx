import { useRef, useState } from 'react';
import { CheckCircle2, Download, FileText, Trash2, Upload } from 'lucide-react';
import { downloadEmployeeDocumentApi } from '@/features/employees/api/documents.api';
import { useDocumentMutations, useEmployeeDocuments } from '@/features/employees/hooks/useEmployeeProfile';
import { formatUtcIsoDate } from '@/shared/lib/dateUtils';
import { DOCUMENT_TYPE_OPTIONS, DocumentType } from '@/shared/lib/enums';
import { DOCUMENT_ACCEPT, formatFileSize, validateDocumentFile } from '@/shared/lib/fileValidators';
import { Button, Card, CardContent, CardHeader, ConfirmDialog, EmptyState, SkeletonCard, StatusBadge } from '@/shared/ui';

export function DocumentsTab({ employeeId, canUpload, canDelete, canVerify }) {
  const { data: docs = [], isLoading, isError, error } = useEmployeeDocuments(employeeId);
  const { uploadMutation, deleteMutation, verifyMutation } = useDocumentMutations(employeeId);

  const fileInputRef = useRef(null);
  const [documentType, setDocumentType] = useState(DocumentType.AadharCard);
  const [selectedFile, setSelectedFile] = useState(null);
  const [docError, setDocError] = useState('');
  const [downloadingId, setDownloadingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [verifyTarget, setVerifyTarget] = useState(null);
  const verifiedCount = docs.filter((d) => d.isVerified).length;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const check = validateDocumentFile(file);
    if (!check.valid) {
      setDocError(check.reason);
      setSelectedFile(null);
      return;
    }
    setDocError('');
    setSelectedFile(file);
  };

  const handleUpload = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setDocError('Please select a document file (PDF, JPG, PNG, DOC, DOCX up to 10 MB).');
      return;
    }
    setDocError('');
    uploadMutation.mutate(
      { file: selectedFile, documentType },
      {
        onSuccess: () => {
          setSelectedFile(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        },
        onError: (err) => setDocError(err?.message || 'Unable to upload document.'),
      }
    );
  };

  const handleDownload = async (doc) => {
    setDocError('');
    setDownloadingId(doc.id);
    try {
      await downloadEmployeeDocumentApi({
        employeeId,
        documentId: doc.id,
        fileName: doc.fileName || doc.documentType,
      });
    } catch (err) {
      setDocError(err?.message || 'Unable to download document.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) return <SkeletonCard lines={4} />;

  return (
    <>
      <Card>
        <CardHeader
          title="Document Vault"
          subtitle="PDF, JPG, PNG, DOC, DOCX · Max 10 MB"
          action={
            docs.length > 0 ? (
              <StatusBadge variant={verifiedCount === docs.length ? 'success' : 'info'}>
                {verifiedCount} / {docs.length} Verified
              </StatusBadge>
            ) : null
          }
        />
        <CardContent className="space-y-4">
          {(docError || isError) && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {docError || error?.message || 'Unable to load documents.'}
            </div>
          )}

          {canUpload && (
            <form onSubmit={handleUpload} className="flex flex-col gap-2.5 rounded-xl border border-hairline bg-slate-50/70 p-3 sm:flex-row sm:items-end">
              <label className="block flex-1 space-y-1 text-xs">
                <span className="font-medium text-slate-700">Document Type</span>
                <select
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="w-full rounded-lg border border-hairline bg-white px-2.5 py-1.5 text-slate-900"
                >
                  {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>

              <label className="block flex-1 space-y-1 text-xs">
                <span className="font-medium text-slate-700">File</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={DOCUMENT_ACCEPT}
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-md file:border-0 file:bg-aqua-50 file:px-2.5 file:py-1.5 file:text-xs file:font-medium file:text-aqua-700"
                />
              </label>

              <Button type="submit" size="sm" isLoading={uploadMutation.isPending}>
                <Upload className="h-3.5 w-3.5" /> Upload
              </Button>
            </form>
          )}

          {docs.length === 0 ? (
            <EmptyState icon={FileText} title="No documents uploaded" description="Upload identity, tax, or onboarding documents to your vault." />
          ) : (
            <ul className="divide-y divide-hairline">
              {docs.map((doc) => (
                <li key={doc.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{doc.fileName || doc.documentType}</p>
                      <StatusBadge variant={doc.isVerified ? 'success' : 'warning'}>
                        {doc.isVerified ? 'Verified' : 'Pending'}
                      </StatusBadge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {doc.documentType}
                      {doc.fileSize ? ` · ${formatFileSize(doc.fileSize)}` : ''}
                      {doc.uploadedAt ? ` · Uploaded ${formatUtcIsoDate(doc.uploadedAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button size="sm" variant="secondary" isLoading={downloadingId === doc.id} onClick={() => handleDownload(doc)}>
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                    {canVerify && !doc.isVerified && (
                      <Button size="sm" variant="secondary" onClick={() => setVerifyTarget(doc)}>
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-emerald-600" /> Verify
                      </Button>
                    )}
                    {canDelete && (
                      <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(doc)} aria-label="Delete document">
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        onOpenChange={(open) => !open && setVerifyTarget(null)}
        title="Verify Document"
        description={`Mark "${verifyTarget?.fileName || verifyTarget?.documentType}" as verified?`}
        confirmLabel="Verify"
        confirmVariant="primary"
        isPending={verifyMutation.isPending}
        onConfirm={() => {
          verifyMutation.mutate(verifyTarget.id, {
            onSuccess: () => setVerifyTarget(null),
            onError: (err) => {
              setDocError(err?.message || 'Unable to verify document.');
              setVerifyTarget(null);
            },
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Document"
        description={`Remove "${deleteTarget?.fileName || deleteTarget?.documentType}" permanently?`}
        confirmLabel="Delete"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          deleteMutation.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (err) => {
              setDocError(err?.message || 'Unable to delete document.');
              setDeleteTarget(null);
            },
          });
        }}
      />
    </>
  );
}
