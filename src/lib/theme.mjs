export const themeKey = 'rtok-site-theme';

// Runs in the <head> before the stylesheet applies, so a saved theme is there on the first paint.
// Blocked storage and unknown values keep the system theme, as in main.mjs.
export const themeScript = `try{const t=localStorage.getItem('${themeKey}');` +
  `if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}`;
