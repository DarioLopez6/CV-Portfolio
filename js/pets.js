// Ilustraciones de mascotas para isi-petracker (la demo y la maqueta de la vitrina).
// Son SVG en línea con la paleta como parámetro: así un mismo dibujo sirve para gatos y perros de varios colores.

export const CAT_COATS = {
  gris: { fur: '#a4a4b1', dark: '#74747f', light: '#f4f1ea', eye: '#c9d24e', nose: '#e98ca0', inner: '#f2b6c4', name: 'gris atigrado' },
  naranja: { fur: '#e9a05a', dark: '#c2702f', light: '#fbf1e2', eye: '#7fbf5a', nose: '#e5848f', inner: '#f6b9b5', name: 'naranja' },
  negro: { fur: '#34343d', dark: '#24242b', light: '#3d3d47', eye: '#e8c33f', nose: '#6b5560', inner: '#8a6470', name: 'negro' },
};
export const DOG_COATS = {
  beagle: { fur: '#c98d52', dark: '#5b3d26', ear: '#6e4729', light: '#f6f3ec', name: 'tricolor' },
  canela: { fur: '#d9a066', dark: '#b97a3f', ear: '#a86a34', light: '#fbf3e6', name: 'canela' },
  negro: { fur: '#3a3433', dark: '#232020', ear: '#2a2524', light: '#d9cbb8', name: 'negro y fuego' },
};

// (cada dibujo lleva su propio id de degradado: si se repitiera y el primero estuviera oculto, Chrome no lo pintaría)
let uid = 0;
export function catSVG(c = CAT_COATS.gris) {
  const id = `pv${++uid}`;
  const s = (d, w = 4) => `<path d="${d}" fill="none" stroke="${c.dark}" stroke-width="${w}" stroke-linecap="round" opacity=".85"/>`;
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="${id}" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient></defs>
  <ellipse cx="102" cy="187" rx="62" ry="8" fill="#000" opacity=".13"/>
  <path d="M122 182C152 186 178 176 180 150 182 130 168 118 157 124 166 132 168 150 158 160 148 170 134 170 120 168Z" fill="${c.fur}"/>
  ${s('M170 128c-3 4-8 6-13 5M174 146c-5 2-11 2-15 0M164 164c-4-2-7-6-8-10', 3.4)}
  <path d="M78 100C62 116 52 150 58 180 60 187 72 189 100 189 128 189 140 187 142 180 148 150 138 116 122 100Z" fill="${c.fur}"/>
  <path d="M118 138C142 134 154 160 147 181 140 189 124 189 115 185Z" fill="${c.dark}" opacity=".28"/>
  ${s('M66 124c6 2 10 6 12 12M62 144c6 2 11 7 13 13M136 124c-6 2-10 6-12 12M141 145c-6 2-10 7-12 13')}
  <path d="M84 104C90 118 110 118 116 104 124 128 120 160 100 178 80 160 76 128 84 104Z" fill="${c.light}"/>
  <path d="M80 142C78 158 78 172 81 184H95C94 170 94 156 93 142ZM120 142C122 158 122 172 119 184H105C106 170 106 156 107 142Z" fill="${c.light}" stroke="${c.dark}" stroke-opacity=".25" stroke-width="1.5"/>
  <ellipse cx="87" cy="185" rx="12" ry="6.5" fill="${c.light}" stroke="${c.dark}" stroke-opacity=".3" stroke-width="1.5"/>
  <ellipse cx="113" cy="185" rx="12" ry="6.5" fill="${c.light}" stroke="${c.dark}" stroke-opacity=".3" stroke-width="1.5"/>
  <path d="M84 183v4M90 183v4M110 183v4M116 183v4" stroke="${c.dark}" stroke-opacity=".35" stroke-width="1.4"/>
  <path d="M66 60 61 20 93 42ZM134 60 139 20 107 42Z" fill="${c.fur}"/>
  <path d="M70 53 67 30 86 44ZM130 53 133 30 114 44Z" fill="${c.inner}"/>
  <path d="M62 74C60 52 74 38 100 38 126 38 140 52 138 74 136 94 120 106 100 106 80 106 64 94 62 74Z" fill="${c.fur}"/>
  ${s('M90 44l2 12M100 42v14M110 44l-2 12M63 72l12 3M63 81l12 0M137 72l-12 3M137 81l-12 0', 3.6)}
  <path d="M83 85C83 76 92 74 100 80 108 74 117 76 117 85 117 95 109 101 100 101 91 101 83 95 83 85Z" fill="${c.light}"/>
  <g stroke="#2c2c35" stroke-width="1.6"><ellipse cx="84" cy="69" rx="9.5" ry="8" fill="${c.eye}"/><ellipse cx="116" cy="69" rx="9.5" ry="8" fill="${c.eye}"/></g>
  <ellipse cx="84" cy="69" rx="2.8" ry="6.4" fill="#1b1b22"/><ellipse cx="116" cy="69" rx="2.8" ry="6.4" fill="#1b1b22"/>
  <circle cx="87" cy="65.5" r="2.2" fill="#fff"/><circle cx="119" cy="65.5" r="2.2" fill="#fff"/>
  <path d="M95 84h10l-5 6Z" fill="${c.nose}"/>
  <path d="M100 90c0 4-4 6-7 4M100 90c0 4 4 6 7 4" fill="none" stroke="#5a4a52" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M88 90 57 85M88 94 57 97M112 90l31-5M112 94l31 3" stroke="#fff" stroke-opacity=".75" stroke-width="1.2"/>
  <path d="M78 100C62 116 52 150 58 180 60 187 72 189 100 189 128 189 140 187 142 180 148 150 138 116 122 100ZM62 74C60 52 74 38 100 38 126 38 140 52 138 74 136 94 120 106 100 106 80 106 64 94 62 74Z" fill="url(#${id})"/>
</svg>`;
}

// collar: color del collar; tag: la chapa con el localizador (el guiño a la app)
export function dogSVG(c = DOG_COATS.beagle, { collar = '#e04848', tag = '#2fd1b5' } = {}) {
  const id = `pv${++uid}`;
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs><radialGradient id="${id}" cx=".38" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient></defs>
  <ellipse cx="100" cy="188" rx="62" ry="8" fill="#000" opacity=".13"/>
  <path d="M138 162C160 152 170 130 166 110 164 102 156 102 156 110 158 128 150 144 134 151Z" fill="${c.fur}"/>
  <path d="M166 110C164 102 156 102 156 110 156 114 157 118 157 121 161 120 165 116 166 110Z" fill="${c.light}"/>
  <path d="M70 104C56 126 50 160 56 182 58 188 72 190 100 190 128 190 142 188 144 182 150 160 144 126 130 104Z" fill="${c.fur}"/>
  <path d="M63 128C58 150 58 170 62 184H74C71 166 71 148 75 130ZM137 128C142 150 142 170 138 184H126C129 166 129 148 125 130Z" fill="${c.dark}" opacity=".9"/>
  <path d="M80 106C86 124 114 124 120 106 128 132 124 164 100 184 76 164 72 132 80 106Z" fill="${c.light}"/>
  <path d="M80 140C78 158 78 173 81 185H95C94 171 94 156 93 141ZM120 140C122 158 122 173 119 185H105C106 171 106 156 107 141Z" fill="${c.light}" stroke="#8a7a68" stroke-opacity=".3" stroke-width="1.5"/>
  <ellipse cx="87" cy="186" rx="12.5" ry="6.5" fill="${c.light}" stroke="#8a7a68" stroke-opacity=".35" stroke-width="1.5"/>
  <ellipse cx="113" cy="186" rx="12.5" ry="6.5" fill="${c.light}" stroke="#8a7a68" stroke-opacity=".35" stroke-width="1.5"/>
  <path d="M84 184v4M90 184v4M110 184v4M116 184v4" stroke="#8a7a68" stroke-opacity=".45" stroke-width="1.4"/>
  <path d="M66 70C64 46 80 30 100 30 120 30 136 46 134 70 133 84 126 96 116 102H84C74 96 67 84 66 70Z" fill="${c.fur}"/>
  <path d="M94 33C96 50 92 62 88 76H112C108 62 104 50 106 33 102 31 98 31 94 33Z" fill="${c.light}"/>
  <path d="M79 85C79 73 89 68 100 68 111 68 121 73 121 85 121 99 111 107 100 107 89 107 79 99 79 85Z" fill="${c.light}"/>
  <path d="M68 48C51 51 45 74 49 98 51 109 62 111 68 103 73 91 74 70 72 54Z" fill="${c.ear}"/>
  <path d="M132 48C149 51 155 74 151 98 149 109 138 111 132 103 127 91 126 70 128 54Z" fill="${c.ear}"/>
  <path d="M64 60C56 68 54 84 56 96" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="3" stroke-linecap="round"/>
  <circle cx="84" cy="60" r="6.8" fill="#3b2418"/><circle cx="116" cy="60" r="6.8" fill="#3b2418"/>
  <circle cx="86.5" cy="57.5" r="2.3" fill="#fff"/><circle cx="118.5" cy="57.5" r="2.3" fill="#fff"/>
  <path d="M76 50c4-3 9-3 12-1M124 50c-4-3-9-3-12-1" fill="none" stroke="${c.dark}" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M91 79C91 72 109 72 109 79 109 85 102 89 100 89 98 89 91 85 91 79Z" fill="#2a2226"/>
  <ellipse cx="96" cy="76" rx="3" ry="1.6" fill="#fff" opacity=".45"/>
  <path d="M96 97C96 106 104 106 104 97Z" fill="#ef7f95"/>
  <path d="M100 89v6M100 95c-4 4-10 4-12 0M100 95c4 4 10 4 12 0" fill="none" stroke="#3a2a2a" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M73 106C90 115 110 115 127 106L129 114C110 123 90 123 71 114Z" fill="${collar}"/>
  <circle cx="100" cy="124" r="7.5" fill="${tag}" stroke="#0b5f55" stroke-width="1.5"/>
  <circle cx="100" cy="124" r="2.2" fill="#fff"/><path d="M95.5 119.5a6.4 6.4 0 0 1 9 0" fill="none" stroke="#fff" stroke-width="1.3"/>
  <path d="M70 104C56 126 50 160 56 182 58 188 72 190 100 190 128 190 142 188 144 182 150 160 144 126 130 104ZM66 70C64 46 80 30 100 30 120 30 136 46 134 70 133 84 126 96 116 102H84C74 96 67 84 66 70Z" fill="url(#${id})"/>
</svg>`;
}

export const petSVG = (sp, coat) => (sp === 'cat' ? catSVG(CAT_COATS[coat] ?? CAT_COATS.gris) : dogSVG(DOG_COATS[coat] ?? DOG_COATS.beagle));
