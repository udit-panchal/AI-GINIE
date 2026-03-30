'use client';
import * as React from 'react';

interface UploadedFile {
  name: string;
  size: number;
  status: 'uploading' | 'done' | 'error';
}

const FileUploadComponent: React.FC = () => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [files, setFiles] = React.useState<UploadedFile[]>([]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const uploadFile = async (file: File) => {
    const newFile: UploadedFile = { name: file.name, size: file.size, status: 'uploading' };
    setFiles((prev) => [...prev, newFile]);

    try {
      const formData = new FormData();
      formData.append('pdf', file);
      const res = await fetch('http://localhost:8000/upload/pdf', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error();
      setFiles((prev) =>
        prev.map((f) => (f.name === file.name ? { ...f, status: 'done' } : f))
      );
    } catch {
      setFiles((prev) =>
        prev.map((f) => (f.name === file.name ? { ...f, status: 'error' } : f))
      );
    }
  };

  const handleClick = () => {
    const el = document.createElement('input');
    el.type = 'file';
    el.accept = 'application/pdf';
    el.multiple = true;
    el.onchange = () => {
      if (el.files) Array.from(el.files).forEach(uploadFile);
    };
    el.click();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = Array.from(e.dataTransfer.files).filter((f) => f.type === 'application/pdf');
    dropped.forEach(uploadFile);
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Brand */}
      <div style={{ marginBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 12,
            background: 'linear-gradient(135deg, #f97316, #ea580c)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, boxShadow: '0 4px 14px rgba(249,115,22,0.35)',
          }}>
            📄
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, color: '#fafaf9', letterSpacing: '-0.4px' }}>
              PDF Genie
            </div>
            <div style={{ fontSize: 11, color: '#78716c' }}>Intelligent document chat</div>
          </div>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onClick={handleClick}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${isDragging ? '#f97316' : '#292524'}`,
          borderRadius: 16,
          padding: '28px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          cursor: 'pointer',
          background: isDragging ? 'rgba(249,115,22,0.05)' : '#1c1917',
          transition: 'all 0.2s',
        }}
      >
        <div style={{
          width: 52, height: 52, borderRadius: 14,
          background: isDragging ? 'rgba(249,115,22,0.15)' : '#292524',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 24, transition: 'all 0.2s',
        }}>
          ⬆️
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#e7e5e4', marginBottom: 4 }}>
            Drop PDFs here
          </div>
          <div style={{ fontSize: 12, color: '#78716c' }}>
            or <span style={{ color: '#f97316', fontWeight: 600 }}>click to browse</span>
          </div>
        </div>
        <div style={{
          fontSize: 11, color: '#57534e',
          background: '#292524', padding: '4px 12px',
          borderRadius: 20,
        }}>
          PDF files only
        </div>
      </div>

      {/* Uploaded Files List */}
      {files.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{
            fontSize: 11, fontWeight: 700, color: '#57534e',
            textTransform: 'uppercase', letterSpacing: '0.08em',
          }}>
            Uploaded ({files.length})
          </div>
          {files.map((file, i) => (
            <div key={i} style={{
              background: '#1c1917',
              border: '1px solid #292524',
              borderRadius: 12,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}>
              <div style={{
                width: 32, height: 32, borderRadius: 8,
                background: file.status === 'done'
                  ? 'rgba(34,197,94,0.1)'
                  : file.status === 'error'
                    ? 'rgba(239,68,68,0.1)'
                    : 'rgba(249,115,22,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 15, flexShrink: 0,
              }}>
                {file.status === 'uploading' ? '⏳' : file.status === 'done' ? '✅' : '❌'}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 12, fontWeight: 600, color: '#e7e5e4',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {file.name}
                </div>
                <div style={{ fontSize: 11, color: '#78716c' }}>{formatSize(file.size)}</div>
              </div>
              <div style={{
                fontSize: 11, fontWeight: 600,
                color: file.status === 'done'
                  ? '#22c55e'
                  : file.status === 'error'
                    ? '#ef4444'
                    : '#f97316',
              }}>
                {file.status === 'uploading' ? 'Uploading...' : file.status === 'done' ? 'Ready' : 'Failed'}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Divider */}
      <div style={{ borderTop: '1px solid #292524', paddingTop: 16 }}>
        <div style={{ fontSize: 12, color: '#57534e', lineHeight: 1.6 }}>
          💡 <span style={{ color: '#78716c' }}>Upload your PDF, then ask questions in the chat to get instant answers.</span>
        </div>
      </div>
    </div>
  );
};

export default FileUploadComponent;
