// Original vector lettering for Suburban. No font files,
// traced signatures or photographs are embedded. Coordinates describe the gesture;
// the tool is painted afterwards, with isotropic widths in final canvas pixels.
const STYLES=new Set(['pixo','tag','bomb','bubble']);
const MARKS=new Set(['\u0300','\u0301','\u0302','\u0303','\u0308','\u0327']);
const P=(width,...paths)=>({width,paths});

// Tall, open counterforms and economical, angular strokes. These are complete
// letter drawings rather than a common segment grid or modified system font.
const PIXO={
 A:P(.54,'M0 1 L.47 0 L1 1','M.2 .65 L.75 .45'),
 B:P(.49,'M0 1 L0 0 L.91 .23 L.1 .49 L1 .73 L0 1'),
 C:P(.47,'M1 .13 L.5 0 L0 .48 L.47 1 L1 .78'),
 D:P(.51,'M0 1 L0 0 L1 .47 Z'),
 E:P(.45,'M1 .06 L0 0 L0 1 L1 .85','M0 .49 L.8 .34'),
 F:P(.44,'M0 1 L0 0 L1 .14','M0 .48 L.8 .33'),
 G:P(.53,'M.93 .18 L.48 0 L0 .45 L.42 1 L1 .85 L1 .52 L.55 .61'),
 H:P(.52,'M0 0 L0 1','M1 0 L1 1','M0 .59 L1 .4'),
 I:P(.18,'M.5 0 L.5 1','M0 .02 L1 .02'),
 J:P(.43,'M.12 .04 L1 0 L1 .84 L.48 1 L0 .72'),
 K:P(.51,'M0 0 L0 1','M1 0 L.08 .57 L1 1'),
 L:P(.44,'M0 0 L0 1 L1 .79'),
 M:P(.67,'M0 1 L0 0 L.5 .51 L1 0 L1 1'),
 N:P(.55,'M0 1 L0 0 L1 .89 L1 0'),
 O:P(.53,'M.49 0 L1 .5 L.5 1 L0 .48 Z'),
 P:P(.49,'M0 1 L0 0 L1 .25 L0 .55'),
 Q:P(.55,'M.48 0 L1 .47 L.5 .97 L0 .47 Z','M.45 .7 L1 1.12'),
 R:P(.52,'M0 1 L0 0 L.98 .22 L.04 .53 L1 1'),
 S:P(.49,'M1 .1 L.49 0 L0 .32 L1 .66 L.46 1 L0 .86'),
 T:P(.51,'M0 .1 L1 0','M.51 .07 L.51 1'),
 U:P(.53,'M0 0 L0 .77 L.48 1 L1 .74 L1 0'),
 V:P(.55,'M0 0 L.5 1 L1 0'),
 W:P(.73,'M0 0 L.2 1 L.5 .44 L.8 1 L1 0'),
 X:P(.51,'M0 0 L1 1','M1 0 L0 1'),
 Y:P(.54,'M0 0 L.5 .47 L1 0','M.5 .47 L.5 1'),
 Z:P(.51,'M0 .08 L1 0 L0 1 L1 .9'),
 0:P(.52,'M.28 0 L.83 .04 L1 .75 L.7 1 L.16 .91 L0 .22 Z','M.17 .83 L.8 .13'),
 1:P(.3,'M0 .2 L.66 0 L.66 1','M.17 1 L1 1'),
 2:P(.5,'M0 .23 L.43 0 L1 .2 L0 1 L1 .88'),
 3:P(.47,'M0 .1 L1 0 L.35 .45 L1 .65 L.37 1 L0 .85'),
 4:P(.53,'M.63 1 L.63 0 L0 .66 L1 .55'),
 5:P(.48,'M1 0 L0 .09 L0 .44 L.91 .55 L1 .8 L.36 1 L0 .83'),
 6:P(.5,'M.95 .03 L.4 .12 L0 .6 L.2 1 L.78 .9 L1 .65 L.61 .49 L0 .6'),
 7:P(.5,'M0 .06 L1 0 L.27 1','M.18 .53 L.87 .43'),
 8:P(.51,'M.43 0 L.98 .23 L0 .72 L.48 1 L1 .72 L0 .24 Z'),
 9:P(.5,'M1 .42 L.18 .5 L0 .19 L.54 0 L1 .13 L.95 .7 L.35 1'),
};

const PIXO_FAMILIES=[{
 A:P(.52,'M0 1 L.49 0 L1 1','M.12 .58 L.48 .74 L.87 .55'),
 B:P(.48,'M0 1 L0 0 L.91 .18 L.12 .44 L1 .67 L0 1'),
 D:P(.49,'M0 1 L0 0 L.43 .13 L1 .48 L.42 .83 Z'),
 E:P(.48,'M1 0 L0 .19 L.67 .47 L0 1 L1 .8'),
 F:P(.48,'M0 1 L.04 .14 L1 0','M.02 .47 L.78 .25'),
 H:P(.48,'M0 0 L0 1','M1 0 L1 1','M0 .43 L.47 .61 L1 .4'),
 M:P(.64,'M0 1 L0 0 L.5 .36 L1 0 L1 1'),
 N:P(.52,'M0 1 L0 0 L1 .7 L1 0 L.94 1'),
 P:P(.48,'M0 1 L0 0 L1 .17 L.54 .45 L0 .35'),
 R:P(.5,'M0 1 L0 0 L1 .18 L.12 .47 L.66 .69 L1 1'),
 S:P(.48,'M1 .06 L.48 0 L0 .3 L.73 .47 L1 .72 L.46 1 L0 .87'),
 U:P(.5,'M0 0 L0 .74 L.5 1 L1 .73 L1 0'),
 Y:P(.5,'M0 0 L.5 .34 L1 0','M.5 .34 L.5 1 L.16 .82'),
}, {
 A:P(.54,'M0 1 L.13 .31 Q.17 .13 .5 .04 Q.83 .13 .87 .31 L1 1','M.08 .53 Q.48 .3 .92 .52'),
 B:P(.5,'M0 1 L0 .03 Q.49 .18 .96 .02','M0 .29 Q1 .13 1 .42 L.04 .61 Q1 .45 1 .78 L0 1'),
 C:P(.49,'M1 .12 Q.55 -.04 .1 .2 L0 .65 Q.28 1.03 .78 1 L1 .8'),
 D:P(.51,'M0 1 L0 .02 Q.56 .04 .97 .34 L1 .65 Q.55 .98 0 1'),
 E:P(.5,'M1 .05 Q.39 -.01 0 .22 L.56 .48 L0 .86 Q.41 1.02 1 .89'),
 F:P(.49,'M0 1 L0 .13 Q.55 .08 1 0','M0 .46 Q.42 .28 .87 .36'),
 G:P(.53,'M1 .12 Q.49 -.13 .08 .26 L0 .72 Q.34 1.09 1 .8 L1 .49 Q.76 .59 .53 .56'),
 H:P(.5,'M0 .02 L0 1','M1 .02 L1 1','M0 .59 Q.49 .25 1 .58'),
 M:P(.65,'M0 1 L0 .01 Q.3 .12 .5 .43 Q.7 .1 1 .01 L1 1'),
 N:P(.53,'M0 1 L0 .02 Q.4 .31 1 .68 L1 0','M.7 .89 Q.85 .97 1 1'),
 O:P(.52,'M.5 0 Q1 .23 1 .5 Q1 .82 .5 1 Q0 .81 0 .5 Q0 .23 .5 0'),
 P:P(.5,'M0 1 L0 .06 Q.54 -.06 1 .18 L.89 .41 Q.45 .55 0 .4'),
 R:P(.52,'M0 1 L0 .06 Q.55 -.06 1 .18 L.89 .4 L.13 .49 Q.63 .66 1 1'),
 S:P(.5,'M1 .1 Q.44 -.12 .02 .2 L.1 .41 L.88 .59 L1 .81 Q.5 1.12 0 .88'),
 U:P(.51,'M0 0 L0 .78 Q.5 1.11 1 .77 L1 0'),
 Y:P(.51,'M0 0 Q.18 .37 .5 .42 Q.8 .34 1 0','M.5 .42 L.5 1 Q.2 1.01 .1 .9'),
}, {
 A:P(.5,'M0 1 L0 .42 L.5 0 L1 .42 L1 1','M0 .42 L.5 .62 L1 .42'),
 B:P(.47,'M0 1 L0 0 L1 .21 L.2 .49 L1 .79 Z'),
 C:P(.47,'M1 0 L.22 .17 L0 .5 L.22 .85 L1 1'),
 D:P(.48,'M0 0 L1 .48 L0 1 L.1 .18'),
 E:P(.49,'M1 0 L0 .3 L.49 .49 L0 .75 L1 1'),
 F:P(.46,'M0 1 L0 .21 L1 0','M0 .52 L.83 .31'),
 H:P(.5,'M0 0 L0 1','M1 0 L1 1','M0 .34 L.5 .56 L1 .34'),
 M:P(.66,'M0 1 L0 0 L.5 .43 L1 0 L1 1','M.5 .43 L.5 .83'),
 N:P(.51,'M0 1 L0 0 L1 .67 L1 0','M.73 .85 L1 1'),
 O:P(.5,'M.5 0 L1 .5 L.5 1 L0 .5 Z'),
 P:P(.46,'M0 1 L0 0 L1 .21 L.2 .51 L0 .4'),
 R:P(.5,'M0 1 L0 0 L1 .21 L.15 .51 L1 1','M.15 .51 L.65 .61'),
 S:P(.47,'M1 0 L0 .28 L1 .7 L0 1','M0 .28 L.58 .23','M1 .7 L.38 .76'),
 U:P(.51,'M0 0 L0 .5 L.5 1 L1 .5 L1 0'),
 W:P(.7,'M0 0 L.18 1 L.5 .6 L.82 1 L1 0','M.5 .6 L.5 .25'),
 Y:P(.5,'M0 0 L.5 .35 L1 0','M.5 .35 L.5 1 L.85 .8'),
}];

// Loops, hooks and returns are drawn into each tag. Actual entry and exit
// anchors decide which neighbouring gestures can join without an invented spur.
const TAG={
 A:P(.75,'M0 .91 Q.17 .38 .51 .03 Q.62 -.05 .64 .12 L.84 .98 Q.88 1.04 1 .81','M.12 .66 Q.49 .52 .83 .62'),
 B:P(.75,'M0 .91 Q.28 .27 .37 .02 Q.08 -.05 .04 .16 Q.01 .36 .38 .2 Q1 -.09 .94 .18 Q.89 .43 .34 .5 Q1.12 .35 .99 .72 Q.83 1.09 .3 .94 Q.2 .84 .44 .74 L1 .84'),
 C:P(.73,'M.94 .25 Q1.1 -.02 .67 .03 Q.19 .08 .05 .54 Q-.13 1.02 .38 .99 Q.74 .96 1 .81'),
 D:P(.78,'M0 .91 Q.24 .4 .37 .02 Q.53 -.03 .47 .23 L.28 .91 Q.93 1.06 .99 .45 Q1.03 .05 .37 .03','M.26 .91 Q.66 1.04 1 .82'),
 E:P(.68,'M.98 .16 Q.69 -.04 .38 .09 Q.01 .25 .38 .48 Q-.17 .54 .04 .84 Q.35 1.16 1 .82'),
 F:P(.72,'M0 .92 Q.3 .8 .44 .19 Q.54 -.08 .25 .04 Q-.02 .17 .24 .24 Q.68 .33 1 .03','M.13 .58 Q.49 .46 .83 .5'),
 G:P(.8,'M.97 .18 Q.74 -.13 .34 .16 Q-.11 .49 .06 .84 Q.27 1.18 .77 .89 Q1.1 .65 .89 .51 L.5 .63','M.83 .56 Q.9 1.22 .5 1.18'),
 H:P(.77,'M0 .92 Q.19 .58 .4 .02 Q.51 -.12 .45 .15 L.28 .88','M.1 .61 Q.54 .46 .84 .41','M.98 .02 Q.71 .69 .77 .91 Q.79 1.02 1 .82'),
 I:P(.38,'M0 .09 Q.59 -.07 1 .04','M.72 .02 Q.38 .69 .22 .96','M0 .94 Q.57 1.04 1 .83'),
 J:P(.62,'M0 .16 Q.56 -.04 1 .02 Q.91 .42 .68 .93 Q.43 1.39 .03 1.09 Q-.12 .92 .23 .77'),
 K:P(.77,'M0 .94 Q.21 .52 .39 .02','M1 .01 Q.63 .46 .19 .62 Q.53 .35 .67 .71 Q.82 1.05 1 .82'),
 L:P(.67,'M0 .92 Q.33 .47 .49 .08 Q.53 -.09 .36 -.03 Q.1 .06 .26 .22 Q.43 .34 .21 .88 Q.58 .71 1 .86'),
 M:P(.96,'M0 .92 L.29 .08 Q.37 -.12 .38 .12 L.41 .73 L.8 .04 Q.89 -.06 .87 .17 L.83 .92 L1 .81'),
 N:P(.82,'M0 .94 L.32 .04 Q.37 -.07 .42 .09 L.67 .9 Q.74 1.03 .78 .82 L1 .02'),
 O:P(.77,'M.95 .79 Q.19 1.27 .03 .78 Q-.1 .3 .4 .06 Q.92 -.17 .99 .32 Q1.03 .63 .56 .7 Q.44 .72 .61 .82 L1 .87'),
 P:P(.73,'M0 .92 Q.22 .51 .42 .02','M.11 .2 Q.74 -.19 .98 .1 Q1.21 .46 .35 .55'),
 Q:P(.78,'M.91 .79 Q.24 1.22 .04 .78 Q-.14 .31 .4 .07 Q.98 -.16 .99 .32 Q1.04 .65 .58 .78','M.31 .83 Q.7 .7 1.14 1.06'),
 R:P(.79,'M0 .93 Q.28 .32 .39 .03','M.07 .22 Q.79 -.19 1 .12 Q1.16 .43 .29 .54 Q.58 .45 .72 .76 Q.87 1.02 1.07 .81'),
 S:P(.73,'M1 .17 Q.68 -.15 .27 .12 Q-.06 .36 .49 .56 Q1.08 .78 .63 .99 Q.26 1.17 0 .84'),
 T:P(.77,'M0 .18 Q.46 -.06 1 .04','M.62 .06 Q.45 .42 .26 .95 Q.57 .92 .77 .82'),
 U:P(.79,'M.3 .02 Q-.12 .91 .16 .98 Q.43 1.04 .9 .08 L.72 .81 Q.69 1.04 1 .82'),
 V:P(.8,'M.09 .03 Q.13 .53 .1 .96 Q.41 1.08 1 .02'),
 W:P(1.04,'M.13 .03 L.07 .93 Q.05 1.09 .25 .86 L.59 .29 L.57 .91 Q.59 1.09 .77 .8 L1.02 .05'),
 X:P(.76,'M.07 .05 Q.55 .35 .72 .98 L1 .84','M1 .02 Q.36 .68 0 1.03'),
 Y:P(.77,'M.13 .04 Q-.08 .63 .22 .59 Q.57 .55 1 .03 Q.7 .65 .47 1.01 Q.24 1.31 0 1.1'),
 Z:P(.78,'M0 .12 Q.53 -.01 1 .03 Q.4 .52 .06 .94 Q.67 .76 1 .9','M.23 .54 Q.57 .44 .85 .5'),
 0:P(.75,'M.74 .02 Q.14 -.07 .02 .56 Q-.1 1.15 .51 1 Q1.06 .87 1 .3 Q.97 -.03 .74 .02','M.1 .87 Q.56 .52 .91 .16'),
 1:P(.42,'M0 .28 Q.52 .09 .83 0 L.31 .96 Q.71 .88 1 .84'),
 2:P(.72,'M0 .25 Q.36 -.17 .84 .08 Q1.2 .28 .68 .63 L.08 .97 Q.62 .81 1 .91'),
 3:P(.69,'M0 .19 Q.52 -.1 .95 .07 Q.86 .38 .37 .5 Q1.16 .3 .97 .74 Q.77 1.14 .12 .92'),
 4:P(.72,'M.66 1 L.99 .03','M.44 .03 L0 .65 Q.43 .54 1 .59'),
 5:P(.71,'M1 .04 Q.55 .17 .16 .06 L0 .51 Q.7 .3 .95 .59 Q1.15 .95 .4 1 Q.15 .99 .05 .87'),
 6:P(.74,'M1 .09 Q.29 -.18 .06 .55 Q-.13 1.18 .57 .98 Q1.15 .81 .85 .55 Q.61 .37 .09 .63'),
 7:P(.75,'M0 .1 Q.45 -.01 1 .04 Q.51 .51 .3 1','M.19 .59 Q.56 .41 .87 .43'),
 8:P(.73,'M.47 .04 Q-.04 .08 .19 .35 Q.42 .61 .91 .72 Q1.18 1.05 .47 1 Q-.25 .91 .14 .61 Q.61 .29 .86 .14 Q1.01 -.07 .47 .04'),
 9:P(.73,'M.92 .35 Q.27 .84 .04 .48 Q-.14 .1 .48 .03 Q1.16 -.07 .95 .53 Q.75 1.08 .19 1'),
};

// Distinct closed front drawings are assigned below, with enclosed counters.
const BOMB={},BUBBLE={};

// Filled fronts have swollen shoulders, pinched joins and heavy lower lobes.
// Counterforms are enclosed contours; proportions belong to each letter, with
// no independent random wobble and no component-line outlines inside the face.
const BOMB_FACES={
 A:P(.96,'M.04 .93 Q-.08 .72 .04 .37 Q.12 -.04 .44 .01 Q.72 -.08 .8 .21 Q.9 .45 1 .82 Q1.08 1.04 .77 1 Q.57 1.05 .57 .8 L.32 .82 Q.31 1.07 .09 1 Z','M.37 .56 Q.37 .25 .46 .27 Q.56 .33 .55 .53 Z'),
 B:P(.97,'M.03 .89 L.04 .2 Q-.01 -.05 .38 .01 Q.89 -.05 .91 .24 Q.94 .4 .74 .45 Q1.12 .5 1 .78 Q.97 1.06 .53 1 Q.02 1.05 .03 .89 Z','M.31 .22 Q.68 .1 .63 .29 L.31 .38 Z','M.31 .64 Q.84 .48 .7 .78 Q.59 .91 .31 .83 Z'),
 C:P(.91,'M.99 .19 Q.89 -.07 .45 .01 Q.03 .04 .01 .5 Q-.06 1.11 .56 1 Q.96 1.03 1 .77 Q.98 .61 .76 .67 Q.43 .88 .33 .61 Q.26 .33 .51 .28 Q.72 .22 .77 .38 Z'),
 D:P(.98,'M.02 .18 Q-.01 .04 .29 .02 Q.86 -.11 .97 .29 Q1.14 .75 .85 .95 Q.64 1.07 .25 .99 Q.01 1.05 .02 .86 Z','M.32 .27 L.31 .75 Q.72 .92 .68 .45 Q.67 .21 .32 .27 Z'),
 E:P(.91,'M.04 .18 Q.02 -.03 .38 .01 L.81 .01 Q1.07 .05 .91 .3 Q.75 .44 .39 .33 L.37 .43 Q.87 .3 .86 .55 Q.89 .7 .37 .67 L.36 .76 Q.68 .65 .94 .75 Q1.1 .99 .8 1 Q.5 1.05 .17 .99 Q-.06 1.04 .04 .18 Z'),
 F:P(.88,'M.04 .19 Q.02 -.05 .42 .01 L.84 .01 Q1.07 .07 .91 .31 Q.74 .42 .39 .33 L.37 .47 Q.87 .32 .87 .59 Q.89 .77 .36 .69 L.32 .94 Q.27 1.11 .04 .98 Z'),
 G:P(.98,'M1 .18 Q.83 -.1 .39 .03 Q-.01 .1 .01 .53 Q-.02 1.1 .57 1 Q.88 1.01 1 .84 L1 .48 Q.87 .34 .55 .45 Q.39 .58 .55 .69 L.68 .66 L.67 .78 Q.25 .93 .31 .41 Q.41 .16 .74 .38 Z'),
 H:P(.96,'M.03 .18 Q.05 -.07 .34 .03 L.36 .43 L.64 .38 L.68 .03 Q.98 -.09 1 .18 L.97 .94 Q.9 1.11 .65 1 L.62 .7 L.34 .72 L.31 .96 Q.12 1.13 .01 .94 Z'),
 I:P(.52,'M.12 .05 Q.46 -.06 .88 .02 Q1.07 .19 .86 .34 L.65 .3 L.63 .71 L.86 .7 Q1.1 .88 .87 1 L.1 .98 Q-.07 .81 .15 .71 L.31 .72 L.33 .31 L.11 .35 Q-.08 .18 .12 .05 Z'),
 J:P(.89,'M.11 .02 L.9 .02 Q1.02 .04 .99 .28 L.97 .73 Q.95 1.05 .5 1 Q-.05 1.03 0 .7 Q.03 .52 .28 .58 Q.31 .87 .54 .74 L.59 .3 L.13 .33 Q-.05 .17 .11 .02 Z'),
 K:P(.98,'M.04 .17 Q.03 -.06 .33 .02 L.35 .4 L.66 .08 Q.89 -.1 1 .14 Q.95 .32 .7 .49 L1.02 .78 Q1.1 1.07 .78 1 Q.58 .95 .33 .68 L.3 .95 Q.08 1.13 .01 .93 Z'),
 L:P(.85,'M.05 .16 Q.04 -.07 .35 .02 L.33 .7 Q.86 .58 .99 .81 Q1.09 1.03 .77 1 L.18 .99 Q-.02 1.04 .02 .82 Z'),
 M:P(1.08,'M.03 .92 L.04 .19 Q.02 -.07 .3 .02 Q.42 .08 .5 .37 Q.61 .04 .77 .02 Q1.02 -.07 .98 .24 L1 .88 Q.99 1.11 .72 1 L.66 .52 L.5 .77 L.31 .51 L.29 .97 Q.07 1.12 .03 .92 Z'),
 N:P(.98,'M.03 .92 L.03 .19 Q0 -.07 .28 .02 Q.42 .07 .72 .52 L.65 .16 Q.65 -.08 .95 .03 L.99 .83 Q1.07 1.05 .77 1 Q.63 .97 .32 .54 L.31 .96 Q.09 1.13 .03 .92 Z'),
 O:P(.98,'M.49 .01 Q1.03 -.08 .99 .5 Q1.07 1.09 .48 1 Q-.09 1.07 .01 .43 Q.03 .02 .49 .01 Z','M.47 .29 Q.31 .3 .34 .67 Q.34 .88 .61 .72 Q.73 .57 .64 .34 Q.6 .25 .47 .29 Z'),
 P:P(.93,'M.04 .19 Q.03 -.02 .4 .01 Q.97 -.07 .99 .34 Q1.06 .76 .33 .65 L.3 .95 Q.11 1.12 .02 .94 Z','M.33 .23 L.31 .42 Q.78 .5 .66 .27 Z'),
 Q:P(1.01,'M.49 .01 Q1.04 -.08 1 .48 Q1.04 .78 .8 .91 L1.06 1.1 Q.89 1.23 .69 1.1 L.52 1 Q-.11 1.08 .01 .41 Q.05 .01 .49 .01 Z','M.41 .3 Q.23 .45 .36 .7 L.44 .74 L.58 .61 L.65 .68 Q.75 .27 .41 .3 Z'),
 R:P(.99,'M.04 .19 Q.02 -.02 .41 .01 Q.98 -.09 .99 .34 Q1.04 .53 .77 .61 Q1.1 .75 1 .94 Q.96 1.07 .74 1 Q.56 .96 .33 .69 L.3 .95 Q.12 1.12 .02 .94 Z','M.34 .22 L.32 .42 Q.77 .48 .65 .27 Z'),
 S:P(.96,'M.98 .2 Q.91 -.08 .45 .01 Q.02 .04 .01 .31 Q-.03 .57 .47 .61 Q.8 .62 .66 .78 Q.46 .88 .25 .68 Q.07 .52 0 .82 Q.1 1.09 .57 1 Q1.03 .99 1 .71 Q1.07 .41 .51 .37 Q.2 .34 .42 .22 Q.63 .17 .79 .39 Z'),
 T:P(.95,'M.12 .03 Q.52 -.06 .9 .02 Q1.12 .18 .9 .34 L.65 .32 L.62 .94 Q.46 1.12 .31 .96 L.33 .33 L.12 .36 Q-.09 .18 .12 .03 Z'),
 U:P(.97,'M.04 .17 Q.03 -.07 .35 .03 L.32 .65 Q.31 .92 .59 .76 Q.71 .67 .65 .13 Q.69 -.08 .98 .04 L.99 .66 Q1.03 1.11 .49 1 Q-.1 1.07 .01 .59 Z'),
 V:P(.98,'M.02 .16 Q-.03 -.06 .32 .02 L.55 .66 L.69 .15 Q.75 -.1 1 .06 Q.95 .47 .67 .96 Q.5 1.13 .34 .97 Z'),
 W:P(1.12,'M.01 .17 Q0 -.06 .29 .02 L.36 .57 L.5 .25 L.63 .58 L.72 .04 Q.99 -.08 1 .12 Q.94 .61 .8 .96 Q.64 1.12 .55 .92 L.49 .78 L.37 .97 Q.18 1.12 .11 .89 Z'),
 X:P(.97,'M.02 .16 Q-.04 -.1 .31 .03 L.53 .31 L.76 .03 Q1.06 -.08 .99 .18 L.72 .51 L.97 .79 Q1.11 1.1 .78 1 L.48 .7 L.28 .96 Q0 1.13 .01 .85 L.3 .49 Z'),
 Y:P(.98,'M.01 .17 Q-.03 -.07 .31 .03 L.52 .34 L.73 .07 Q1.02 -.1 1 .17 Q.92 .43 .67 .64 L.63 .95 Q.46 1.13 .31 .95 L.33 .62 Q.1 .41 .01 .17 Z'),
 Z:P(.94,'M.1 .03 Q.54 -.05 .89 .01 Q1.09 .15 .95 .33 L.48 .72 L.87 .68 Q1.13 .83 .93 .99 L.12 1 Q-.1 .88 .05 .69 L.55 .29 L.12 .34 Q-.07 .18 .1 .03 Z'),
 0:P(.85,'M.48 0 Q1 -.04 .99 .5 Q1.06 1.05 .49 1 Q-.06 1.02 .01 .46 Q-.01 .02 .48 0 Z','M.43 .27 Q.24 .29 .32 .69 Q.39 .85 .61 .7 Q.74 .5 .64 .31 Q.59 .24 .43 .27 Z'),
 1:P(.55,'M0 .22 L.46 .02 L.83 0 L.81 .75 L1 .76 L.99 1 L.1 .98 L.12 .74 L.42 .74 L.45 .32 L.06 .47 Z'),
 2:P(.85,'M.02 .2 Q.48 -.16 .88 .1 Q1.21 .34 .67 .68 L.56 .76 L1 .72 L.95 1 L0 .98 L.02 .73 L.64 .34 Q.76 .21 .53 .23 L.2 .42 Z'),
 3:P(.8,'M.02 .14 Q.76 -.15 .97 .2 Q1.09 .4 .74 .49 Q1.1 .57 .97 .82 Q.76 1.17 0 .86 L.17 .61 Q.69 .88 .65 .65 L.36 .6 L.36 .4 Q.78 .33 .65 .24 Q.47 .18 .17 .36 Z'),
 4:P(.87,'M.59 0 L.9 .02 L.9 .54 L1 .54 L.98 .8 L.89 .81 L.89 1 L.58 1 L.58 .82 L0 .82 L0 .56 Z','M.58 .34 L.31 .56 L.59 .56 Z'),
 5:P(.83,'M.1 .02 L.98 0 L.95 .28 L.38 .3 L.35 .42 Q1.1 .31 1 .77 Q.83 1.15 0 .86 L.18 .6 Q.7 .9 .68 .67 Q.62 .5 .04 .64 Z'),
 6:P(.85,'M.95 .08 L.76 .32 Q.35 .15 .29 .5 Q.83 .24 .98 .6 Q1.15 1.04 .48 1 Q-.11 1.03 .02 .4 Q.14 -.16 .95 .08 Z','M.37 .66 Q.3 .88 .6 .78 Q.8 .58 .48 .6 Z'),
 7:P(.84,'M0 .04 L1 0 L.98 .27 L.49 1 L.12 .98 L.64 .28 L.03 .32 Z'),
 8:P(.85,'M.49 0 Q1.15 .02 .91 .4 L.77 .5 Q1.1 .61 .96 .85 Q.8 1.1 .27 .98 Q-.13 .88 .04 .61 L.2 .49 Q-.2 .24 .17 .06 Z','M.35 .23 Q.23 .41 .58 .38 Q.8 .26 .54 .21 Z','M.35 .64 Q.22 .86 .61 .79 Q.81 .64 .51 .61 Z'),
 9:P(.85,'M.51 0 Q1.12 0 .98 .59 Q.89 1.18 .05 .88 L.22 .65 Q.65 .87 .7 .51 Q.07 .73 .01 .35 Q-.06 .02 .51 0 Z','M.4 .24 Q.21 .45 .57 .42 Q.77 .26 .53 .23 Z'),
};
const BUBBLE_FACES={
 A:P(1,'M.01 .93 Q.06 .34 .31 .08 Q.54 -.13 .76 .13 Q.96 .42 1 .93 Q.96 1.06 .76 .99 L.66 .77 Q.48 .84 .3 .77 L.23 .99 Q.04 1.06 .01 .93 Z','M.4 .51 Q.46 .25 .53 .31 L.62 .51 Q.51 .57 .4 .51 Z'),
 B:P(.99,'M.05 .89 Q-.02 .52 .06 .13 Q.15 -.02 .43 .01 Q.99 -.09 .96 .25 Q1.01 .41 .8 .47 Q1.14 .65 .94 .88 Q.73 1.09 .33 .98 Q.09 1.04 .05 .89 Z','M.33 .23 Q.64 .12 .65 .29 Q.64 .37 .31 .39 Z','M.32 .6 Q.77 .49 .67 .76 Q.61 .86 .32 .79 Z'),
 C:P(.99,'M.99 .19 Q.77 -.09 .33 .04 Q-.05 .15 .01 .58 Q.02 1.06 .53 1 Q.89 1.04 1 .82 L.76 .62 Q.49 .85 .33 .63 Q.15 .32 .49 .27 Q.62 .25 .76 .39 Z'),
 D:P(1,'M.05 .13 Q.11 -.02 .39 .03 Q.99 -.09 1 .48 Q1.08 1.08 .41 .98 Q.08 1.06 .04 .89 Z','M.34 .29 Q.24 .54 .34 .74 Q.73 .88 .7 .49 Q.7 .23 .34 .29 Z'),
 E:P(.91,'M.14 .06 Q.51 -.06 .95 .05 Q1.07 .22 .91 .34 L.35 .32 L.34 .42 L.78 .4 Q.97 .53 .78 .65 L.33 .65 L.35 .76 L.95 .71 Q1.08 .84 .92 .99 Q.5 1.05 .1 .96 Q-.06 .54 .05 .17 Z'),
 F:P(.9,'M.1 .08 Q.54 -.07 .96 .04 Q1.08 .22 .91 .34 L.36 .33 L.34 .44 L.78 .42 Q.98 .56 .77 .69 L.34 .69 L.3 .97 Q.17 1.08 .03 .94 Q-.03 .5 .1 .08 Z'),
 G:P(1.06,'M1 .16 Q.7 -.12 .29 .08 Q-.06 .22 .01 .66 Q.12 1.16 .73 .98 L1 .88 L1 .45 L.53 .46 Q.38 .57 .53 .68 L.69 .68 L.66 .77 Q.21 .89 .33 .38 Q.46 .17 .76 .39 Z'),
 H:P(.99,'M.05 .12 Q.17 -.08 .34 .07 L.35 .4 L.64 .37 L.66 .07 Q.83 -.08 .97 .1 Q1.04 .53 .96 .94 Q.81 1.07 .65 .96 L.64 .67 L.34 .69 L.31 .97 Q.17 1.07 .03 .92 Z'),
 I:P(.56,'M.12 .06 Q.5 -.06 .91 .04 Q1.06 .17 .89 .31 L.69 .31 L.67 .72 L.9 .73 Q1.06 .87 .89 .99 Q.49 1.05 .1 .95 Q-.03 .82 .13 .71 L.32 .71 L.34 .31 L.1 .32 Q-.07 .18 .12 .06 Z'),
 J:P(.97,'M.08 .05 Q.51 -.06 .95 .05 L.98 .7 Q.99 1.1 .44 .99 Q.03 .98 0 .69 L.31 .56 Q.3 .81 .5 .75 Q.7 .74 .64 .31 L.11 .32 Q-.07 .2 .08 .05 Z'),
 K:P(.99,'M.05 .12 Q.17 -.07 .34 .07 L.34 .39 L.69 .06 Q.87 -.07 1 .1 L.66 .51 L1.03 .91 Q.93 1.09 .73 .98 L.35 .67 L.31 .96 Q.15 1.09 .02 .94 Z'),
 L:P(.9,'M.08 .07 Q.22 -.07 .37 .08 Q.27 .41 .32 .71 L.95 .72 Q1.1 .87 .93 .99 Q.48 1.05 .1 .94 Q-.04 .53 .08 .07 Z'),
 M:P(1.19,'M.02 .91 Q-.01 .45 .09 .09 Q.26 -.08 .39 .13 L.5 .4 L.67 .1 Q.81 -.1 .95 .12 Q1.04 .53 .98 .94 Q.87 1.09 .71 .96 L.69 .54 L.5 .78 L.3 .53 L.3 .97 Q.14 1.09 .02 .91 Z'),
 N:P(1.03,'M.04 .93 Q-.02 .46 .08 .08 Q.21 -.08 .37 .13 L.68 .55 L.65 .08 Q.82 -.07 .96 .1 Q1.04 .56 .97 .94 Q.84 1.1 .69 .93 L.33 .49 L.32 .95 Q.18 1.1 .04 .93 Z'),
 O:P(1.03,'M.48 0 C1.16 -.08 1.18 1.08 .51 1 C-.17 1.08 -.12 -.02 .48 0 Z','M.45 .3 C.17 .3 .27 .83 .58 .73 C.85 .72 .76 .21 .45 .3 Z'),
 P:P(.99,'M.05 .14 Q.11 -.03 .4 .01 Q1.11 -.08 .98 .41 Q.93 .74 .33 .65 L.3 .96 Q.15 1.09 .02 .93 Z','M.34 .25 L.32 .43 Q.77 .49 .68 .27 Z'),
 Q:P(1.08,'M.47 .01 Q1.07 -.08 1 .54 Q1.05 .78 .83 .9 L1.06 1.04 Q1.02 1.23 .8 1.13 L.57 1 Q-.14 1.07 .01 .38 Q.07 .01 .47 .01 Z','M.41 .29 Q.19 .35 .32 .67 L.45 .75 L.59 .61 L.67 .65 Q.79 .21 .41 .29 Z'),
 R:P(1.03,'M.05 .14 Q.11 -.03 .42 .01 Q1.09 -.08 .97 .41 Q.97 .57 .72 .64 L1.04 .9 Q1 1.11 .79 1 L.34 .67 L.3 .96 Q.15 1.09 .02 .93 Z','M.34 .25 L.32 .43 Q.76 .48 .68 .27 Z'),
 S:P(1,'M.98 .17 Q.7 -.1 .26 .07 Q-.1 .2 .03 .47 Q.12 .65 .49 .62 Q.86 .65 .65 .77 Q.4 .84 .2 .63 L0 .87 Q.58 1.18 .91 .91 Q1.16 .68 .96 .47 Q.77 .3 .46 .38 Q.22 .32 .43 .24 Q.62 .19 .79 .39 Z'),
 T:P(1.01,'M.08 .05 Q.5 -.06 .95 .05 Q1.1 .18 .91 .32 L.67 .32 L.62 .96 Q.47 1.1 .32 .94 L.34 .31 L.1 .33 Q-.07 .19 .08 .05 Z'),
 U:P(1.03,'M.08 .08 Q.23 -.07 .38 .08 Q.19 .84 .54 .75 Q.78 .72 .66 .07 Q.82 -.08 .97 .09 Q1.16 1.07 .5 1 Q-.15 1.07 .08 .08 Z'),
 V:P(1.04,'M.04 .08 Q.18 -.09 .35 .07 L.54 .64 L.71 .05 Q.9 -.07 1 .1 Q.86 .64 .65 .98 Q.5 1.12 .35 .96 Q.13 .6 .04 .08 Z'),
 W:P(1.24,'M.02 .09 Q.18 -.07 .31 .05 L.35 .57 L.48 .28 L.63 .58 L.72 .05 Q.89 -.06 1 .11 Q.91 .6 .81 .96 Q.67 1.08 .57 .91 L.49 .75 L.39 .96 Q.23 1.11 .14 .91 Z'),
 X:P(1,'M.02 .09 Q.17 -.08 .35 .05 L.53 .3 L.73 .04 Q.89 -.06 1 .1 L.72 .49 L1.04 .91 Q.92 1.1 .74 .96 L.49 .7 L.27 .99 Q.11 1.08 .01 .9 L.3 .48 Z'),
 Y:P(1.03,'M.02 .1 Q.16 -.08 .34 .06 L.51 .31 L.72 .04 Q.9 -.07 1 .09 Q.89 .42 .68 .62 L.63 .97 Q.47 1.1 .32 .95 L.34 .61 Q.13 .41 .02 .1 Z'),
 Z:P(.98,'M.08 .06 Q.49 -.06 .94 .04 Q1.07 .15 .95 .3 L.48 .72 L.95 .71 Q1.1 .87 .93 .99 Q.51 1.06 .05 .95 Q-.07 .83 .07 .67 L.53 .29 L.1 .32 Q-.07 .18 .08 .06 Z'),
};
for(const[char,data]of Object.entries(BOMB_FACES)){data.face=true;BOMB[char]=data;}
for(const[char,data]of Object.entries(BUBBLE_FACES)){data.face=true;BUBBLE[char]=data;}
for(const char of'0123456789')BUBBLE[char]={...BOMB_FACES[char],width:BOMB_FACES[char].width*1.08,face:true};

const PUNCT={
 '.':P(.18,'M.5 .96 L.51 .96'),',':P(.22,'M.65 .93 Q.65 1.08 .12 1.2'),
 ':':P(.18,'M.5 .3 L.51 .3','M.5 .93 L.51 .93'),';':P(.22,'M.5 .3 L.51 .3','M.65 .93 Q.65 1.08 .12 1.2'),
 '!':P(.2,'M.5 0 L.5 .68','M.5 .96 L.51 .96'),'?':P(.56,'M0 .18 Q.5 -.14 .94 .15 Q1.15 .4 .52 .56 L.5 .7','M.5 .96 L.51 .96'),
 '-':P(.42,'M0 .52 L1 .48'),'–':P(.7,'M0 .52 L1 .48'),'—':P(.98,'M0 .52 L1 .48'),
 '_':P(.63,'M0 1 L1 1'),'/':P(.52,'M0 1 L1 0'),'\\':P(.52,'M0 0 L1 1'),
 "'":P(.16,'M.7 -.02 L.3 .18'),'’':P(.16,'M.7 -.02 L.3 .18'),'‘':P(.16,'M.7 .15 L.3 -.02'),
 '"':P(.34,'M.2 -.02 L0 .18','M1 -.02 L.8 .18'),'“':P(.34,'M.2 .15 L0 -.02','M1 .15 L.8 -.02'),'”':P(.34,'M.2 -.02 L0 .18','M1 -.02 L.8 .18'),
 '(':P(.31,'M1 -.07 Q-.6 .48 1 1.1'),')':P(.31,'M0 -.07 Q1.6 .48 0 1.1'),
 '[':P(.3,'M1 -.06 L0 -.06 L0 1.07 L1 1.07'),']':P(.3,'M0 -.06 L1 -.06 L1 1.07 L0 1.07'),
 '{':P(.4,'M1 -.07 Q.1 -.11 .6 .32 Q.7 .5 0 .5 Q.7 .5 .6 .68 Q.1 1.11 1 1.07'),
 '}':P(.4,'M0 -.07 Q.9 -.11 .4 .32 Q.3 .5 1 .5 Q.3 .5 .4 .68 Q.9 1.11 0 1.07'),
 '+':P(.57,'M0 .5 L1 .5','M.5 .2 L.5 .8'),'=':P(.57,'M0 .34 L1 .34','M0 .67 L1 .67'),
 '#':P(.65,'M.34 .04 L.16 .98','M.85 .03 L.67 .97','M0 .37 L1 .3','M0 .7 L1 .63'),
 '&':P(.78,'M1 .91 Q.4 .3 .33 .19 Q.23 -.09 .63 .03 Q1 .19 .36 .49 Q-.2 .77 .17 .97 Q.59 1.18 .99 .48'),
 '@':P(.96,'M.68 .32 Q.29 .18 .27 .61 Q.26 .93 .67 .61 L.74 .28 L.63 .7 Q.77 .95 .98 .55 Q1.12 .02 .51 -.03 Q-.13 -.07 .01 .73 Q.13 1.22 .92 1.04'),
 '%':P(.78,'M0 1 L1 0','M.22 .02 Q-.15 .03 .02 .32 Q.29 .46 .36 .17 Q.4 .02 .22 .02','M.85 .67 Q.48 .68 .65 .97 Q.92 1.11 .99 .82 Q1.03 .67 .85 .67'),
 '$':P(.65,'M.96 .15 Q.23 -.1 .08 .24 Q-.08 .48 .55 .52 Q1.18 .61 .94 .84 Q.67 1.11 .01 .86','M.56 -.12 L.4 1.12'),
 '*':P(.48,'M.5 .2 L.5 .76','M0 .34 L1 .64','M0 .64 L1 .34'),
 '°':P(.32,'M.5 0 Q-.1 0 .02 .25 Q.1 .47 .6 .38 Q1.12 .29 .94 .09 Q.8 -.04 .5 0'),
 '|':P(.16,'M.5 -.03 L.5 1.06'),'<':P(.5,'M1 .14 L0 .5 L1 .9'),'>':P(.5,'M0 .14 L1 .5 L0 .9'),
};

function hash(value){
 const str=String(value??0);let out=2166136261;
 for(let i=0;i<str.length;i++){out^=str.charCodeAt(i);out=Math.imul(out,16777619);}
 out^=out>>>16;out=Math.imul(out,0x7feb352d);out^=out>>>15;return out>>>0;
}
function random(seed){let state=hash(seed)||1;return()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296;};}
function profile(style,seed){
 const r=random(`${style}:${seed}`);
 return{width:style==='pixo'?.7+r()*.12:.92+r()*.16,slant:style==='tag'?.11+r()*.12:style==='pixo'?(r()-.5)*.035:(r()-.5)*.05,
  tracking:style==='pixo'?.072+r()*.025:style==='tag'?-.045+r()*.024:style==='bomb'?-.075+r()*.018:-.035+r()*.025,
  archetype:hash(`${seed}:skeleton`)%3};
}
function commands(source){
 const tokens=source.match(/[MLQCZ]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi)||[];
 const result=[];let i=0,start=null;
 while(i<tokens.length){
  const op=tokens[i++].toUpperCase();
  if(op==='Z'){if(start)result.push({op:'L',x:start.x,y:start.y});continue;}
  const n=op==='C'?6:op==='Q'?4:2,vals=tokens.slice(i,i+n).map(Number);i+=n;
  const item={op,x:vals[n-2],y:vals[n-1]};
  if(op==='Q'||op==='C'){item.x1=vals[0];item.y1=vals[1];}
  if(op==='C'){item.x2=vals[2];item.y2=vals[3];}
  if(op==='M')start=item;result.push(item);
 }
 return result;
}
function mapPath(path,fn){return path.map(cmd=>{
 const out={op:cmd.op,...fn(cmd.x,cmd.y)};
 if(cmd.x1!=null){const p=fn(cmd.x1,cmd.y1);out.x1=p.x;out.y1=p.y;}
 if(cmd.x2!=null){const p=fn(cmd.x2,cmd.y2);out.x2=p.x;out.y2=p.y;}
 return out;
});}
function bounds(minX,minY,maxX,maxY){return{x:minX,y:minY,width:maxX-minX,height:maxY-minY,minX,minY,maxX,maxY};}
function union(a,b){if(!a)return b?{...b}:null;if(!b)return{...a};return bounds(Math.min(a.minX,b.minX),Math.min(a.minY,b.minY),Math.max(a.maxX,b.maxX),Math.max(a.maxY,b.maxY));}
function expand(a,n){return a?bounds(a.minX-n,a.minY-n,a.maxX+n,a.maxY+n):null;}
function roots(a,b,c){
 if(Math.abs(a)<1e-10)return Math.abs(b)<1e-10?[]:[-c/b];
 const d=b*b-4*a*c;if(d<0)return[];const s=Math.sqrt(d);return[(-b+s)/(2*a),(-b-s)/(2*a)];
}
function curvePoint(op,p0,p1,p2,p3,t){
 const u=1-t;return op==='Q'?u*u*p0+2*u*t*p1+t*t*p2:u*u*u*p0+3*u*u*t*p1+3*u*t*t*p2+t*t*t*p3;
}
// Tight analytic curve bounds, subsequently expanded by the actual isotropic ink.
function pathBounds(path){
 let out=null,prev=null;
 const add=(x,y)=>{out=union(out,bounds(x,y,x,y));};
 for(const c of path){
  add(c.x,c.y);
  if(prev&&(c.op==='Q'||c.op==='C')){
   const ts=[];
   for(const axis of['x','y']){
    const p0=prev[axis],p1=c[`${axis}1`],p2=c.op==='Q'?c[axis]:c[`${axis}2`],p3=c[axis];
    if(c.op==='Q'){const d=p0-2*p1+p2;if(Math.abs(d)>1e-10)ts.push((p0-p1)/d);}
    else ts.push(...roots(-p0+3*p1-3*p2+p3,2*(p0-2*p1+p2),p1-p0));
   }
   for(const t of ts)if(t>0&&t<1)add(curvePoint(c.op,prev.x,c.x1,c.op==='Q'?c.x:c.x2,c.x,t),curvePoint(c.op,prev.y,c.y1,c.op==='Q'?c.y:c.y2,c.y,t));
  }
  prev=c;
 }
 return out;
}
function allBounds(paths){return paths.reduce((b,path)=>union(b,pathBounds(path)),null);}
function graphemes(text){
 const out=[];
 for(const ch of Array.from(text)){
  if(/[\u0300-\u036f\ufe00-\ufe0f]/u.test(ch)&&out.length)out[out.length-1]+=ch;
  else if(ch==='\n'&&out.at(-1)==='\r')out[out.length-1]+='\n';
  else out.push(ch);
 }
 return out;
}
function pixoVariant(base,glyph,writer){
 return PIXO_FAMILIES[writer.archetype][base]||glyph;
}
function accentPaths(mark,w){
 const cx=w*.5;
 if(mark==='\u0301')return[[{op:'M',x:cx-.06,y:-.1},{op:'L',x:cx+.09,y:-.25}]];
 if(mark==='\u0300')return[[{op:'M',x:cx+.06,y:-.1},{op:'L',x:cx-.09,y:-.25}]];
 if(mark==='\u0302')return[[{op:'M',x:cx-.13,y:-.1},{op:'L',x:cx,y:-.25},{op:'L',x:cx+.13,y:-.1}]];
 if(mark==='\u0303')return[[{op:'M',x:cx-.17,y:-.13},{op:'Q',x1:cx-.1,y1:-.3,x:cx+.01,y:-.18},{op:'Q',x1:cx+.12,y1:-.05,x:cx+.18,y:-.23}]];
 if(mark==='\u0308')return[[{op:'M',x:cx-.11,y:-.17},{op:'L',x:cx-.109,y:-.17}],[{op:'M',x:cx+.11,y:-.17},{op:'L',x:cx+.111,y:-.17}]];
 if(mark==='\u0327')return[[{op:'M',x:cx+.02,y:1.04},{op:'L',x:cx-.06,y:1.14},{op:'Q',x1:cx+.2,y1:1.17,x:cx-.06,y:1.28}]];
 return[];
}
function atom(char,style,writer,writerSeed){
 if(char==='\n'||char==='\r'||char==='\r\n')return{char,base:null,kind:'newline',width:0,advance:0,paths:[],bounds:null};
 if(/^\s+$/u.test(char))return{char,base:null,kind:'space',width:char==='\t'?1.2:.33,advance:char==='\t'?1.2:.33,paths:[],bounds:null};
 const decomposed=Array.from(char.normalize('NFD')),base=decomposed[0]?.toUpperCase(),marks=decomposed.slice(1),table=style==='pixo'?PIXO:style==='tag'?TAG:style==='bomb'?BOMB:BUBBLE;
 let data=table[base]||PUNCT[base],kind=table[base]?'letter':'punctuation';
 if(base?.length!==1||!data||marks.some(m=>!MARKS.has(m))){
  return{char,base:null,kind:'unsupported',width:0,advance:0,paths:[],bounds:null};
 }
 if(style==='pixo'&&kind==='letter')data=pixoVariant(base,data,writer,writerSeed);
 const w=data.width*writer.width,paths=data.paths.map(path=>mapPath(commands(path),(x,y)=>{
  const waist=writer.archetype===0?0:writer.archetype===1?.055:-.045;
  const arch=style==='tag'?waist*Math.sin(Math.PI*y):0;
  const shoulder=(style==='bomb'||style==='bubble')?waist*Math.sin(Math.PI*x)*(1-y):0;
  return{x:x*w+writer.slant*(1-y)+arch,y:y+shoulder};
 }));
 const facePathCount=data.face?paths.length:0;
 const entry=paths[0]?.[0],exit=paths[0]?.at(-1);
 const pathWeights=paths.map(()=>kind==='punctuation'&&['bomb','bubble'].includes(style)?.52:1);
 for(const mark of marks){
  const extras=accentPaths(mark,w).map(path=>mapPath(path,(x,y)=>({x:x+writer.slant*(1-y),y})));
  paths.push(...extras);pathWeights.push(...extras.map(()=>['bomb','bubble'].includes(style)?.4:.85));
 }
 return{char,base,marks,kind,facePathCount,entry,exit,width:w,advance:w+writer.tracking,paths,pathWeights,bounds:allBounds(paths)};
}
function wrap(atoms,maxWidth,allowWordBreaks=true){
 const lines=[];let current=[];
 function flush(){lines.push(current);current=[];}
 for(const item of atoms){
  if(item.kind==='newline'){flush();continue;}
  current.push(item);
  let width=current.reduce((n,a)=>n+a.advance,0);
  while(width>maxWidth&&current.length>1){
   // Keep spaces in the plan, including the space where a word wraps.
   let cut=-1;
   for(let i=current.length-2;i>=0;i--)if(current[i].kind==='space'){cut=i+1;break;}
   if(cut<1){if(!allowWordBreaks)break;cut=current.length-1;}
   lines.push(current.slice(0,cut));current=current.slice(cut);
   width=current.reduce((n,a)=>n+a.advance,0);
  }
 }
 if(current.length||!lines.length||atoms.at(-1)?.kind==='newline')flush();
 return lines;
}
function inkMetrics(style,tool){
 const filled=style==='bomb'||style==='bubble';
 const stroke=filled?(style==='bubble'?.205:.174):style==='tag'?(tool==='roller'?.084:.069):(tool==='roller'?.043:.029);
 const outline=filled?.035:0,halo=tool==='spray'?1.6:1;
 const radius=filled?(stroke/2+outline):tool==='roller'?stroke*Math.SQRT2/2:stroke*halo/2;
 return{stroke,outline,radius,shadowX:filled?.028:0,shadowY:filled?.037:0,filled};
}
function lineMeasures(items,metrics){
 let cursor=0,shape=null;const positions=[];
 for(const a of items){positions.push(cursor);if(a.bounds)shape=union(shape,bounds(a.bounds.minX+cursor,a.bounds.minY,a.bounds.maxX+cursor,a.bounds.maxY));cursor+=a.advance;}
 const ink=expand(shape,metrics.radius);
 const out=ink?bounds(ink.minX,ink.minY,ink.maxX+metrics.shadowX,ink.maxY+metrics.shadowY):bounds(0,0,Math.max(0,cursor),1);
 return{items,positions,advance:cursor,bounds:out};
}
function compose(atoms,style,tool,capHeight,availableWidth,allowWordBreaks=true){
 const metrics=inkMetrics(style,tool),reserve=metrics.radius*2+Math.abs(metrics.shadowX)+.27;
 const lines=wrap(atoms,Math.max(.01,availableWidth/capHeight-reserve),allowWordBreaks).map(items=>lineMeasures(items,metrics));
 let y=0,maxWidth=0;
 const gap=style==='tag'?.21:style==='pixo'?.18:.17;
 for(const line of lines){line.top=y;maxWidth=Math.max(maxWidth,line.bounds.width);y+=line.bounds.height+gap;}
 return{lines,width:maxWidth*capHeight,height:Math.max(0,y-gap)*capHeight,metrics};
}

/** Lay out every supplied grapheme. `glyphs.map(g=>g.char).join('')` preserves
 * the exact input, including combining accents, whitespace and line endings.
 * Bounds include all paint, outline, soft spray and shadow; paths are in pixels.
 */
export function layoutGraffitiLettering(text,options={}){
 const style=options.style||'pixo';if(!STYLES.has(style))return null;
 const width=Number(options.width??512),height=Number(options.height??256);
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 text=String(text??'');
 const seed=options.seed??0,writerSeed=options.writerSeed??seed,writer=profile(style,writerSeed);
 const tool=options.tool==='roller'||options.tool==='rolo'?'roller':'spray';
 const x=Number.isFinite(options.x)?options.x:0,y=Number.isFinite(options.y)?options.y:0;
 const padding=Math.max(0,Math.min(Number.isFinite(options.padding)?options.padding:Math.min(width,height)*.045,Math.min(width,height)*.45));
 const availableWidth=width-padding*2,availableHeight=height-padding*2,atoms=graphemes(text).map(char=>atom(char,style,writer,writerSeed));
 // Keep unsupported text intact: the caller can draw the complete message with
 // its usual font fallback. A diagnostic code point is never product lettering.
 if(atoms.some(a=>a.kind==='unsupported'))return null;
 function fit(allowWordBreaks){
  let lo=0,hi=Math.max(width,height)*2,best=compose(atoms,style,tool,.0001,availableWidth,allowWordBreaks);
  for(let i=0;i<36;i++){
   const size=(lo+hi)/2,candidate=compose(atoms,style,tool,size,availableWidth,allowWordBreaks);
   if(candidate.width<=availableWidth&&candidate.height<=availableHeight){lo=size;best=candidate;}else hi=size;
  }
  return{size:lo,layout:best};
 }
 const intact=fit(false),split=fit(true);
 // A larger cap height alone does not justify breaking an identifiable name.
 // Split long words only when preserving them would cost most of the usable
 // letter size (for example on a very tall, narrow surface).
 const chosen=intact.size>=split.size*.58?intact:split,best=chosen.layout,lo=chosen.size;
 const fontSize=lo,metrics=best.metrics,lines=[],glyphs=[],byAtom=new Map();let totalBounds=null;
 const top=y+(height-best.height)/2;
 for(const measured of best.lines){
  const left=x+(width-measured.bounds.width*fontSize)/2-measured.bounds.minX*fontSize;
  const baselineTop=top+(measured.top-measured.bounds.minY)*fontSize;
  const lineGlyphs=[];let lineBounds=null;
  for(let i=0;i<measured.items.length;i++){
   const a=measured.items[i],offset=left+measured.positions[i]*fontSize;
   const paths=a.paths.map(path=>mapPath(path,(px,py)=>({x:offset+px*fontSize,y:baselineTop+py*fontSize})));
   let b=expand(allBounds(paths),metrics.radius*fontSize);
   if(b)b=bounds(b.minX,b.minY,b.maxX+metrics.shadowX*fontSize,b.maxY+metrics.shadowY*fontSize);
   const glyph={char:a.char,base:a.base,kind:a.kind,facePathCount:a.facePathCount||0,entry:a.entry?{x:offset+a.entry.x*fontSize,y:baselineTop+a.entry.y*fontSize}:null,exit:a.exit?{x:offset+a.exit.x*fontSize,y:baselineTop+a.exit.y*fontSize}:null,marks:a.marks||[],paths,pathWeights:a.pathWeights||[],bounds:b,advance:a.advance*fontSize,x:offset,y:baselineTop,width:a.width*fontSize};
   lineGlyphs.push(glyph);byAtom.set(a,glyph);lineBounds=union(lineBounds,b);
  }
  // These joins follow the common low exit/entry of the tag, never a random
  // connector or ornament. Spaces and punctuation interrupt the gesture.
  const connectors=[];
  if(style==='tag')for(let i=1;i<lineGlyphs.length;i++){
   const before=lineGlyphs[i-1],after=lineGlyphs[i];
   if(before.kind==='letter'&&after.kind==='letter'&&before.exit&&after.entry){
    const a=before.exit,b=after.entry,dx=b.x-a.x,dy=b.y-a.y;
    // A lifted high shoulder or top exit stays disconnected. Only real low
    // exits and entries close enough for a direct pen movement are joined.
    if(a.y-before.y<fontSize*.7||b.y-after.y<fontSize*.7||dx<-.12*fontSize||Math.hypot(dx,dy)>.43*fontSize)continue;
    const path=[{op:'M',...a},{op:'Q',x1:(a.x+b.x)/2,y1:Math.max(a.y,b.y)-.04*fontSize,...b}];
    connectors.push(path);lineBounds=union(lineBounds,expand(pathBounds(path),metrics.radius*fontSize));
   }
  }
  lines.push({text:measured.items.map(a=>a.char).join(''),glyphs:lineGlyphs,connectors,bounds:lineBounds});totalBounds=union(totalBounds,lineBounds);
 }
 for(const a of atoms)glyphs.push(byAtom.get(a)||{char:a.char,base:null,kind:a.kind,paths:[],pathWeights:[],bounds:null,advance:0});
 return{text,style,width,height,x,y,padding,fontSize,strokeWidth:metrics.stroke*fontSize,outlineWidth:metrics.outline*fontSize,tool,seed,writerSeed,writer,
  material:{halo:tool==='spray'?1.6:1,shadowX:metrics.shadowX*fontSize,shadowY:metrics.shadowY*fontSize,filled:metrics.filled},
  lines,glyphs,bounds:totalBounds||bounds(x+width/2,y+height/2,x+width/2,y+height/2)};
}
function trace(ctx,path,dx=0,dy=0){
 ctx.beginPath();
 for(const c of path){
  if(c.op==='M')ctx.moveTo(c.x+dx,c.y+dy);
  else if(c.op==='L')ctx.lineTo(c.x+dx,c.y+dy);
  else if(c.op==='Q')ctx.quadraticCurveTo(c.x1+dx,c.y1+dy,c.x+dx,c.y+dy);
  else if(c.op==='C')ctx.bezierCurveTo(c.x1+dx,c.y1+dy,c.x2+dx,c.y2+dy,c.x+dx,c.y+dy);
 }
}
function appendPath(ctx,path,dx=0,dy=0){
 for(const c of path){
  if(c.op==='M')ctx.moveTo(c.x+dx,c.y+dy);
  else if(c.op==='L')ctx.lineTo(c.x+dx,c.y+dy);
  else if(c.op==='Q')ctx.quadraticCurveTo(c.x1+dx,c.y1+dy,c.x+dx,c.y+dy);
  else if(c.op==='C')ctx.bezierCurveTo(c.x1+dx,c.y1+dy,c.x2+dx,c.y2+dy,c.x+dx,c.y+dy);
 }
}
function cssColor(color,fallback){return typeof color==='number'?`#${(color>>>0&0xffffff).toString(16).padStart(6,'0')}`:typeof color==='string'&&color?color:fallback;}
function samples(path){
 const out=[];let prev=null;
 for(const c of path){
  if(c.op==='M'){out.push(c);prev=c;continue;}
  if(!prev){prev=c;continue;}
  for(const t of[.16,.42,.7,.9]){
   if(c.op==='L')out.push({x:prev.x+(c.x-prev.x)*t,y:prev.y+(c.y-prev.y)*t});
   else out.push({x:curvePoint(c.op,prev.x,c.x1,c.op==='Q'?c.x:c.x2,c.x,t),y:curvePoint(c.op,prev.y,c.y1,c.op==='Q'?c.y:c.y2,c.y,t)});
  }
  prev=c;
 }
 return out;
}

/** Draw the same vector plan used for measurement, without font loading,
 * nondeterministic randomness or anisotropic scaling of the paint tool.
 */
export function drawGraffitiLettering(ctx,text,options={}){
 const plan=layoutGraffitiLettering(text,options);if(!plan||!ctx)return plan;
 const ink=cssColor(options.color??options.inkColor,'#18171b'),outline=cssColor(options.outlineColor,'#17161b');
 const opacity=Number.isFinite(options.opacity)?Math.max(0,Math.min(1,options.opacity)):1;
 const r=random(`${plan.seed}:ink`),filled=plan.material.filled;
 const entries=[],faces=[];
 for(const line of plan.lines){
  for(const glyph of line.glyphs){
   if(glyph.facePathCount)faces.push(glyph.paths.slice(0,glyph.facePathCount));
   for(let i=glyph.facePathCount;i<glyph.paths.length;i++){
    const path=glyph.paths[i],weight=glyph.pathWeights[i]??1;
    if(plan.style!=='tag'){entries.push({path,weight});continue;}
    let prev=null;
    for(const cmd of path){
     if(cmd.op==='M'){prev=cmd;continue;}
     if(prev){
      const dx=cmd.x-prev.x,dy=cmd.y-prev.y,down=Math.max(0,dy)/(Math.hypot(dx,dy)||1);
      entries.push({path:[{op:'M',x:prev.x,y:prev.y},cmd],weight:weight*(.65+.35*down)});
     }
     prev=cmd;
    }
   }
  }
  for(const path of line.connectors)entries.push({path,weight:.74});
 }
 ctx.save();const previousAlpha=Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1;
 ctx.lineJoin=filled?'round':plan.tool==='roller'?'bevel':'round';ctx.lineCap=plan.tool==='roller'&&!filled?'square':'round';
 const pass=(color,alpha,widthExtra,dx=0,dy=0,halo=1)=>{
  ctx.strokeStyle=color;ctx.globalAlpha=previousAlpha*opacity*alpha;
  for(const e of entries){
   ctx.lineWidth=plan.strokeWidth*e.weight*halo+widthExtra*e.weight;trace(ctx,e.path,dx,dy);ctx.stroke();
  }
 };
 const facePass=(color,alpha,dx=0,dy=0,border=false,selected=faces)=>{
  ctx.fillStyle=color;ctx.strokeStyle=color;ctx.globalAlpha=previousAlpha*opacity*alpha;
  for(const paths of selected){
   ctx.beginPath();
   for(const path of paths)appendPath(ctx,path,dx,dy);
   ctx.fill('evenodd');
   if(border){ctx.lineWidth=plan.outlineWidth*2;ctx.stroke();}
  }
 };
 if(filled){
  const sx=plan.material.shadowX,sy=plan.material.shadowY;
  facePass(cssColor(options.shadowColor,'#151319'),.32,sx,sy,true);
  pass(cssColor(options.shadowColor,'#151319'),.32,plan.outlineWidth*2,sx,sy);
  for(const paths of faces){facePass(outline,1,0,0,true,[paths]);facePass(ink,plan.tool==='roller'?.88:1,0,0,false,[paths]);}
  pass(outline,1,plan.outlineWidth*2);pass(ink,plan.tool==='roller'?.88:1,0);
 }else{
  if(plan.tool==='spray')pass(ink,.075,0,0,0,plan.material.halo);
  pass(ink,plan.tool==='roller'?.84:.94,0);
  if(plan.tool==='roller'){
   // Parallel pigment bands change coverage without erasing previous wall art.
   pass(ink,.28,0,plan.strokeWidth*.2,0,.13);
   pass(ink,.2,0,-plan.strokeWidth*.22,0,.1);
  }
 }
 // Sparse pigment/dry-tool texture is sampled beside actual strokes. No dots
 // are scattered across the containing rectangle, and no geometry is jittered.
 ctx.fillStyle=ink;ctx.globalAlpha=previousAlpha*opacity*(plan.tool==='spray'?.16:.1);
 const texturePaths=[...entries,...faces.flatMap(paths=>paths.map(path=>({path,weight:1})))];
 for(const e of texturePaths){
  const points=samples(e.path),step=filled?7:4;
  for(let i=0;i<points.length;i+=step){
   const p=points[i],angle=r()*Math.PI*2,distance=(r()-.5)*plan.strokeWidth*(plan.tool==='spray'?(filled?.9:1.35):.55),dot=Math.min(.65,plan.strokeWidth*.065)*(0.55+r()*.45);
   if(dot<=0)continue;
   ctx.beginPath();ctx.arc(p.x+Math.cos(angle)*distance,p.y+Math.sin(angle)*distance,dot,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.restore();return plan;
}
