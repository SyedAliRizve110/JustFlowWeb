export const MAX_POST_FILES = 3;
export const MAX_POST_FILE_BYTES = 50 * 1024 * 1024; // 50 MB (MediaService.cs)
export const MAX_DOCUMENT_FILE_BYTES = 10 * 1024 * 1024; // 10 MB (DocumentService.cs)

export const ALLOWED_POST_IMAGE_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/gif',
]);

export const ALLOWED_POST_VIDEO_TYPES = Object.freeze([
  'video/mp4',
  'video/quicktime',
  'video/webm',
]);

export const ALLOWED_POST_MIME_TYPES = Object.freeze([
  ...ALLOWED_POST_IMAGE_TYPES,
  ...ALLOWED_POST_VIDEO_TYPES,
]);

export const ALLOWED_DOCUMENT_MIME_TYPES = Object.freeze([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

export const POST_MEDIA_ACCEPT = ALLOWED_POST_MIME_TYPES.join(',');
export const DOCUMENT_ACCEPT = ALLOWED_DOCUMENT_MIME_TYPES.join(',');

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validatePostMedia(fileList) {
  const files = Array.from(fileList || []);
  if (files.length > MAX_POST_FILES) {
    return {
      valid: false,
      reason: `You can attach at most ${MAX_POST_FILES} media files per post.`,
    };
  }

  for (const file of files) {
    if (!file || file.size === 0) {
      return {
        valid: false,
        reason: `"${file?.name || 'Selected file'}" is empty (0 bytes) and cannot be uploaded.`,
      };
    }
    if (file.size > MAX_POST_FILE_BYTES) {
      return {
        valid: false,
        reason: `"${file.name}" (${formatFileSize(file.size)}) exceeds the 50 MB limit.`,
      };
    }
    if (!ALLOWED_POST_MIME_TYPES.includes(file.type)) {
      return {
        valid: false,
        reason: `"${file.name}" (${file.type || 'unknown type'}) is not supported. Allowed: JPEG, PNG, GIF, MP4, MOV, WebM.`,
      };
    }
  }

  return { valid: true, files };
}

export function validateDocumentFile(file) {
  if (!file) {
    return { valid: false, reason: 'Please select a document file.' };
  }
  if (file.size === 0) {
    return {
      valid: false,
      reason: `"${file.name}" is empty (0 bytes) and cannot be uploaded.`,
    };
  }
  if (file.size > MAX_DOCUMENT_FILE_BYTES) {
    return {
      valid: false,
      reason: `"${file.name}" (${formatFileSize(file.size)}) exceeds the 10 MB document limit.`,
    };
  }
  if (!ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      reason: `"${file.name}" is not a supported document format (PDF, JPG, PNG, DOC, DOCX).`,
    };
  }

  return { valid: true, file };
}
