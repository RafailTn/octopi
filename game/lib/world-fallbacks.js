// Small, local silhouettes while an atlas is unavailable. Keeping these
// canvases separate lets the next redraw use the finished atlas immediately.
// The lowest solid row is the ground line for the usual contact shading.
const ink = {
  '#':'#13132b', s:'#30304e', m:'#565779', h:'#9394b0',
  w:'#74433e', c:'#c27843', g:'#efb857', l:'#fff2ae',
  t:'#225268', b:'#4e9794', a:'#a6e2ca', f:'#efaf83',
};
function spare(rows) {
  let image;
  return () => {
    if (image) return image;
    image = document.createElement('canvas');
    image.width = rows[0].length;
    image.height = rows.length;
    const g = image.getContext('2d');
    rows.forEach((row,y) => {
      for (let x=0; x<row.length; x++) {
        const colour = ink[row[x]];
        if (colour) { g.fillStyle=colour; g.fillRect(x,y,1,1); }
      }
    });
    return image;
  };
}

// A portcullis between two watch towers. Leave three steps below the gate
// so the open passage can be lit at the same height as the painted doors.
export const spareDoor = spare([
  '...............##...............',
  '..............#gl#..............',
  '..............#cg#..............',
  '.............#wggw#.............',
  '....##......#cwwwwc#......##....',
  '...#gl#....#cwwsswwc#....#gl#...',
  '...#cg#...#cws#gg#swc#...#cg#...',
  '..#cmms#.#cws#cllg#swc#.#cmms#..',
  '..#mhms##cws#scggcs#swc##mhms#..',
  '.#mmhsss#ssmms#cc#smmmss#mmhsss#',
  '.#mhmmmss#mhmmmssmmmms#mhmmmss#.',
  '#cgggggggc#ssssmmssss#cgggggggc#',
  '.#sssssss#mmmmssssmmmm#sssssss#.',
  '..#hmmmm#smmssmmmmssmms#hmmmm#..',
  '..#ms#ms#sssmmssssmmsss#ms#ms#..',
  '..#ms#ms#mmms#cggc#smmm#ms#ms#..',
  '..#hmmms#ss#cglgglgc#ss#hmmms#..',
  '..#sssmm#m#ggc####cgg#m#sssmm#..',
  '..#mh#ss#s#gcs#mm#scg#s#mh#ss#..',
  '..#s#c#s##gc#m#mm#m#cg##s#c#s#..',
  '..##glg###gc#m#mm#m#cg###glg##..',
  '..##lll###gc#cccccc#cg###lll##..',
  '..#s#c#s##gc#m#mm#m#cg##s#c#s#..',
  '..#hmmms##gc#m#mm#m#cg##hmmms#..',
  '..#sssmm##gc#cccccc#cg##sssmm#..',
  '..#mhsss##gc#m#mm#m#cg##mhsss#..',
  '.#hmmmmms#gc#m#mm#m#cg#hmmmmmms#',
  '.#sssssss#gc#m#mm#m#cg#ssssssss#',
  '.#hmmmmms#gc########cg#hmmmmms#.',
  '#hmmmmmmms#hhhhhhhhhh#hmmmmmmms#',
  '#sssssmmsshmmmmmmmmmmhssmmsssss#',
  '.########ssssssssssssss########.',
]);

export const spareResident = spare([
  '.....#####......',
  '....#abbbt#.....',
  '...#abbbtst#....',
  '..#abttttts#....',
  '..#bt#####ts#...',
  '..#t#wffff#s#...',
  '..#t#f#ff##s#...',
  '...#twfffws#....',
  '...#cggggc#.....',
  '..#bbtccgtb#....',
  '.#abt#btcttb#...',
  '.#bt#bttct#f#...',
  '.#fw#bttgt##c#..',
  '..##abttct#cgc#.',
  '...#bbttct#gll#.',
  '..#abbttgt##g#..',
  '..#bbtttcts##...',
  '..#ttttttss#....',
  '...###s###s#....',
  '...###..###.....',
]);

export const spareDesk = spare([
  '.........#####..',
  '........#glgsc#.',
  '.......#gc#ssg#.',
  '.......#gc#hc#..',
  '.......#gc###...',
  '..#####gc#......',
  '.#lflf#gc#......',
  '.#ffff#gc######.',
  '#cggggggggggggc#',
  '#wccccccccccccw#',
  '.#ww#ssscss#ww#.',
  '.#cw#wwwwww#cw#.',
  '.#cw########cw#.',
  '.#cw#......#cw#.',
  '.####......####.',
]);
