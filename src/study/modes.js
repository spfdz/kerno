/* el modo: qué piezas trae y su dibujo */
Object.assign(MODES, {
  study: ['Estudio', 'Study', 'Tus asignaturas con sus cuadernos y exámenes, y cómo vas en cada una.', 'Your subjects with their notebooks and exams, and how you are doing in each.', ['home', 'rev', 'tpl', 'books', 'ai', 'voice', 'more', 'tags']],
});
Object.assign(MDP, {
  study: '<rect class="p" x="12" y="8" width="42" height="54" rx="3"/><path class="l" d="M12 21h42M12 29h42M12 37h42M12 45h42M12 53h42"/><path class="w" d="M19 27c3-6 6-8 7-6s-4 7-1 7 5-6 8-6-2 6 1 6 6-5 9-5"/><path class="w" d="M19 43c4-5 7-6 8-4s-3 5 0 5 4-5 7-5 0 4 3 4"/><rect class="p" x="66" y="16" width="42" height="30" rx="3" transform="rotate(4 87 31)"/><rect class="s2" x="64" y="22" width="42" height="30" rx="3"/><path class="t" d="M72 33h18"/><path class="i" d="M72 41h26"/>',
});
EXK.ai.push('explain');
