import './globals.css';
import { AppProvider } from '../context/AppContext';
import { AppShell } from '../components/AppShell';

export const metadata = {
  title: 'Class Attendance System (PWA)',
  description: 'Offline-capable classroom attendance web app built with Next.js App Router',
  manifest: '/manifest.json',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/icon-192.png'
  }
};

export const viewport = {
  themeColor: '#1d4ed8'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-100 text-gray-800">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
