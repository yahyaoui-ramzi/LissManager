import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-50 animate-in slide-in-from-bottom duration-300">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg p-4 flex items-center gap-3">
        <div className="w-10 h-10 bg-amber-500/10 rounded-lg flex items-center justify-center shrink-0">
          <Download className="w-5 h-5 text-amber-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900">Installer LF Manager</p>
          <p className="text-xs text-slate-500">Ajoutez l'application sur votre écran d'accueil</p>
        </div>
        <button onClick={handleInstall}
          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-semibold rounded-lg transition shrink-0">
          Installer
        </button>
        <button onClick={() => setVisible(false)} aria-label="Fermer"
          className="text-slate-400 hover:text-slate-600 transition shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
