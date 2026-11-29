// Botones de batalla predefinidos.
// Cambia "mode" a 'random' (y pon "matches") si quieres que algún preset sea aleatorio.
export const PRESETS = [
  {
    id: 'recaps-2025-2026',
    label: 'Mis recaps 2025 vs 2026',
    mode: 'positions',
    matches: 20,
    playlists: [
      {
        name: 'Recap 2025',
        url: 'https://youtube.com/playlist?list=PL2-kZmhCWZJM--BPsJplELJLT2Np430QR',
      },
      {
        name: 'Recap 2026',
        url: 'https://youtube.com/playlist?list=PLPqAJ_nkEil4&si=mTGWL6d5ynpEf62p',
      },
    ],
  },
  {
    id: 'recaps-2022-2025',
    label: 'Mis recaps 2022-2025',
    mode: 'positions',
    matches: 20,
    playlists: [
      { name: '2022', url: 'https://youtube.com/playlist?list=PL2-kZmhCWZJMB2f1o7qjdV-3e0AmZmDY9' },
      { name: '2023', url: 'https://youtube.com/playlist?list=PL2-kZmhCWZJNHb0Ad0YX_ne_jQEssJJpr' },
      { name: '2024', url: 'https://youtube.com/playlist?list=PL2-kZmhCWZJM6iTtJ9Vfwqa5dKswj4i0C' },
      { name: '2025', url: 'https://youtube.com/playlist?list=PL2-kZmhCWZJM--BPsJplELJLT2Np430QR' },
    ],
  },
];