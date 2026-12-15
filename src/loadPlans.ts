/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Пытается получить TOML с планами:
 *   1) если window.__PLANS_TOML__ уже выставлен — берём его;
 *   2) иначе динамически подключаем ./plans.js и ждём загрузки;
 *   3) если не нашли — возвращаем null (UI покажет ручной выбор файла).
 */
export async function loadPlansToml(): Promise<string | null> {
  
  const existing = (window as any).__PLANS_TOML__;
  if (typeof existing === 'string' && existing.trim()) {
    return existing;
  }

  try {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './plans.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('plans.js not found'));
      document.head.appendChild(script);
    });

    const fromScript = (window as any).__PLANS_TOML__;
    if (typeof fromScript === 'string' && fromScript.trim()) {
      return fromScript;
    }
  } catch {
    // plans.js нет рядом — это нормально, пойдём в ручной режим
  }

  return null;
}