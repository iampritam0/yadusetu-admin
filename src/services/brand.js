// The app's branding (config/app → brand) for the panel itself: the panel always shows the same
// logo and name as the app. Read once per page load; config/app is public, so it works before sign-in.
import { useEffect, useState } from 'react';
import { getAppConfig } from './data';
import appLogo from '../assets/logo.png';

let loaded = null;
const listeners = new Set();
let brand = null;

export function setPanelBrand(next) {
  brand = next ?? null;
  listeners.forEach(fn => fn(brand));
}

export function usePanelBrand() {
  const [value, setValue] = useState(brand);
  useEffect(() => {
    listeners.add(setValue);
    if (!loaded) loaded = getAppConfig().then(c => setPanelBrand(c.brand)).catch(() => {});
    return () => listeners.delete(setValue);
  }, []);
  return {
    logo: value?.logoUrl || appLogo,
    name: value?.name ? `${value.name.first}${value.name.second ?? ''}` : 'YaduSetu',
  };
}
