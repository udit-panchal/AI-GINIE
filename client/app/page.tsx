import FileUploadComponent from './component/FileUpload';
import ChatComponent from './component/Chat';

export default function Home() {
  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      width: '100vw',
      overflow: 'hidden',
      background: '#0c0a09',
      fontFamily: "'Geist', 'DM Sans', 'Segoe UI', sans-serif",
    }}>
      {/* Sidebar */}
      <div style={{
        width: 300,
        minWidth: 300,
        height: '100vh',
        background: '#111110',
        borderRight: '1px solid #1c1917',
        display: 'flex',
        flexDirection: 'column',
        padding: '28px 20px',
        overflowY: 'auto',
      }}>
        <FileUploadComponent />
      </div>

      {/* Chat Panel */}
      <div style={{ flex: 1, height: '100vh', overflow: 'hidden' }}>
        <ChatComponent />
      </div>
    </div>
  );
}
