/* The page's entry. No module does anything when it loads; each one's init() runs here, in this order. */
import { init as initUtil } from './02-util.js';
import { init as initOrbs } from './03-orbs.js';
import { init as initRender } from './05-render.js';
import { init as initReading } from './07-reading.js';
import { init as initPop } from './08-pop.js';
import { init as initSheets } from './08-sheets.js';
import { init as initStart } from './09-start.js';
import { init as initTools } from './10-tools.js';
import { init as initWorld } from './11-world.js';
import { init as initChrome } from './12-chrome.js';
import { init as initLanding } from './13-landing.js';
import { init as initSuggest } from './13-suggest.js';
import { init as initMapTips } from './14-map-tips.js';
import { init as initKeys } from './15-keys.js';
import { init as initRouter } from './16-router.js';
import { init as initShare } from './17-share.js';
import { init as initCount } from './18-count.js';
import { init as initFirst } from './19-first.js';

/* a page that arrives drawn has its whole stylesheet at its end, and Safari runs the script without waiting for it. The
   window's own load comes even if the stylesheet doesn't */
const styles = /** @type {HTMLLinkElement | null} */ (document.querySelector('link[rel="stylesheet"]'));
if (styles && !styles.sheet && document.readyState !== 'complete') await new Promise(done => { styles.addEventListener('load', done); addEventListener('load', done); });

/* the article page's looks, to compare (a trial: 20-looks.js); the build leaves them out of production. At home they wait to
   be asked for, and nothing is loaded for them: a page that waits here is loaded before it can take a key */
const asked = () => { try { return /[?&]look=/.test(location.search) || !!sessionStorage.getItem('dorkhub:look'); } catch (e) { return false; } };
const looks = __LOOKS__ && (location.hostname !== 'localhost' || asked()) ? await import('./20-looks.js') : null;

initUtil();
looks?.init();
initCount();
initOrbs();
initRender();
initReading();
initPop();
initSheets();
initStart();
initTools();
initWorld();
initChrome();
initLanding();
initSuggest();
initMapTips();
initKeys();
initRouter();
initShare();
initFirst();
