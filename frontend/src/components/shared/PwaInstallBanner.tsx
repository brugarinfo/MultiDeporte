import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="mb-4 flex items-center justify-between gap-2.5 rounded-2xl border border-champagne/30 bg-card px-3.5 py-2.5 shadow-sm">
      <div className="flex items-center gap-2.5">
        <img
          src="/icons/icon-192.png"
          alt="Multideporte"
          className="h-9 w-9 rounded-xl shadow-sm"
        />
        <div>
          <p className="font-display text-xs font-extrabold text-foreground">
            Instala Multideporte en tu celular
          </p>
          <p className="text-[11px] text-muted-foreground">
            Acceso directo en pantalla de inicio como app nativa
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button size="sm" onClick={() => void handleInstall()} className="h-8 px-3">
          <Download className="h-3.5 w-3.5" />
          Instalar
        </Button>
        <button
          type="button"
          aria-label="Ocultar aviso de instalación"
          onClick={() => setDismissed(true)}
          className="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
