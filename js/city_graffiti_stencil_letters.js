// Original stencil silhouettes drawn without installed fonts.
// Bridge channels are removed from the vector geometry before rasterization;
// they never erase the wall. See docs/pixo/expansao-stencil.md.
const G=(width,outer,...eyes)=>({width,contours:[outer,...eyes]});
const PLATE={
 A:G(.77,'M0 1 L.3 0 L.7 0 L1 1 L.73 1 L.66 .76 L.32 .76 L.26 1 Z','M.39 .54 L.5 .18 L.6 .54 Z'),
 B:G(.76,'M0 0 L.71 0 L1 .18 L1 .39 L.84 .5 L1 .61 L1 .82 L.72 1 L0 1 Z','M.27 .19 L.66 .19 L.73 .25 L.73 .37 L.65 .41 L.27 .41 Z','M.27 .6 L.65 .6 L.73 .66 L.73 .77 L.64 .82 L.27 .82 Z'),
 C:G(.75,'M1 .19 L.8 0 L.21 0 L0 .21 L0 .8 L.21 1 L.8 1 L1 .8 L1 .64 L.73 .64 L.73 .74 L.64 .81 L.36 .81 L.27 .73 L.27 .28 L.36 .19 L.64 .19 L.73 .27 L.73 .36 L1 .36 Z'),
 D:G(.79,'M0 0 L.65 0 L1 .24 L1 .76 L.65 1 L0 1 Z','M.28 .2 L.55 .2 L.72 .32 L.72 .68 L.55 .8 L.28 .8 Z'),
 E:G(.67,'M0 0 L1 0 L1 .2 L.31 .2 L.31 .39 L.87 .39 L.87 .6 L.31 .6 L.31 .8 L1 .8 L1 1 L0 1 Z'),
 F:G(.65,'M0 0 L1 0 L1 .21 L.31 .21 L.31 .41 L.85 .41 L.85 .62 L.31 .62 L.31 1 L0 1 Z'),
 G:G(.79,'M1 .2 L.78 0 L.22 0 L0 .22 L0 .8 L.22 1 L.78 1 L1 .8 L1 .45 L.52 .45 L.52 .64 L.73 .64 L.73 .74 L.64 .81 L.36 .81 L.28 .73 L.28 .28 L.36 .19 L.64 .19 L.73 .28 L1 .28 Z'),
 H:G(.77,'M0 0 L.28 0 L.28 .39 L.72 .39 L.72 0 L1 0 L1 1 L.72 1 L.72 .61 L.28 .61 L.28 1 L0 1 Z'),
 I:G(.43,'M0 0 L1 0 L1 .18 L.73 .18 L.73 .82 L1 .82 L1 1 L0 1 L0 .82 L.27 .82 L.27 .18 L0 .18 Z'),
 J:G(.67,'M.2 0 L1 0 L1 .81 L.79 1 L.2 1 L0 .81 L0 .62 L.31 .62 L.31 .74 L.4 .81 L.62 .81 L.7 .74 L.7 .19 L.2 .19 Z'),
 K:G(.75,'M0 0 L.29 0 L.29 .39 L.69 0 L1 0 L.54 .46 L1 1 L.66 1 L.29 .57 L.29 1 L0 1 Z'),
 L:G(.64,'M0 0 L.31 0 L.31 .79 L1 .79 L1 1 L0 1 Z'),
 M:G(.93,'M0 1 L0 0 L.28 0 L.5 .43 L.72 0 L1 0 L1 1 L.75 1 L.75 .4 L.5 .82 L.25 .4 L.25 1 Z'),
 N:G(.8,'M0 1 L0 0 L.28 0 L.73 .62 L.73 0 L1 0 L1 1 L.73 1 L.27 .37 L.27 1 Z'),
 O:G(.8,'M.22 0 L.78 0 L1 .21 L1 .79 L.78 1 L.22 1 L0 .79 L0 .21 Z','M.36 .2 L.64 .2 L.73 .29 L.73 .71 L.64 .8 L.36 .8 L.27 .71 L.27 .29 Z'),
 P:G(.76,'M0 1 L0 0 L.72 0 L1 .2 L1 .45 L.72 .65 L.29 .65 L.29 1 Z','M.29 .2 L.64 .2 L.72 .27 L.72 .39 L.64 .46 L.29 .46 Z'),
 Q:G(.81,'M.22 0 L.78 0 L1 .21 L1 .79 L.85 .93 L1.06 1.12 L.79 1.19 L.59 1 L.22 1 L0 .79 L0 .21 Z','M.36 .2 L.64 .2 L.73 .29 L.73 .66 L.58 .54 L.43 .7 L.55 .8 L.36 .8 L.27 .71 L.27 .29 Z'),
 R:G(.78,'M0 1 L0 0 L.72 0 L1 .2 L1 .43 L.77 .63 L1.05 1 L.72 1 L.44 .65 L.29 .65 L.29 1 Z','M.29 .2 L.64 .2 L.72 .27 L.72 .39 L.64 .46 L.29 .46 Z'),
 S:G(.75,'M1 .19 L.79 0 L.2 0 L0 .2 L0 .43 L.2 .59 L.66 .59 L.73 .65 L.73 .75 L.65 .81 L.35 .81 L.27 .74 L.27 .66 L0 .66 L0 .81 L.2 1 L.8 1 L1 .8 L1 .55 L.8 .4 L.34 .4 L.27 .34 L.27 .25 L.35 .19 L.64 .19 L.73 .27 L.73 .32 L1 .32 Z'),
 T:G(.75,'M0 0 L1 0 L1 .22 L.64 .22 L.64 1 L.36 1 L.36 .22 L0 .22 Z'),
 U:G(.78,'M0 0 L.28 0 L.28 .73 L.37 .81 L.63 .81 L.72 .73 L.72 0 L1 0 L1 .8 L.78 1 L.22 1 L0 .8 Z'),
 V:G(.77,'M0 0 L.29 0 L.5 .72 L.71 0 L1 0 L.67 1 L.33 1 Z'),
 W:G(1.02,'M0 0 L.23 0 L.33 .65 L.43 .29 L.58 .29 L.68 .65 L.78 0 L1.01 0 L.84 1 L.61 1 L.5 .61 L.39 1 L.17 1 Z'),
 X:G(.76,'M0 0 L.31 0 L.5 .3 L.69 0 L1 0 L.66 .49 L1.02 1 L.7 1 L.5 .67 L.3 1 L-.02 1 L.34 .49 Z'),
 Y:G(.77,'M0 0 L.31 0 L.5 .37 L.69 0 L1 0 L.64 .61 L.64 1 L.36 1 L.36 .61 Z'),
 Z:G(.72,'M0 0 L1 0 L1 .2 L.35 .8 L1 .8 L1 1 L0 1 L0 .8 L.65 .2 L0 .2 Z'),
 0:G(.76,'M.23 0 L.77 0 L1 .21 L1 .79 L.77 1 L.23 1 L0 .79 L0 .21 Z','M.38 .2 L.62 .2 L.72 .3 L.72 .7 L.62 .8 L.38 .8 L.28 .7 L.28 .3 Z'),
 1:G(.49,'M0 .18 L.43 0 L.77 0 L.77 .8 L1 .8 L1 1 L.07 1 L.07 .8 L.39 .8 L.39 .25 L0 .41 Z'),
 2:G(.72,'M0 .2 L.22 0 L.77 0 L1 .2 L1 .42 L.36 .8 L1 .8 L1 1 L0 1 L0 .78 L.72 .36 L.72 .27 L.64 .2 L.36 .2 L.28 .27 L.28 .36 L0 .36 Z'),
 3:G(.71,'M0 0 L1 0 L1 .23 L.69 .45 L1 .62 L1 .81 L.78 1 L.2 1 L0 .8 L0 .67 L.28 .67 L.28 .74 L.36 .81 L.64 .81 L.72 .75 L.72 .67 L.53 .57 L.31 .57 L.31 .39 L.69 .2 L0 .2 Z'),
 4:G(.77,'M.52 0 L.87 0 L.87 .59 L1 .59 L1 .8 L.87 .8 L.87 1 L.58 1 L.58 .8 L0 .8 L0 .57 Z','M.58 .23 L.27 .59 L.58 .59 Z'),
 5:G(.71,'M.04 0 L1 0 L1 .21 L.32 .21 L.29 .4 L.76 .4 L1 .58 L1 .8 L.77 1 L.2 1 L0 .8 L0 .67 L.29 .67 L.29 .74 L.36 .81 L.64 .81 L.72 .74 L.72 .65 L.64 .6 L0 .6 Z'),
 6:G(.74,'M1 .13 L.78 .34 L.66 .2 L.39 .2 L.28 .31 L.28 .42 L.78 .42 L1 .6 L1 .81 L.78 1 L.22 1 L0 .8 L0 .22 L.24 0 L.78 0 Z','M.28 .61 L.28 .74 L.36 .81 L.64 .81 L.72 .74 L.72 .67 L.64 .61 Z'),
 7:G(.73,'M0 0 L1 0 L1 .22 L.45 1 L.12 1 L.67 .22 L0 .22 Z'),
 8:G(.74,'M.22 0 L.78 0 L1 .18 L1 .4 L.85 .5 L1 .6 L1 .81 L.78 1 L.22 1 L0 .81 L0 .6 L.15 .5 L0 .4 L0 .18 Z','M.36 .19 L.64 .19 L.72 .25 L.72 .34 L.64 .41 L.36 .41 L.28 .34 L.28 .25 Z','M.36 .6 L.64 .6 L.72 .67 L.72 .75 L.64 .81 L.36 .81 L.28 .75 L.28 .67 Z'),
 9:G(.74,'M0 .87 L.22 .66 L.34 .8 L.61 .8 L.72 .69 L.72 .58 L.22 .58 L0 .4 L0 .19 L.22 0 L.78 0 L1 .2 L1 .78 L.76 1 L.22 1 Z','M.28 .26 L.28 .33 L.36 .39 L.72 .39 L.72 .26 L.64 .19 L.36 .19 Z'),
 '&':G(.87,'M1.06 1 L.73 1 L.61 .89 L.43 1 L.19 1 L0 .82 L0 .62 L.24 .43 L.1 .29 L.1 .13 L.3 0 L.6 0 L.79 .15 L.79 .32 L.56 .48 L.68 .61 L.8 .42 L1.03 .54 L.85 .8 Z','M.37 .18 L.33 .22 L.44 .34 L.54 .26 L.5 .18 Z','M.29 .61 L.26 .69 L.26 .77 L.33 .83 L.43 .83 L.47 .77 Z'),
};

// Broad, hand-cut curves: the same matrix logic with open bowls, soft shoulders
// and a low waist. It is a separately drawn alphabet, not rounded PLATE vertices.
const CURVE={
 A:G(.86,'M0 1 L.19 .16 Q.24 0 .41 0 L.59 0 Q.76 0 .81 .16 L1 1 L.73 1 L.68 .76 L.32 .76 L.27 1 Z','M.38 .55 L.47 .19 L.53 .19 L.62 .55 Z'),
 B:G(.86,'M0 0 L.54 0 Q1 0 1 .25 Q1 .42 .79 .48 Q1.07 .56 1.04 .76 Q1 1 .57 1 L0 1 Z','M.28 .19 L.28 .39 L.53 .39 Q.72 .39 .72 .29 Q.72 .19 .53 .19 Z','M.28 .59 L.28 .81 L.56 .81 Q.76 .81 .76 .7 Q.76 .59 .56 .59 Z'),
 C:G(.85,'M1 .18 Q.85 -.01 .5 0 Q0 0 0 .5 Q0 1 .5 1 Q.85 1 1 .82 L.8 .63 Q.7 .8 .5 .8 Q.28 .8 .28 .5 Q.28 .2 .5 .2 Q.7 .2 .8 .37 Z'),
 D:G(.9,'M0 0 L.46 0 Q1.05 0 1.05 .5 Q1.05 1 .46 1 L0 1 Z','M.28 .2 L.28 .8 L.46 .8 Q.76 .8 .76 .5 Q.76 .2 .46 .2 Z'),
 E:G(.76,'M0 .12 Q0 0 .17 0 L1 0 L1 .21 L.3 .21 L.3 .4 L.84 .4 L.84 .6 L.3 .6 L.3 .79 L1 .79 L1 1 L.17 1 Q0 1 0 .88 Z'),
 F:G(.75,'M0 .12 Q0 0 .17 0 L1 0 L1 .21 L.3 .21 L.3 .42 L.86 .42 L.86 .62 L.3 .62 L.3 1 L0 1 Z'),
 G:G(.9,'M1 .18 Q.84 0 .51 0 Q0 0 0 .5 Q0 1 .51 1 Q.84 1 1.02 .79 L1.02 .45 L.51 .45 L.51 .64 L.74 .64 L.74 .73 Q.65 .81 .51 .81 Q.28 .81 .28 .5 Q.28 .19 .51 .19 Q.7 .19 .81 .36 Z'),
 H:G(.86,'M0 0 L.28 0 L.28 .4 L.73 .4 L.73 0 L1.01 0 L1.01 1 L.73 1 L.73 .6 L.28 .6 L.28 1 L0 1 Z'),
 I:G(.42,'M.02 0 L1 0 L1 .19 L.71 .19 L.71 .81 L1 .81 L1 1 L.02 1 L.02 .81 L.31 .81 L.31 .19 L.02 .19 Z'),
 J:G(.76,'M.2 0 L1 0 L1 .7 Q1 1 .51 1 Q0 1 0 .69 L.28 .61 Q.28 .8 .51 .8 Q.72 .8 .72 .65 L.72 .2 L.2 .2 Z'),
 K:G(.85,'M0 0 L.28 0 L.28 .41 L.68 0 L1.03 0 L.54 .49 L1.06 1 L.7 1 L.28 .58 L.28 1 L0 1 Z'),
 L:G(.73,'M0 0 L.29 0 L.29 .78 L1 .78 L1 1 L.18 1 Q0 1 0 .86 Z'),
 M:G(1.04,'M0 1 L0 0 L.27 0 L.5 .45 L.73 0 L1 0 L1 1 L.74 1 L.74 .4 L.5 .8 L.26 .4 L.26 1 Z'),
 N:G(.9,'M0 1 L0 0 L.28 0 L.74 .64 L.74 0 L1.02 0 L1.02 1 L.74 1 L.28 .36 L.28 1 Z'),
 O:G(.92,'M.5 0 Q1.04 0 1.04 .5 Q1.04 1 .5 1 Q-.04 1 -.04 .5 Q-.04 0 .5 0 Z','M.5 .2 Q.25 .2 .25 .5 Q.25 .8 .5 .8 Q.75 .8 .75 .5 Q.75 .2 .5 .2 Z'),
 P:G(.85,'M0 1 L0 0 L.56 0 Q1.04 0 1.04 .32 Q1.04 .65 .56 .65 L.29 .65 L.29 1 Z','M.29 .2 L.29 .45 L.54 .45 Q.75 .45 .75 .32 Q.75 .2 .54 .2 Z'),
 Q:G(.94,'M.5 0 Q1.04 0 1.04 .5 Q1.04 .77 .85 .91 L1.06 1.12 L.78 1.2 L.59 1 Q-.04 1 -.04 .5 Q-.04 0 .5 0 Z','M.5 .2 Q.25 .2 .25 .5 Q.25 .8 .5 .8 L.56 .79 L.4 .62 L.58 .48 L.72 .63 Q.75 .58 .75 .5 Q.75 .2 .5 .2 Z'),
 R:G(.88,'M0 1 L0 0 L.56 0 Q1.04 0 1.04 .32 Q1.04 .54 .79 .62 L1.09 1 L.73 1 L.45 .65 L.29 .65 L.29 1 Z','M.29 .2 L.29 .45 L.54 .45 Q.75 .45 .75 .32 Q.75 .2 .54 .2 Z'),
 S:G(.84,'M1 .2 Q.81 0 .51 0 Q0 0 0 .29 Q0 .56 .49 .6 Q.77 .63 .77 .73 Q.77 .81 .52 .81 Q.29 .81 .17 .65 L-.03 .83 Q.15 1 .52 1 Q1.05 1 1.05 .71 Q1.05 .42 .53 .39 Q.27 .37 .27 .28 Q.27 .19 .51 .19 Q.71 .19 .82 .35 Z'),
 T:G(.85,'M0 0 L1 0 L1 .22 L.64 .22 L.64 1 L.36 1 L.36 .22 L0 .22 Z'),
 U:G(.9,'M0 0 L.28 0 L.28 .65 Q.28 .8 .51 .8 Q.74 .8 .74 .65 L.74 0 L1.02 0 L1.02 .68 Q1.02 1 .51 1 Q0 1 0 .68 Z'),
 V:G(.87,'M0 0 L.3 0 L.5 .72 L.7 0 L1 0 L.68 1 L.32 1 Z'),
 W:G(1.13,'M0 0 L.24 0 L.34 .64 L.43 .3 L.58 .3 L.67 .64 L.78 0 L1.02 0 L.85 1 L.62 1 L.5 .62 L.39 1 L.17 1 Z'),
 X:G(.85,'M0 0 L.32 0 L.5 .3 L.68 0 L1 0 L.67 .49 L1.03 1 L.7 1 L.5 .68 L.3 1 L-.03 1 L.33 .49 Z'),
 Y:G(.86,'M0 0 L.31 0 L.5 .37 L.69 0 L1 0 L.64 .61 L.64 1 L.36 1 L.36 .61 Z'),
 Z:G(.83,'M0 0 L1 0 L1 .22 L.36 .79 L1 .79 L1 1 L0 1 L0 .78 L.64 .21 L0 .21 Z'),
 0:G(.85,'M.5 0 Q1.02 0 1.02 .5 Q1.02 1 .5 1 Q-.02 1 -.02 .5 Q-.02 0 .5 0 Z','M.5 .2 Q.27 .2 .27 .5 Q.27 .8 .5 .8 Q.73 .8 .73 .5 Q.73 .2 .5 .2 Z'),
 1:G(.54,'M0 .19 L.41 0 L.79 0 L.79 .8 L1 .8 L1 1 L.04 1 L.04 .8 L.41 .8 L.41 .26 L0 .42 Z'),
 2:G(.82,'M0 .22 Q.16 0 .51 0 Q1.03 0 1.03 .29 Q1.03 .47 .74 .61 L.36 .8 L1.03 .8 L1.03 1 L0 1 L0 .8 L.67 .44 Q.75 .4 .75 .3 Q.75 .2 .51 .2 Q.3 .2 .2 .37 Z'),
 3:G(.81,'M0 .19 Q.17 0 .5 0 Q1.02 0 1.02 .27 Q1.02 .43 .81 .5 Q1.06 .57 1.06 .73 Q1.06 1 .52 1 Q.17 1 -.02 .8 L.19 .64 Q.31 .81 .52 .81 Q.76 .81 .76 .71 Q.76 .59 .42 .59 L.33 .59 L.33 .4 L.42 .4 Q.73 .4 .73 .29 Q.73 .19 .5 .19 Q.31 .19 .2 .35 Z'),
 4:G(.86,'M.49 0 L.88 0 L.88 .59 L1.02 .59 L1.02 .8 L.88 .8 L.88 1 L.59 1 L.59 .8 L0 .8 L0 .57 Z','M.59 .23 L.28 .59 L.59 .59 Z'),
 5:G(.81,'M.05 0 L1 0 L1 .21 L.32 .21 L.29 .4 L.54 .4 Q1.06 .4 1.06 .7 Q1.06 1 .52 1 Q.17 1 -.02 .8 L.19 .64 Q.3 .81 .52 .81 Q.77 .81 .77 .7 Q.77 .58 .49 .58 L0 .6 Z'),
 6:G(.83,'M1.02 .16 L.81 .35 Q.7 .2 .52 .2 Q.28 .2 .28 .45 Q.42 .39 .58 .39 Q1.04 .39 1.04 .69 Q1.04 1 .52 1 Q0 1 0 .54 Q0 0 .52 0 Q.84 0 1.02 .16 Z','M.28 .64 Q.28 .81 .52 .81 Q.76 .81 .76 .7 Q.76 .58 .54 .58 Q.38 .58 .28 .64 Z'),
 7:G(.83,'M0 0 L1.03 0 L1.03 .22 Q.6 .64 .43 1 L.1 1 Q.35 .53 .68 .22 L0 .22 Z'),
 8:G(.84,'M.51 0 Q1.02 0 1.02 .26 Q1.02 .42 .82 .49 Q1.06 .57 1.06 .73 Q1.06 1 .51 1 Q-.04 1 -.04 .73 Q-.04 .57 .2 .49 Q0 .42 0 .26 Q0 0 .51 0 Z','M.51 .18 Q.28 .18 .28 .29 Q.28 .4 .51 .4 Q.74 .4 .74 .29 Q.74 .18 .51 .18 Z','M.51 .6 Q.25 .6 .25 .71 Q.25 .82 .51 .82 Q.77 .82 .77 .71 Q.77 .6 .51 .6 Z'),
 9:G(.83,'M-.02 .84 L.19 .65 Q.3 .8 .48 .8 Q.72 .8 .72 .55 Q.58 .61 .42 .61 Q-.04 .61 -.04 .31 Q-.04 0 .48 0 Q1 0 1 .46 Q1 1 .48 1 Q.16 1 -.02 .84 Z','M.72 .36 Q.72 .19 .48 .19 Q.24 .19 .24 .3 Q.24 .42 .46 .42 Q.62 .42 .72 .36 Z'),
 '&':G(.98,'M1.08 1 L.76 1 L.63 .89 Q.49 1 .31 1 Q-.03 1 -.03 .73 Q-.03 .55 .24 .43 Q.07 .28 .1 .17 Q.14 0 .46 0 Q.8 0 .8 .22 Q.8 .37 .56 .49 L.69 .62 L.82 .43 L1.04 .55 L.86 .81 Z','M.42 .18 Q.34 .18 .34 .24 Q.34 .27 .44 .35 Q.56 .28 .56 .24 Q.56 .18 .42 .18 Z','M.3 .6 Q.22 .65 .25 .73 Q.27 .82 .38 .82 Q.45 .82 .48 .77 Z'),
};

function hash(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;return h>>>0;}
export function stencilLetterProfile(writerSeed=0){
 const h=hash(`stencil:${writerSeed}`),family=h&1;
 return{family,familyName:family?'curva':'placa',width:1,slant:0,tracking:family?.095:.075,rise:0,arch:0,flourish:0};
}
function flatten(source){
 const ts=source.match(/[MLQCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)/gi)||[],out=[];let i=0,prev=null;
 while(i<ts.length){const op=ts[i++].toUpperCase();if(op==='Z')continue;
  const n=op==='C'?6:op==='Q'?4:2,v=ts.slice(i,i+n).map(Number);i+=n;
  const p={x:v[n-2],y:v[n-1]};
  if(op==='M'||op==='L')out.push(p);
  else if(prev)for(let s=1;s<=12;s++){const t=s/12,u=1-t;
   out.push(op==='Q'?{x:u*u*prev.x+2*u*t*v[0]+t*t*p.x,y:u*u*prev.y+2*u*t*v[1]+t*t*p.y}:
    {x:u*u*u*prev.x+3*u*u*t*v[0]+3*u*t*t*v[2]+t*t*t*p.x,y:u*u*u*prev.y+3*u*u*t*v[1]+3*u*t*t*v[3]+t*t*t*p.y});
  }prev=p;
 }
 return out;
}
function halfPlane(polygon,nx,ny,at,side){
 const result=[];if(!polygon.length)return result;
 let a=polygon.at(-1),da=(a.x*nx+a.y*ny-at)*side;
 for(const b of polygon){const db=(b.x*nx+b.y*ny-at)*side;
  if((da>=0)!==(db>=0)){const t=da/(da-db);result.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
  if(db>=0)result.push(b);a=b;da=db;
 }
 return result;
}
function area(p){let a=0;for(let i=0;i<p.length;i++){const b=p[(i+1)%p.length];a+=p[i].x*b.y-b.x*p[i].y;}return Math.abs(a)/2;}
const num=n=>+n.toFixed(6);
function joinTouchingContours(polygons){
 // The clipped eye and exterior share part of a channel boundary. Keeping
 // both edges would cancel in ideal evenodd geometry, but Canvas antialiasing
 // can leave a hairline across the channel. Split and cancel coincident edges
 // before rebuilding the actual positive outlines; no paint-time mask needed.
 const vertices=polygons.flat(),edges=new Map(),points=new Map();
 const key=p=>`${num(p.x)},${num(p.y)}`;
 for(const polygon of polygons)for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;
  if(len2<1e-14)continue;
  const cuts=[{t:0,p:a},{t:1,p:b}];
  for(const p of vertices){const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/len2;
   if(t>1e-8&&t<1-1e-8&&Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)<1e-8)cuts.push({t,p});
  }
  cuts.sort((a,b)=>a.t-b.t);
  for(let j=1;j<cuts.length;j++){
   const p=cuts[j-1].p,q=cuts[j].p,k=key(p),l=key(q);if(k===l)continue;
   points.set(k,{x:num(p.x),y:num(p.y)});points.set(l,{x:num(q.x),y:num(q.y)});
   const edge=k<l?`${k}/${l}`:`${l}/${k}`;
   if(edges.has(edge))edges.delete(edge);else edges.set(edge,[k,l]);
  }
 }
 const graph=new Map();
 for(const [edge,[a,b]]of edges){
  if(!graph.has(a))graph.set(a,[]);if(!graph.has(b))graph.set(b,[]);
  graph.get(a).push({edge,to:b});graph.get(b).push({edge,to:a});
 }
 const used=new Set(),out=[];
 for(const [edge,[start]]of edges){
  if(used.has(edge))continue;
  const polygon=[];let at=start;
  do{
   polygon.push(points.get(at));const next=graph.get(at)?.find(e=>!used.has(e.edge));
   if(!next)break;used.add(next.edge);at=next.to;
  }while(at!==start&&polygon.length<=edges.size);
  if(polygon.length>=3&&area(polygon)>1e-8)out.push(polygon);
 }
 return out;
}
function bridgeSpec(base,family){
 // A bridge joins one counter to the surrounding matrix by a local channel.
 // Its reach ends inside the eye; it never slices an unrelated opposite stem.
 // Open letters already belong to a connected matrix and need no seam.
 const right=(at,gap=.07,nx=0)=>({nx,ny:1,at,gap,reach:{nx:1,ny:0,at:.5,side:1}});
 const top=(at=.5,gap=.07,ny=0)=>({nx:1,ny,at,gap,reach:{nx:0,ny:1,at:.42,side:-1}});
 const left=(at,gap=.07)=>({nx:0,ny:1,at,gap,reach:{nx:1,ny:0,at:.4,side:-1}});
 if(base==='A')return[top(.5,family?.08:.07)];
 if('B8'.includes(base))return family?[right(.35,.075,.15),right(.79,.075,.15)]:[right(.3),right(.71)];
 if(base==='&')return[right(.25,.065),left(.71,.065)];
 if('OQ0'.includes(base))return[top(family?.59:.5,family?.085:.07,family?.18:0)];
 if(base==='D')return[right(family?.59:.5,family?.08:.07,family?.16:0)];
 if('PR'.includes(base))return[right(family?.4:.31,family?.08:.07,family?.16:0)];
 if(base==='4')return[right(family?.57:.49,family?.08:.07,family?.16:0)];
 if(base==='6')return[right(family?.78:.7,family?.08:.07,family?.16:0)];
 if(base==='9')return[left(.29,family?.08:.07)];
 return[];
}
function cutBridge(polygon,bridge){
 // Keep the part beyond the channel's finite reach, then clip the active part
 // on both banks. This also works for an eye contour with evenodd filling.
 const r=bridge.reach,out=[];
 if(r){
  const untouched=halfPlane(polygon,r.nx,r.ny,r.at,-r.side);
  if(untouched.length>=3&&area(untouched)>1e-8)out.push(untouched);
  polygon=halfPlane(polygon,r.nx,r.ny,r.at,r.side);
 }
 for(const [at,side]of [[bridge.at-bridge.gap/2,-1],[bridge.at+bridge.gap/2,1]]){
  const part=halfPlane(polygon,bridge.nx,bridge.ny,at,side);
  if(part.length>=3&&area(part)>1e-8)out.push(part);
 }
 return out;
}
const CACHE=new Map();
/** Closed contours with physical bridge channels already excluded. All paths
 * must be filled together with evenodd; clipped counter contours meet a channel
 * boundary and never leave a floating island in the negative matrix. */
export function stencilLetterGlyph(base,writerSeed=0){
 const p=stencilLetterProfile(writerSeed),source=(p.family?CURVE:PLATE)[base];if(!source)return null;
 const key=`${p.family}:${base}`;if(CACHE.has(key))return CACHE.get(key);
 const bridges=bridgeSpec(base,p.family);let polygons=source.contours.map(flatten);
 for(const b of bridges)polygons=polygons.flatMap(polygon=>cutBridge(polygon,b));
 const paths=joinTouchingContours(polygons).map(p=>'M'+p.map(v=>`${num(v.x)} ${num(v.y)}`).join(' L')+' Z');
 const glyph=Object.freeze({width:source.width,paths:Object.freeze(paths),face:true,family:p.family,familyName:p.familyName,
  bridges:Object.freeze(bridges.map(b=>Object.freeze({...b,reach:b.reach&&Object.freeze({...b.reach})}))),details:Object.freeze([])});
 if(CACHE.size>=128)CACHE.delete(CACHE.keys().next().value);CACHE.set(key,glyph);return glyph;
}
