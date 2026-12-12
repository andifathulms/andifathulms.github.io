/**
 * Inline script for <body>: runs before first paint. If this tab has already
 * seen the intro, mark <html data-intro="seen"> so `register` doesn't replay.
 * Kept out of components/IntroGate.tsx: a 'use client' module's string export
 * reaches a server importer as a client reference, not as the string.
 */
export const INTRO_KEY = 'afm-intro';
export const INTRO_SCRIPT = `try{if(sessionStorage.getItem('${INTRO_KEY}'))document.documentElement.dataset.intro='seen'}catch(e){}`;
