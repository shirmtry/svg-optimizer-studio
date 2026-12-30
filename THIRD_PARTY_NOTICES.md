# Third-party notices

This project is a modified version of SVGOMG by Jake Archibald, MIT, https://github.com/jakearchibald/svgomg, baseline f925656d40a507c512bf95ee14ad16445a4ad3ed. The original LICENSE.md and Git history are retained. Complete changes: https://github.com/shirmtry/svg-optimizer-studio.

Runtime libraries include SVGO, nanoevents, pako, PrismJS, fflate and their dependencies. The build generates THIRD_PARTY_LICENSES.txt containing the original license texts from the installed runtime dependency tree. Inconsolata font files retain their SIL Open Font License, included in fonts/OFL.txt.

Added: Vietnamese interface, multiple SVG processing, ZIP exports with duplicate filename handling, byte-accurate UTF-8 size reporting, optional storage failure recovery, and static-image previews that do not execute SVG scripts. Input and output files are processed locally, without analytics or uploads. Optimization does not guarantee removal of every active element in exported SVG; review the SVGO options for your intended use.
