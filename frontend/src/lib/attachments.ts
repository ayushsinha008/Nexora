const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i;
const DOCUMENT_EXT = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|txt|csv|zip|rar)$/i;

export function isImageAttachment(att: { resource_type?: string; name?: string; url?: string }) {
  const name = (att.name || '').toLowerCase();
  const url = (att.url || '').toLowerCase();

  if (DOCUMENT_EXT.test(name) || DOCUMENT_EXT.test(url)) {
    return false;
  }

  if (att.resource_type === 'image' && (IMAGE_EXT.test(name) || IMAGE_EXT.test(url))) {
    return true;
  }

  return att.resource_type === 'image' && !url.includes('.pdf');
}

export function getAttachmentLabel(name?: string) {
  if (!name) return 'File';
  const ext = name.split('.').pop()?.toUpperCase();
  return ext || 'File';
}
