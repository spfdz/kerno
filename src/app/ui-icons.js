/* ---------- iconos ---------- */
// archivar y sacar del archivo
const ARCI='<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.3"/><path d="M5 9v8.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 12.8h4"/>',ARCO='<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.3"/><path d="M5 9v8.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M12 17v-5.2M9.6 13.9 12 11.5l2.4 2.4"/>';
// iconos de la IA: el agente de Kerno y sus cinco funciones
const AIC={chat:'<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.6-2.6A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9.4 10.2h6.2M9.4 13.2h3.8"/>',agent:'<path d="M4.1 8.5C5.3 5.2 8.5 3.4 11.7 4c1.3.2 2.4 1.1 3.8 1.4 1.7.4 3.2.5 4.4 2.2 1.5 2.1 1.7 5.3.5 7.9-1.3 2.8-3.9 4.5-7.7 4.5-3.4 0-6.5-.9-8.2-3.3-1.5-2.1-1.5-5.3-.4-8.2Z"/><path class="ey" d="M9 10.4v2.2m6-2.2v2.2"/>',
 write:'<path d="m3.5 20.5 2-7.4a2 2 0 0 1 .7-1l5.6-4.3 4.4 4.4-4.3 5.6a2 2 0 0 1-1 .7l-7.4 2Z"/><path d="m11.8 7.8 3.7-3.7a1.35 1.35 0 0 1 1.9 0l2.5 2.5a1.35 1.35 0 0 1 0 1.9l-3.7 3.7M3.5 20.5l5.8-5.8"/><circle cx="10.2" cy="13.8" r="1.25"/>',
 sum:'<path d="M7 3h6.5L19 8.5V19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M13.5 3v4a1.5 1.5 0 0 0 1.5 1.5h4M8.5 12.5h7m-7 4h4.5"/>',
 struct:'<circle cx="4.5" cy="6" r="1.2"/><circle cx="8" cy="12" r="1.2"/><circle cx="8" cy="18" r="1.2"/><path d="M9 6h11.5m-8 6h8m-8 6h6"/>',
 ask:'<circle cx="10.5" cy="10.5" r="7"/><path d="m15.45 15.45 5.05 5.05"/>',
 voice:'<rect x="8.5" y="3" width="7" height="12" rx="3.5"/><path d="M5.5 11.5v.5a6.5 6.5 0 0 0 13 0v-.5M12 18.5V21m-3.5 0h7"/>'};
const sv=(d,s=16)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// el engranaje de Ajustes, el mismo en el ordenador, en el teléfono y en los menús
const GEAR='<path d="M2.15 12.8v-1.6c0-.72.63-1.35 1.35-1.35h1.79c.12 0 .23-.08.27-.18.07-.2.15-.39.23-.57.05-.11.03-.24-.05-.32l-1.27-1.27c-.51-.51-.51-1.4 0-1.91l1.13-1.13c.51-.51 1.4-.51 1.91 0l1.27 1.27c.08.08.21.1.32.05.18-.08.37-.16.57-.23.1-.04.18-.15.18-.27v-1.79c0-.72.63-1.35 1.35-1.35h1.6c.72 0 1.35.63 1.35 1.35v1.79c0 .12.08.23.18.27.2.07.39.15.57.23.11.05.24.03.32-.05l1.27-1.27c.51-.51 1.4-.51 1.91 0l1.13 1.13c.51.51.51 1.4 0 1.91l-1.27 1.27c-.08.08-.1.21-.05.32.08.18.16.37.23.57.04.1.15.18.27.18h1.79c.72 0 1.35.63 1.35 1.35v1.6c0 .72-.63 1.35-1.35 1.35h-1.79c-.12 0-.23.08-.27.18-.07.2-.15.39-.23.57-.05.11-.03.24.05.32l1.27 1.27c.51.51.51 1.4 0 1.91l-1.13 1.13c-.51.51-1.4.51-1.91 0l-1.27-1.27c-.08-.08-.21-.1-.32-.05-.18.08-.37.16-.57.23-.1.04-.18.15-.18.27v1.79c0 .72-.63 1.35-1.35 1.35h-1.6c-.72 0-1.35-.63-1.35-1.35v-1.79c0-.12-.08-.23-.18-.27-.2-.07-.39-.15-.57-.23-.11-.05-.24-.03-.32.05l-1.27 1.27c-.51.51-1.4.51-1.91 0l-1.13-1.13c-.51-.51-.51-1.4 0-1.91l1.27-1.27c.08-.08.1-.21.05-.32-.08-.18-.16-.37-.23-.57-.04-.1-.15-.18-.27-.18h-1.79c-.72 0-1.35-.63-1.35-1.35zM9 12c0 1.19.74 2.3 1.83 2.76.75.32 1.59.32 2.34 0 1.09-.46 1.83-1.57 1.83-2.76s-.74-2.3-1.83-2.76c-.75-.32-1.59-.32-2.34 0-1.09.46-1.83 1.57-1.83 2.76z"/>';
const IC={
 search:sv('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
 plus:sv('<path d="M12 5v14M5 12h14"/>'),
 all:sv('<path d="M5 5h14v14H5z"/><path d="M9 9h6M9 13h6M9 17h3"/>'),
 pin:sv('<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>'),
 cards:sv('<rect x="4" y="7" width="13" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v10"/>'),
 folder:sv('<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>'),
 hash:sv('<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>'),
 chev:sv('<path d="m9 6 6 6-6 6"/>',14),
 x:sv('<path d="M6 6l12 12M18 6 6 18"/>',14),
 sun:sv('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'),
 moon:sv('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
 lock:sv('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
 shield:sv('<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'),
 note:sv('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>'),
 block:sv('<path d="M5 7h14M5 12h14M5 17h9"/>'),
 cmd:sv('<path d="m8 9 3 3-3 3M13 15h4"/><rect x="3" y="4" width="18" height="16" rx="3"/>'),
 new:sv('<path d="M12 5v14M5 12h14"/>'),
 dot:sv('<circle cx="12" cy="12" r="1.6" fill="currentColor"/>',12),
 dots:sv('<circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none"/>'),
 gear:sv(GEAR),
 trash:sv('<g class="lid"><path d="M3.75 6.25h16.5"/><path d="M9.25 6.25V4.6c0-.6.5-1.1 1.1-1.1h3.3c.6 0 1.1.5 1.1 1.1v1.65"/></g><path class="can" d="M5.75 9l.95 10.35a1.9 1.9 0 0 0 1.9 1.65h6.8a1.9 1.9 0 0 0 1.9-1.65L18.25 9"/><path class="can" d="M10 12v5.5M14 12v5.5"/>'),
 keys:sv('<rect x="3" y="6" width="18" height="12.500" rx="3"/><path d="M7 10h.01M10.300 10h.01M13.700 10h.01M17 10h.01M7 14.500h.01M17 14.500h.01M10 14.500h4"/>',19),
 help:sv('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.5" r=".7" fill="currentColor"/>'),
 sort:sv('<path d="M7 4v16M4 17l3 3 3-3M14 6h6M14 11h4M14 16h2"/>'),
 grip:'<svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true"><g fill="currentColor"><circle cx="3.5" cy="3" r="1.4"/><circle cx="8.5" cy="3" r="1.4"/><circle cx="3.5" cy="8" r="1.4"/><circle cx="8.5" cy="8" r="1.4"/><circle cx="3.5" cy="13" r="1.4"/><circle cx="8.5" cy="13" r="1.4"/></g></svg>'
};
// el tablero: tres columnas
const BDI = '<rect x="3.500" y="4" width="4.800" height="16" rx="1.600"/><rect x="9.900" y="4" width="4.800" height="10" rx="1.600"/><rect x="16.200" y="4" width="4.300" height="13" rx="1.600"/>';
// color: la A con una raya debajo
const CLI = '<path d="M6.500 15.500 12 3.500l5.500 12M8.500 11.500h7M5 20.500h14"/>';
