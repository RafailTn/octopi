// Small enamel nameplates, outside the plotting plane. The brass catch can
// point at a stored stop. It never uses an answer or a derived statistic.
import { s } from '../../app/runtime/dom.js';

const brass = '#dbad6c', gilt = '#ffe1a0', shade = '#855b3c', ink = '#111c27', steel = '#819cad';
const line = (d, stroke = brass, width = 1.5) => s('path', { d, stroke, 'stroke-width':width, fill:'none' });
const face = (d, fill, stroke = brass) => s('path', { d, fill, stroke });
const disk = (cx,cy,r,fill,stroke = ink) => s('circle',{cx,cy,r,fill,stroke});

function register() {
  return [
    face('M14 9L55 7L59 32L17 34Z', '#824831'),
    face('M17 7L53 5L56 28L20 30Z', '#ba9567', shade),
    face('M19 5L51 4L54 26L21 28Z', '#e5cc98', gilt),
    line('M24 11L47 10M25 15L48 14M25 19L42 18M30 7L32 25', '#836454', 1),
    face('M11 20H20L24 25H51L55 20H61L58 34H14Z', '#6f4437'),
    line('M15 31H57', shade), face('M31 27H43V31H31Z', brass, gilt),
  ];
}

function optics() {
  return [
    line('M11 31H62M16 33V36M55 33V36', shade, 3), line('M10 30H63M25 23V30M45 25V30'),
    face('M10 11H17V23H10ZM53 6H59V27H53Z', '#456079'),
    face('M26 5Q15 16 26 27Q35 16 26 5Z', '#62abb6'),
    face('M43 6Q52 16 43 26Q36 16 43 6Z', '#284e6b'),
    line('M17 12H26L43 20L54 16L43 12L26 20H17', '#b4edec', 1.3),
    line('M25 9L23 14M42 13L44 9', '#ecfff8'), line('M54 9V23', gilt),
    disk(25,31,2,brass),disk(44,31,2,brass),
  ];
}

function recorder() {
  return [
    line('M11 32H62M16 31V13M57 31V13',shade,3),
    face('M21 7H49V29H21Z', '#9c673d'),face('M25 8H46V27H25Z', '#c1d4b8', '#90b4a1'),
    line('M28 10V25M32 10V25M36 10V25M40 10V25M44 10V25', '#89a591', .85),
    line('M26 12H45M26 22H45','#809e92',1),
    ...[21,50].map(x=>s('ellipse',{cx:x,cy:18,rx:5,ry:11,fill:shade,stroke:brass,'stroke-width':2})),
    line('M10 18H21M50 18H60', steel, 3),disk(21,18,3,gilt),disk(50,18,3,gilt),
    line('M59 30L45 13',ink,4),line('M59 30L45 13',gilt,1.5),disk(59,30,3,brass),
  ];
}

function sluice() {
  return [
    face('M16 31V8H51V31H46V12H21V31Z','#54727c'),
    line('M33 5V20M25 5H41',brass,2.4),disk(33,5,2.6,gilt),
    face('M23 15H44V25H23Z','#955b46'),line('M24 18H43M24 22H43',shade),
    line('M11 24H16M51 24H61M9 29Q15 25 21 29T33 29T45 29T57 29T65 29','#78c8cf',2),
    line('M11 34Q17 30 23 34T35 34T47 34T59 34','#aedede'),
    disk(19,10,1.5,gilt),disk(49,10,1.5,gilt),
  ];
}

const drawings = { foundations:register, maths:optics, modelling:recorder, causal:sluice };
export function benchPlate(island) {
  const draw = drawings[island];
  if (!draw) return null;
  return s('svg',{class:'bench-plate',viewBox:'0 0 84 40','aria-hidden':'true','stroke-linejoin':'round','stroke-linecap':'round'},
    face('M1 6L6 1H78L83 6V34L78 39H6L1 34Z',ink,shade),
    line('M2 9V6L7 2H77L82 6V9', brass,1),
    disk(6,20,2,brass),line('M5 19L7 21',shade,1),draw(),
    line('M73 9V31',steel,6),line('M73 9V31',ink,3),
    s('g',{class:'bench-catch'},disk(73,28,5,brass,shade),disk(73,28,2.75,ink,gilt),line('M72 29L74 27',gilt,1)));
}
