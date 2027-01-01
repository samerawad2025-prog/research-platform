// The mark on the platform's link pictures: the two Niles meeting at Khartoum.
// The White Nile comes up from the south, the Blue Nile joins it from the east,
// and they run north side by side without mixing. It is drawn large on the home
// picture (scripts/share-art/render.cjs) and short on the band of a study card
// without a photograph (app/research/[publicId]/share.jpg). Each path is a
// thick stroke, in the pixels of the picture it belongs to. Plain CommonJS, so
// the drawing script and the route share it.

const RIVER = {
  navy: '#0e2333',
  white: '#eef3f6',
  blue: '#3d8fd1',
  // The home picture, 1200 by 630.
  home: { width: 112, white: 'M470,660 C470,470 604,440 604,250 V-20', blue: 'M1230,600 C970,500 734,460 734,250 V-20' },
  // A study card's band, 1200 by 206: on the right for an English record,
  band: { width: 42, white: 'M934,226 C934,150 984,140 984,80 V-10', blue: 'M1210,200 C1120,168 1034,152 1034,80 V-10' },
  // and on the left for an Arabic one. The drawing is not mirrored: it is a
  // place, so the White Nile stays to the west.
  bandRtl: { width: 42, white: 'M166,226 C166,150 216,140 216,80 V-10', blue: 'M366,226 C366,150 266,140 266,80 V-10' },
}

module.exports = { RIVER }
