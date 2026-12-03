import {esc} from './common.js';

// Shared, static markup: only the icon and editorial content vary by section.
const icons = {
 purpose:'<path d="M6 3v7m3-7v7M3 3v6a3 3 0 0 0 6 0M6 12v9m12-9v9"/><ellipse cx="18" cy="7" rx="3.5" ry="5"/>',
 book:'<path d="M4 4h7a3 3 0 0 1 3 3v14a4 4 0 0 0-4-2H4zm10 3a3 3 0 0 1 3-3h4v15h-3a4 4 0 0 0-4 2M7 8h3M7 12h3M17 8h1M17 12h1"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4M12 15v5M7 21h10"/>',
 guide:'<rect x="4" y="3" width="16" height="19" rx="2"/><path d="m7 8 1 1 2-2m-3 6 1 1 2-2m-3 6 1 1 2-2M13 8h4M13 13h4M13 18h4"/>',
 sprout:'<path d="M12 22V11C4 13 2 7 3 3c6-1 10 2 9 8 0-6 4-9 9-8 1 5-2 10-9 8M6 6l6 7 6-7"/>'
};
const accents='<svg class="section-heading__accents" viewBox="0 0 40 36" aria-hidden="true"><path d="m6 24 7 3M17 8l5 8M32 3l-1 10" fill="none" stroke="#F5A623" stroke-width="5" stroke-linecap="round"/></svg>';
export function sectionHeading(icon,eyebrow,title,description,id=''){
 // Mark the final phrase without introducing a forced line break.
 const split=Math.max(title.lastIndexOf('、')+1,title.lastIndexOf('。',title.length-2)+1);
 return '<div class="section-heading"><div class="section-heading__icon" aria-hidden="true">'+accents+'<svg viewBox="0 0 100 100"><path d="M50 4C62 0 68 10 73 13C87 10 94 23 91 34C104 43 99 58 91 64C94 79 83 88 72 87C65 101 50 99 44 94C30 101 19 91 18 82C3 80 1 66 7 56C-2 45 4 31 15 28C16 13 29 9 39 13C41 7 45 5 50 4Z" fill="#E5EECF"/><circle cx="50" cy="50" r="32" fill="#FAF8EF"/><svg x="28" y="27" width="44" height="46" viewBox="0 0 24 24" fill="none" stroke="#B18B30" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[icon]+'</svg></svg></div><div class="section-heading__content"><div class="section-heading__eyebrow"><span>'+esc(eyebrow)+'</span><span class="section-heading__rule" aria-hidden="true"><svg viewBox="0 0 34 28"><path d="M2 20Q1 1 20 2Q23 17 2 20M12 24Q24 10 33 20Q29 31 12 24" fill="#A9C477"/></svg></span></div><div class="section-heading__body"><h2 class="section-heading__title"'+(id?' id="'+esc(id)+'"':'')+'>'+esc(title.slice(0,split))+'<span class="section-heading__highlight">'+esc(title.slice(split))+'</span></h2><div class="section-heading__description">'+accents+'<p>'+esc(description)+'</p></div></div></div><svg class="section-heading__decoration" viewBox="0 0 1200 45" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0C65 0 65 42 190 40L250 45H0ZM850 45Q940 13 1020 30T1200 12V45Z" fill="#E5EECF"/><path d="M0 23Q90 42 210 45H0Z" fill="#EEF3DD"/><path d="M1030 45C1110 43 1130 0 1200 5V45Z" fill="#FFE5BA"/></svg></div>';
}
