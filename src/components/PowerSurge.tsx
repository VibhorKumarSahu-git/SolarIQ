import { useEffect, useState } from 'react';

/** Full-screen brightness pulse triggered on step completion */
export default function PowerSurge({ trigger }: { trigger: number }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (trigger > 0) {
      setShow(true);
      const t = setTimeout(() => setShow(false), 700);
      return () => clearTimeout(t);
    }
  }, [trigger]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[85] pointer-events-none power-surge-overlay" />
  );
}
