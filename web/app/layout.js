import { Bebas_Neue, Space_Grotesk, Inter } from 'next/font/google';
import './globals.css';
import { AppProvider } from '../lib/AppContext';
import AssistantChatbot from '../components/AssistantChatbot';

const bebasNeue = Bebas_Neue({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-bebas',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const inter = Inter({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata = {
  title: 'Krikbuzz Live — More Than Just A Game',
  description:
    'Cinematic live cricket match centre with broadcast telemetry, ball-by-ball commentary, over predictions, AI match insights, fan chat, voice queries, wicket alerts, and offline PWA scorecard.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Krikbuzz Live',
  },
};

export const viewport = {
  themeColor: '#080D18',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`dark ${bebasNeue.variable} ${spaceGrotesk.variable} ${inter.variable}`}
    >
      <body className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
        <AppProvider>
          {children}
          <AssistantChatbot />
        </AppProvider>
      </body>
    </html>
  );
}
