import { useState, useEffect } from 'react';
import { X, Download } from 'lucide-react';

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-80 z-50 bg-card border border-border shadow-2xl p-4 rounded-xl flex items-start gap-4 animate-in slide-in-from-bottom-4">
      <div className="flex-1">
        <h3 className="font-semibold text-sm">Install Task Tracker</h3>
        <p className="text-xs text-muted-foreground mt-1">Get the full app experience on your device.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={handleInstall} className="p-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors">
          <Download size={16} />
        </button>
        <button onClick={() => setShowPrompt(false)} className="p-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}