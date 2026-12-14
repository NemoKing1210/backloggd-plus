import { loadLocales } from '../../lib/validate.js';

export default loadLocales(new URL('../locales/', import.meta.url));
