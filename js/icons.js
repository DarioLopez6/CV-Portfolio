// Iconos de píxel (8×8 y poco más) para el monitor y las fichas.
// Cada letra es un color; el punto, un hueco.
const px = (rows, pal) => {
  let r = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (pal[c]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`;
  }));
  return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};

export const ICONS = {
  trophy: px(['........', '.yyyyyy.', 'ykyyyyky', 'ykyyyyky', '.yyyyyy.', '..yyyy..', '...yy...', '..dddd..'], { y: '#ffd65e', k: '#12152c', d: '#c99a2e' }),
  star: px(['....p....', '....p....', '...ppp...', 'ppppppppp', '.ppppppp.', '..ppppp..', '..pp.pp..', '.pp...pp.', '.p.....p.'], { p: '#c9a0ff' }),
  lock: px(['..ssss..', '.s....s.', '.s....s.', 'bbbbbbbb', 'bbb..bbb', 'bbb..bbb', 'bbbbbbbb', '........'], { s: '#8f93b8', b: '#5b5f86' }),
  games: px(['..........', '.########.', '##.####p##', '#...##p.p#', '##.####p##', '##########', '###....###', '.##....##.'], { '#': '#c9c4ff', p: '#ff5ec8' }),
  sports: px(['..wwbb..', '.wwbbyy.', 'wwbbyyww', 'wbbyywww', 'bbyywwww', 'byywwbbw', '.ywwbbw.', '..wbbw..'], { w: '#f2f0ea', b: '#4d7dff', y: '#ffd65e' }),
  tech: px(['.gggggg.', 'gggkkggg', 'ggk..kgg', 'gkkkkkkg', 'gkkyykkg', '.gkkkkg.', '..gggg..', '...gg...'], { g: '#5ee0a0', k: '#12152c', y: '#ffd65e' }),
  dragonball: px(['..oooo..', '.ohoooo.', 'oooorooo', 'ooorrroo', 'ooororoo', 'oooooooo', '.oooooo.', '..oooo..'], { o: '#ff9a2e', h: '#ffe0a6', r: '#d8322e' }),
  cubes: px(['rr.gg.bb', 'rr.gg.bb', '........', 'yy.ww.rr', 'yy.ww.rr', '........', 'gg.oo.yy', 'gg.oo.yy'], { r: '#ff4d4d', g: '#3ecf6e', b: '#4d8bff', y: '#ffd65e', w: '#f2f0ea', o: '#ff9a2e' }),
  pets: px(['.pp..pp.', '.pp..pp.', 'p......p', 'pp....pp', '...pp...', '..pppp..', '.pppppp.', '.pp..pp.'], { p: '#f0b989' }),
  pc: px(['.######.', '.#kkkk#.', '.#kppk#.', '.#kppk#.', '.#kkkk#.', '.#kppk#.', '.######.', '..#..#..'], { '#': '#c9c4ff', k: '#1b1838', p: '#8a6bff' }),
  music: px(['..####..', '.#....#.', '#......#', '#......#', 'pp....pp', 'pp....pp', 'pp....pp', '........'], { '#': '#e9e6f2', p: '#a259ff' }),
  // el robotito del interruptor de las IAs: despierto (ON) y dormido (OFF)
  aiOn: px(['...yy...', '.######.', '.#g##g#.', '.######.', '.#kkkk#.', '.######.', '..#..#..', '........'], { '#': '#c9c4ff', g: '#5df2a0', k: '#12152c', y: '#ffd65e' }),
  aiOff: px(['...ss...', '.######.', '.#k##k#.', '.######.', '.#kkkk#.', '.######.', '..#..#..', '........'], { '#': '#8f93b8', k: '#12152c', s: '#5b5f86' }),
  // la rueda de los ajustes (toma el color del texto del botón, y se invierte al abrirlos)
  gear: px(['....##....', '.##.##.##.', '.########.', '..######..', '####..####', '####..####', '..######..', '.########.', '.##.##.##.', '....##....'], { '#': 'currentColor' }),
};
